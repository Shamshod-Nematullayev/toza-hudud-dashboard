import React, { useMemo, useState } from 'react';
import { GridRowSelectionModel, useGridApiRef } from '@mui/x-data-grid';
import * as XLSX from 'xlsx';
import { toast } from 'react-toastify';

import api from 'utils/api';
import useOdamSoniXatlovStore from '../odamSoniXatlovStore';
import { ConfirmActionOptions } from '../ConfirmActionDialog';
import { errorText } from '../utils/xatlovHelpers';

interface UseXatlovAbonentsParams {
  mahallaOptions: any[];
  isBusy: (key: string) => boolean;
  withBusy: <T>(key: string, fn: () => Promise<T>) => Promise<T | undefined>;
  setKeyBusy: (key: string, value: boolean) => void;
  setConfirmAction: (opts: ConfirmActionOptions | null) => void;
}

export function useXatlovAbonents({
  mahallaOptions,
  isBusy,
  withBusy,
  setKeyBusy,
  setConfirmAction
}: UseXatlovAbonentsParams) {
  const { rows, total, pagination, ui, fetchRows, updatePagination, toggleRefresh, setPrintModal } = useOdamSoniXatlovStore();

  const apiRef = useGridApiRef();
  const [selectionModelTab0, setSelectionModelTab0] = useState<GridRowSelectionModel>({ type: 'include', ids: new Set() });
  const [refreshProgress, setRefreshProgress] = useState<{ done: number; total: number; failed: number } | null>(null);

  const selectedTab0RowIds = useMemo(
    () =>
      rows
        .map((r: any) => r._id)
        .filter((id: any) =>
          selectionModelTab0.type === 'include' ? selectionModelTab0.ids.has(id) : !selectionModelTab0.ids.has(id)
        ),
    [rows, selectionModelTab0]
  );

  const handleCreateDalolatnoma = async () => {
    if (!pagination.filter.mahallaId) {
      return toast.error('Iltimos, avval mahallani tanlang');
    }

    const request_ids = rows.filter((row) => row.status === 'yangi').map((row) => row._id);

    if (request_ids.length < 1) {
      return toast.warning("Tanlangan mahalla bo'yicha yangi (rasmiylashtirilmagan) xatlov yozuvlari topilmadi");
    }
    if (isBusy('create')) return;

    await withBusy('create', async () => {
      try {
        const { data: responseData } = await api.post('/yashovchi-soni-xatlov', {
          request_ids,
          mahallaId: pagination.filter.mahallaId
        });

        toast.success(`Dalolatnoma muvaffaqiyatli yaratildi! (№ ${responseData.data.documentNumber})`);

        useOdamSoniXatlovStore.setState((state) => ({
          dalolatnoma: {
            ...state.dalolatnoma,
            data: responseData.data,
            mahalla: responseData.mahalla,
            rows: rows.filter((row) => request_ids.includes(row._id)),
            _id: responseData.data._id,
            documentNumber: responseData.data.documentNumber
          }
        }));

        setPrintModal(true);
        toggleRefresh();
      } catch (error: any) {
        toast.error(error?.response?.data?.message || 'Hujjat yaratishda xatolik yuz berdi');
      }
    });
  };

  const handleDownloadExcel = () =>
    withBusy('excel0', async () => {
      try {
        const { data } = await api.get('/yashovchi-soni-xatlov', {
          params: {
            limit: 10000,
            ...pagination.filter
          }
        });

        const formatted = (data.data || []).map((row: any, i: number) => ({
          '№': i + 1,
          'Hisob raqam': row.KOD,
          'F.I.O': row.fio,
          'Joriy aholi soni': row.currentInhabitantCount,
          'Aniqlandi (Yangi)': row.YASHOVCHILAR,
          'Aholi farqi': (row.YASHOVCHILAR || 0) - (row.currentInhabitantCount || 0),
          Mahalla: row.mahallaName || (typeof row.mahallaId === 'object' ? row.mahallaId?.mahallaName : row.mahallaId) || '',
          Holati: !row.document_id ? 'Yangi' : 'Hujjat yaratilgan'
        }));

        const ws = XLSX.utils.json_to_sheet(formatted);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Abonentlar_Xatlovi');
        XLSX.writeFile(wb, `abonentlar_xatlovi_${new Date().toISOString().slice(0, 10)}.xlsx`);
        toast.success("Abonentlar ro'yxati Excelga yuklandi");
      } catch (error) {
        toast.error(errorText(error, "Ma'lumotlarni yuklashda xatolik"));
      }
    });

  const handleClickRefresh = () =>
    withBusy('refresh', async () => {
      if (rows.length === 0) return;
      const progress = { done: 0, total: rows.length, failed: 0 };
      setRefreshProgress({ ...progress });
      let lastError = '';
      for (const row of rows) {
        try {
          await api.patch(`/yashovchi-soni-xatlov/update-from-tozamakon/${row._id}`, {
            abonentId: row.abonentId
          });
        } catch (error) {
          progress.failed++;
          lastError = errorText(error, '');
        }
        progress.done++;
        setRefreshProgress({ ...progress });
      }
      const ok = progress.total - progress.failed;
      if (progress.failed) {
        toast.warning(`${ok} ta yangilandi, ${progress.failed} tasida xato${lastError ? `: ${lastError}` : ''}`);
      } else {
        toast.success(`${ok} ta ma'lumot yangilandi`);
      }
      setRefreshProgress(null);
      toggleRefresh();
    });

  const handleConfirmDirectRow = (row: any) => {
    const inspectorLabel = row.from?.first_name || row.from?.user_name || 'Nazoratchi';
    setConfirmAction({
      title: 'Hujjatsiz tasdiqlash (PDF chek)',
      text: (
        <>
          <b>{row.fio || row.accountNumber}</b> (Hisob: <code>{row.accountNumber}</code>) yashovchi soni{' '}
          <b>{row.currentInhabitantCount ?? 0} → {row.YASHOVCHILAR} nafar</b> ga oshiriladi.
          <br />
          <br />
          Nazoratchi <b>{inspectorLabel}</b> nomi va vaqti ko‘rsatilgan kichik PDF chek avtomatik yaratilib, TozaMakon «Yashovchi sonini ko‘paytirish» qulayligi orqali (aktsiz) bazaga kiritiladi.
        </>
      ),
      confirmLabel: 'Tasdiqlash',
      color: 'success',
      onConfirm: async () => {
        setKeyBusy(`confirm:${row._id}`, true);
        try {
          const { data } = await api.post(`/yashovchi-soni-xatlov/confirm-direct/${row._id}`);
          toast.success(data?.message || 'Yashovchi soni muvaffaqiyatli oshirildi');
          toggleRefresh();
        } catch (error: any) {
          toast.error(error?.response?.data?.message || 'Tasdiqlashda xatolik yuz berdi');
        } finally {
          setKeyBusy(`confirm:${row._id}`, false);
        }
      }
    });
  };

  const handleConfirmDirectSelectedRows = () => {
    if (!selectedTab0RowIds.length) return;
    setConfirmAction({
      title: 'Tanlanganlarni hujjatsiz tasdiqlash',
      text: `Tanlangan ${selectedTab0RowIds.length} ta abonentning yashovchi soni avtomatik PDF chek bilan TozaMakon «Yashovchi sonini ko‘paytirish» qulayligi orqali (aktsiz) bazaga kiritiladi. Davom etasizmi?`,
      confirmLabel: `${selectedTab0RowIds.length} tasini tasdiqlash`,
      color: 'success',
      onConfirm: async () => {
        setKeyBusy('batchConfirm0', true);
        try {
          const { data } = await api.post('/yashovchi-soni-xatlov/confirm-direct-many', { ids: selectedTab0RowIds });
          if (data?.data?.failedCount > 0) {
            toast.warning(data?.message || `${data.data.successCount} ta tasdiqlandi, ${data.data.failedCount} tasida xato`);
          } else {
            toast.success(data?.message || `${selectedTab0RowIds.length} ta yozuv tasdiqlandi`);
          }
          setSelectionModelTab0({ type: 'include', ids: new Set() });
          toggleRefresh();
        } catch (error: any) {
          toast.error(error?.response?.data?.message || 'Tasdiqlashda xatolik yuz berdi');
        } finally {
          setKeyBusy('batchConfirm0', false);
        }
      }
    });
  };

  const handleCancelTab0Row = (row: any) => {
    setConfirmAction({
      title: 'So‘rovni bekor qilish',
      text: (
        <>
          <b>{row.fio || row.accountNumber}</b> (Hisob: <code>{row.accountNumber}</code>) so‘rovi rostdan ham bekor qilinsinmi?
        </>
      ),
      confirmLabel: 'Bekor qilish',
      color: 'warning',
      onConfirm: async () => {
        setKeyBusy(`tab0:${row._id}`, true);
        try {
          await api.put(`/yashovchi-soni-xatlov/cancel-request/${row._id}`);
          toast.info(`${row.accountNumber || row.fio} so‘rovi bekor qilindi`);
          fetchRows();
        } catch (error: any) {
          toast.error(error?.response?.data?.message || 'Bekor qilib bo‘lmadi');
        } finally {
          setKeyBusy(`tab0:${row._id}`, false);
        }
      }
    });
  };

  const handleDeleteTab0Row = (row: any) => {
    setConfirmAction({
      title: 'So‘rovni butunlay o‘chirish',
      text: (
        <>
          <b>{row.fio || row.accountNumber}</b> (Hisob: <code>{row.accountNumber}</code>) so‘rovi bazadan butunlay o‘chiriladi. Bu amalni
          qaytarib bo‘lmaydi.
        </>
      ),
      confirmLabel: 'O‘chirish',
      color: 'error',
      onConfirm: async () => {
        setKeyBusy(`tab0:${row._id}`, true);
        try {
          await api.delete(`/yashovchi-soni-xatlov/${row._id}`);
          toast.success(`${row.accountNumber || row.fio} so‘rovi muvaffaqiyatli o‘chirildi`);
          fetchRows();
        } catch (error: any) {
          toast.error(error?.response?.data?.message || 'O‘chirib bo‘lmadi');
        } finally {
          setKeyBusy(`tab0:${row._id}`, false);
        }
      }
    });
  };

  const handleCancelSelectedTab0Rows = () => {
    if (!selectedTab0RowIds.length) return;
    setConfirmAction({
      title: 'Tanlangan so‘rovlarni bekor qilish',
      text: `Tanlangan ${selectedTab0RowIds.length} ta xatlov so‘rovi bekor qilinadi. Davom etasizmi?`,
      confirmLabel: `${selectedTab0RowIds.length} tasini bekor qilish`,
      color: 'warning',
      onConfirm: async () => {
        setKeyBusy('batchCancel0', true);
        try {
          const res = await api.post('/yashovchi-soni-xatlov/cancel-many', { ids: selectedTab0RowIds });
          toast.info(res.data?.message || `${selectedTab0RowIds.length} ta so‘rov bekor qilindi`);
          setSelectionModelTab0({ type: 'include', ids: new Set() });
          fetchRows();
        } catch (error: any) {
          toast.error(error?.response?.data?.message || 'Bekor qilishda xatolik yuz berdi');
        } finally {
          setKeyBusy('batchCancel0', false);
        }
      }
    });
  };

  const handleDeleteSelectedTab0Rows = () => {
    if (!selectedTab0RowIds.length) return;
    setConfirmAction({
      title: 'Tanlangan so‘rovlarni o‘chirish',
      text: `Tanlangan ${selectedTab0RowIds.length} ta xatlov so‘rovi butunlay o‘chiriladi. Bu amalni qaytarib bo‘lmaydi. Davom etasizmi?`,
      confirmLabel: `${selectedTab0RowIds.length} tasini o‘chirish`,
      color: 'error',
      onConfirm: async () => {
        setKeyBusy('batchDelete0', true);
        try {
          const res = await api.post('/yashovchi-soni-xatlov/delete-many', { ids: selectedTab0RowIds });
          toast.success(res.data?.message || `${selectedTab0RowIds.length} ta so‘rov o‘chirildi`);
          setSelectionModelTab0({ type: 'include', ids: new Set() });
          fetchRows();
        } catch (error: any) {
          toast.error(error?.response?.data?.message || 'O‘chirishda xatolik yuz berdi');
        } finally {
          setKeyBusy('batchDelete0', false);
        }
      }
    });
  };

  return {
    rows,
    total,
    pagination,
    ui,
    apiRef,
    mahallaOptions,
    selectionModelTab0,
    setSelectionModelTab0,
    selectedTab0RowIds,
    refreshProgress,
    updatePagination,
    handleCreateDalolatnoma,
    handleDownloadExcel,
    handleClickRefresh,
    handleConfirmDirectRow,
    handleConfirmDirectSelectedRows,
    handleCancelTab0Row,
    handleDeleteTab0Row,
    handleCancelSelectedTab0Rows,
    handleDeleteSelectedTab0Rows
  };
}
