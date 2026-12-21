import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import { toast } from 'react-toastify';
import { useTranslation } from 'react-i18next';

import api from 'utils/api';
import useOdamSoniXatlovStore from '../odamSoniXatlovStore';
import { getRequestdocumentByIds } from 'services/getRequestdocumentByIds';
import { extractQRCodeFromPDF } from 'views/tools/extractQRCodeFromPDF';
import { ConfirmLogEntry, ConfirmRun } from '../ConfirmAllProgress';
import { ConfirmActionOptions } from '../ConfirmActionDialog';
import { errorText, getStatusRequest } from '../utils/xatlovHelpers';

interface UseXatlovPdfConfirmParams {
  withBusy: <T>(key: string, fn: () => Promise<T>) => Promise<T | undefined>;
  setConfirmAction: (opts: ConfirmActionOptions | null) => void;
}

export function useXatlovPdfConfirm({ withBusy, setConfirmAction }: UseXatlovPdfConfirmParams) {
  const { t } = useTranslation();
  const { pdfFile, dalolatnoma, toggleRefresh, setPdfFile } = useOdamSoniXatlovStore();

  const [dalolatnomaNumber, setDalolatnomaNumber] = useState('');
  const [uploadingRows, setUploadingRows] = useState<any[]>([]);
  const [clearTrigger, setClearTrigger] = useState(false);
  const [scanStatus, setScanStatus] = useState<string | null>(null);
  const [qrFailed, setQrFailed] = useState(false);
  const dalolatnomaInputRef = useRef<HTMLInputElement>(null);

  const [confirmRun, setConfirmRun] = useState<ConfirmRun | null>(null);
  const stopConfirmRef = useRef(false);
  const isConfirmingAll = Boolean(confirmRun?.running);

  const getDalolatnomaData = useCallback(async (params: any) => {
    try {
      setScanStatus('Dalolatnoma yuklanmoqda…');
      const { data: response } = await api.get('/yashovchi-soni-xatlov/get-one-dalolatnoma', { params });
      const requestRows = await getRequestdocumentByIds(response.data.request_ids);

      useOdamSoniXatlovStore.setState((state) => ({
        dalolatnoma: {
          ...state.dalolatnoma,
          _id: response.data._id,
          documentNumber: response.data.documentNumber
        }
      }));

      setUploadingRows(
        requestRows.map((item: any, i: number) => ({
          id: i + 1,
          _id: item._id,
          accountNumber: item.KOD,
          fullName: item.fio,
          YASHOVCHILAR: item.YASHOVCHILAR,
          status: getStatusRequest(item),
          isCancel: item.isCancel,
          actId: item.actId,
          abonentId: item.abonentId
        }))
      );
      setQrFailed(false);
    } catch (error) {
      toast.error(errorText(error, 'Dalolatnoma topilmadi yoki yuklab bo‘lmadi'));
    } finally {
      setScanStatus(null);
    }
  }, []);

  const confirmRequest = async (_id: string) => {
    const formData = new FormData();
    formData.append('file', pdfFile as File, pdfFile?.name || 'dalolatnoma.pdf');
    const { data } = await api.put(`/yashovchi-soni-xatlov/confirm/${_id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return data;
  };

  const handleConfirmRow = (row: any) =>
    withBusy(`row:${row._id}`, async () => {
      if (!pdfFile) return toast.error(t('errors.pdfFileRequired'));
      try {
        const resData = await confirmRequest(row._id);
        if (resData?.status === 'keyinroq_kiritiladigan') {
          toast.info(resData.message || 'Akt TozaMakon ochilganda kiritilishi uchun navbatga qo‘shildi.');
        } else {
          toast.success(`${row.accountNumber}: akt kiritildi va tasdiqlandi`);
        }
        await getDalolatnomaData({ _id: dalolatnoma._id });
        toggleRefresh();
      } catch (error: any) {
        toast.error(`${row.accountNumber}: ${errorText(error, t('errors.somethingWentWrong'))}`);
      }
    });

  const updateLogEntry = (_id: string, patch: Partial<ConfirmLogEntry>) =>
    setConfirmRun((prev) =>
      prev ? { ...prev, log: prev.log.map((e) => (e._id === _id ? { ...e, ...patch, at: new Date() } : e)) } : prev
    );

  const handleConfirmAll = async () => {
    if (isConfirmingAll) return;
    if (!pdfFile) return toast.error(t('errors.pdfFileRequired'));
    const targets = uploadingRows.filter((row) => row.status === 'xujjat yaratilgan');
    if (targets.length === 0) return toast.info(t('errors.noDocumentsToConfirm'));

    stopConfirmRef.current = false;
    setConfirmRun({ running: true, stopping: false, stopped: false, total: targets.length, log: [] });
    const tally = { success: 0, pending: 0, error: 0 };

    for (const row of targets) {
      if (stopConfirmRef.current) break;
      setConfirmRun(
        (prev) =>
          prev && {
            ...prev,
            log: [
              ...prev.log,
              { _id: row._id, accountNumber: row.accountNumber, fullName: row.fullName, status: 'running', at: new Date() }
            ]
          }
      );

      try {
        const resData = await confirmRequest(row._id);
        const isPending = resData?.status === 'keyinroq_kiritiladigan';
        tally[isPending ? 'pending' : 'success'] += 1;
        updateLogEntry(row._id, {
          status: isPending ? 'pending' : 'success',
          message: isPending ? resData?.message || 'TozaMakon ochilganda kiritiladi' : 'Akt kiritildi va tasdiqlandi'
        });
        setUploadingRows((rows) =>
          rows.map((r) => (r._id === row._id ? { ...r, status: isPending ? 'kutilmoqda' : 'yakunlangan' } : r))
        );
      } catch (error: any) {
        tally.error += 1;
        updateLogEntry(row._id, {
          status: 'error',
          message: error?.response?.data?.message || error?.message || 'Noma’lum xatolik'
        });
      }
    }

    const stopped = stopConfirmRef.current;
    setConfirmRun((prev) => prev && { ...prev, running: false, stopping: false, stopped });
    await getDalolatnomaData({ _id: dalolatnoma._id });
    toggleRefresh();

    const summary = `Kiritildi: ${tally.success}${tally.pending ? `, navbatda: ${tally.pending}` : ''}${tally.error ? `, xato: ${tally.error}` : ''}`;
    if (tally.error) toast.warning(`${stopped ? 'To‘xtatildi. ' : ''}${summary}. Xatolarni logda ko‘ring.`);
    else toast.success(`${stopped ? 'To‘xtatildi. ' : ''}${summary}`);
  };

  const handleStopConfirmAll = () => {
    stopConfirmRef.current = true;
    setConfirmRun((prev) => prev && { ...prev, stopping: true });
  };

  useEffect(() => {
    if (!isConfirmingAll) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isConfirmingAll]);

  const cancellableRows = uploadingRows.filter((row) => !row.isCancel && !row.actId && row.status !== 'kutilmoqda');
  const confirmableCount = uploadingRows.filter((row) => row.status === 'xujjat yaratilgan').length;
  const doneCount = uploadingRows.filter((row) => row.status === 'yakunlangan' || row.status === 'akt qilingan').length;
  const rejectedCount = uploadingRows.filter((row) => row.isCancel).length;
  const queuedCount = uploadingRows.filter((row) => row.status === 'kutilmoqda').length;

  const handleCancelRow = (row: any) =>
    setConfirmAction({
      title: 'Qatorni bekor qilish',
      text: (
        <>
          <b>{row.accountNumber}</b> {row.fullName || row.fio} yozuvi bekor qilinadi va dalolatnoma bo‘yicha akt kiritilmaydi.
        </>
      ),
      confirmLabel: 'Bekor qilish',
      color: 'warning',
      onConfirm: async () => {
        try {
          await api.put(`/yashovchi-soni-xatlov/cancel-request/${row._id}`);
          toast.info(`${row.accountNumber} bekor qilindi`);
          await getDalolatnomaData({ _id: dalolatnoma._id });
        } catch (error) {
          toast.error(errorText(error, 'Bekor qilib bo‘lmadi'));
        }
      }
    });

  const handleDeleteRow = (row: any) =>
    setConfirmAction({
      title: 'Qatorni butunlay o‘chirish',
      text: (
        <>
          <b>{row.accountNumber}</b> {row.fullName || row.fio} yozuvi bazadan va dalolatnomadan butunlay o‘chiriladi. Bu amalni qaytarib
          bo‘lmaydi.
        </>
      ),
      confirmLabel: 'O‘chirish',
      color: 'error',
      onConfirm: async () => {
        try {
          await api.delete(`/yashovchi-soni-xatlov/${row._id}`);
          toast.success(`${row.accountNumber} muvaffaqiyatli o‘chirildi`);
          await getDalolatnomaData({ _id: dalolatnoma._id });
        } catch (error) {
          toast.error(errorText(error, 'O‘chirib bo‘lmadi'));
        }
      }
    });

  const handleCancelAll = () => {
    if (!cancellableRows.length) return toast.info('Bekor qilinadigan qator yo‘q: hammasi akt qilingan yoki bekor qilingan');
    setConfirmAction({
      title: 'Barchasini bekor qilish',
      text: `Akti kiritilmagan ${cancellableRows.length} ta yozuv bekor qilinadi. Akt qilinganlariga tegilmaydi. Bu amalni ortga qaytarib bo‘lmaydi.`,
      confirmLabel: `${cancellableRows.length} tasini bekor qilish`,
      color: 'warning',
      onConfirm: async () => {
        try {
          const res = await api.post('/yashovchi-soni-xatlov/cancel-many', {
            ids: cancellableRows.map((r) => r._id)
          });
          toast.info(res.data?.message || `${cancellableRows.length} ta yozuv bekor qilindi`);
          await getDalolatnomaData({ _id: dalolatnoma._id });
        } catch (error) {
          toast.error(errorText(error, 'Bekor qilishda xatolik yuz berdi'));
        }
      }
    });
  };

  const handleDeleteAll = () => {
    if (!cancellableRows.length) return toast.info('O‘chiriladigan qator yo‘q: hammasi akt qilingan');
    setConfirmAction({
      title: 'Barchasini butunlay o‘chirish',
      text: `Akti kiritilmagan ${cancellableRows.length} ta yozuv bazadan va dalolatnomadan butunlay o‘chiriladi. Bu amalni ortga qaytarib bo‘lmaydi.`,
      confirmLabel: `${cancellableRows.length} tasini o‘chirish`,
      color: 'error',
      onConfirm: async () => {
        try {
          const res = await api.post('/yashovchi-soni-xatlov/delete-many', {
            ids: cancellableRows.map((r) => r._id)
          });
          toast.success(res.data?.message || `${cancellableRows.length} ta yozuv o‘chirildi`);
          await getDalolatnomaData({ _id: dalolatnoma._id });
        } catch (error) {
          toast.error(errorText(error, 'O‘chirishda xatolik yuz berdi'));
        }
      }
    });
  };

  const handleExportScanningExcel = () => {
    if (!uploadingRows.length) {
      return toast.warning("Eksport qilish uchun jadvalda ma'lumot yo'q");
    }

    const exportData = uploadingRows.map((r, i) => ({
      '№': i + 1,
      'Hisob raqam': r.accountNumber,
      'F.I.O': r.fullName,
      'Aholi soni': r.YASHOVCHILAR,
      Holati: r.status,
      'Bekor qilingan': r.isCancel ? 'Ha' : "Yo'q"
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Dalolatnoma_${dalolatnomaNumber || 'scan'}`);
    XLSX.writeFile(wb, `dalolatnoma_${dalolatnomaNumber || 'scan'}_${new Date().toISOString().slice(0, 10)}.xlsx`);
    toast.success('Dalolatnoma tarkibi Excelga yuklandi');
  };

  const resetScan = useCallback(() => {
    setUploadingRows([]);
    setConfirmRun(null);
    setDalolatnomaNumber('');
    setQrFailed(false);
    useOdamSoniXatlovStore.setState((state) => ({ dalolatnoma: { ...state.dalolatnoma, _id: '', documentNumber: 0 } }));
  }, []);

  const handleClearScan = () => {
    resetScan();
    setPdfFile(null);
    setClearTrigger((prev) => !prev);
  };

  const pdfUrl = useMemo(() => (pdfFile ? URL.createObjectURL(pdfFile) : null), [pdfFile]);
  useEffect(
    () => () => {
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    },
    [pdfUrl]
  );

  useEffect(() => {
    if (pdfFile) {
      resetScan();
      const processQR = async () => {
        setScanStatus('PDF’dan QR kod o‘qilmoqda…');
        try {
          const arrayBuffer = await pdfFile.arrayBuffer();
          const data = await extractQRCodeFromPDF(new Uint8Array(arrayBuffer), 'lastPage');
          const docId = data.ok ? data.result?.split('_')[1] : undefined;
          if (!docId) {
            setQrFailed(true);
            setTimeout(() => dalolatnomaInputRef.current?.focus(), 0);
            return;
          }
          await getDalolatnomaData({ _id: docId });
        } catch {
          setQrFailed(true);
          toast.error('PDF faylni o‘qib bo‘lmadi. Fayl buzilmaganini tekshiring.');
        } finally {
          setScanStatus((s) => (s === 'PDF’dan QR kod o‘qilmoqda…' ? null : s));
        }
      };
      processQR();
    }
  }, [pdfFile, getDalolatnomaData, resetScan]);

  useEffect(() => {
    setDalolatnomaNumber(dalolatnoma.documentNumber ? String(dalolatnoma.documentNumber) : '');
  }, [dalolatnoma.documentNumber]);

  return {
    pdfFile,
    setPdfFile,
    pdfUrl,
    dalolatnoma,
    dalolatnomaNumber,
    setDalolatnomaNumber,
    uploadingRows,
    clearTrigger,
    scanStatus,
    qrFailed,
    dalolatnomaInputRef,
    confirmRun,
    setConfirmRun,
    isConfirmingAll,
    cancellableRows,
    confirmableCount,
    doneCount,
    rejectedCount,
    queuedCount,
    getDalolatnomaData,
    handleConfirmRow,
    handleConfirmAll,
    handleStopConfirmAll,
    handleCancelRow,
    handleDeleteRow,
    handleCancelAll,
    handleDeleteAll,
    handleExportScanningExcel,
    handleClearScan
  };
}
