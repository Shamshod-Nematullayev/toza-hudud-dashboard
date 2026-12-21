import { useCallback, useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import { toast } from 'react-toastify';

import { promptDialog } from 'ui-component/ConfirmDialog';
import api from 'utils/api';
import useOdamSoniXatlovStore from '../odamSoniXatlovStore';
import { getRequestdocumentByIds } from 'services/getRequestdocumentByIds';
import { getXatlovDocumentById } from 'services/getXatlovDocumentById';
import { getMahallaById } from 'services/getMahallaById';
import { IMultiplyRequest, IXatlovDocument } from 'types/billing';
import { errorText } from '../utils/xatlovHelpers';

interface UseXatlovDalolatnomalarParams {
  mahallalarList: any[];
  refreshToggle: boolean;
  withBusy: <T>(key: string, fn: () => Promise<T>) => Promise<T | undefined>;
}

export function useXatlovDalolatnomalar({
  mahallalarList,
  refreshToggle,
  withBusy
}: UseXatlovDalolatnomalarParams) {
  const { toggleRefresh, setPrintModal } = useOdamSoniXatlovStore();

  const [dalolatnomaRows, setDalolatnomaRows] = useState<any[]>([]);
  const [dalolatnomaPaging, setDalolatnomaPaging] = useState({ page: 0, pageSize: 15 });
  const [dalolatnomaMeta, setDalolatnomaMeta] = useState({ rowCount: 0 });
  const [dalolatnomaStatusFilter, setDalolatnomaStatusFilter] = useState<string>('all');
  const [dalolatnomaMahallaFilter, setDalolatnomaMahallaFilter] = useState<string>('');
  const [dalolatnomaLoading, setDalolatnomaLoading] = useState(false);

  const [currentDocument, setCurrentDocument] = useState<IXatlovDocument>();
  const [requestDocuments, setRequestDocuments] = useState<IMultiplyRequest[]>([]);
  const [openPreviewDialog, setOpenPreviewDialog] = useState(false);

  const fetchDalolatnomalar = useCallback(async () => {
    setDalolatnomaLoading(true);
    try {
      const { data } = await api.get('/yashovchi-soni-xatlov/get-dalolatnomalar', {
        params: {
          page: dalolatnomaPaging.page,
          pageSize: dalolatnomaPaging.pageSize,
          status: dalolatnomaStatusFilter !== 'all' ? dalolatnomaStatusFilter : undefined,
          mahallaId: dalolatnomaMahallaFilter || undefined
        }
      });
      setDalolatnomaRows((data.rows || []).map((row: any, i: number) => ({ ...row, id: i + 1, date: new Date(row.date) })));
      setDalolatnomaMeta(data.meta || { rowCount: 0 });
    } catch (err) {
      console.error(err);
      toast.error(errorText(err, 'Dalolatnomalar ro‘yxatini yuklab bo‘lmadi'));
    } finally {
      setDalolatnomaLoading(false);
    }
  }, [dalolatnomaPaging, dalolatnomaStatusFilter, dalolatnomaMahallaFilter]);

  useEffect(() => {
    fetchDalolatnomalar();
  }, [fetchDalolatnomalar, refreshToggle]);

  const handleExportDalolatnomalarExcel = () =>
    withBusy('excel1', async () => {
      try {
        const { data } = await api.get('/yashovchi-soni-xatlov/get-dalolatnomalar', {
          params: {
            page: 0,
            pageSize: 10000,
            status: dalolatnomaStatusFilter !== 'all' ? dalolatnomaStatusFilter : undefined,
            mahallaId: dalolatnomaMahallaFilter || undefined
          }
        });

        const exportRows = (data.rows || []).map((row: any, i: number) => {
          const mahallaName = mahallalarList.find((m) => m.id === row.mahallaId)?.name || row.mahallaId;
          let statusText = 'Bajarilmadi';
          if (row.isCancel || row.status === 'bekor_qilingan') {
            statusText = 'Bekor qilingan';
          } else if (row.status === 'bajarildi' || row.isConfirmed) {
            statusText = 'Bajarildi';
          } else if (row.status === 'qisman_bajarildi') {
            statusText = `Qisman bajarildi (${row.confirmedCount || 0}/${row.totalCount || row.request_ids?.length || 0})`;
          }

          return {
            '№': i + 1,
            'Dalolatnoma raqami': row.documentNumber,
            Mahalla: mahallaName,
            'Yaratilgan sana': row.date ? new Date(row.date).toLocaleDateString() : '-',
            'Abonentlar soni': row.totalCount || row.request_ids?.length || 0,
            'Tasdiqlangan soni': row.confirmedCount || 0,
            Holati: statusText,
            'Bekor qilish sababi': row.cancelDescription || ''
          };
        });

        const ws = XLSX.utils.json_to_sheet(exportRows);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Dalolatnomalar');
        XLSX.writeFile(wb, `dalolatnomalar_royxati_${new Date().toISOString().slice(0, 10)}.xlsx`);
        toast.success("Dalolatnomalar ro'yxati Excelga yuklandi");
      } catch (err) {
        toast.error(errorText(err, 'Dalolatnomalarni yuklashda xatolik'));
      }
    });

  const handleClickCancelDalolatnoma = async (doc: IXatlovDocument) => {
    const reason = await promptDialog({
      title: 'Dalolatnomani bekor qilish',
      message: `№ ${doc.documentNumber} dalolatnoma bekor qilinadi.`,
      label: 'Bekor qilish sababi',
      required: true,
      multiline: true,
      confirmText: 'Bekor qilish',
      cancelText: 'Yopish',
      color: 'warning'
    });
    if (!reason?.trim()) return;
    await withBusy(`cancelDoc:${doc._id}`, async () => {
      try {
        await api.put('/yashovchi-soni-xatlov/cancel-document/' + doc._id, {
          cancelDescription: reason.trim()
        });
        toast.info(`Dalolatnoma № ${doc.documentNumber} bekor qilindi`);
        fetchDalolatnomalar();
        toggleRefresh();
      } catch (err) {
        toast.error(errorText(err, 'Dalolatnomani bekor qilib bo‘lmadi'));
      }
    });
  };

  const handleClickViewDalolatnoma = (doc: IXatlovDocument) =>
    withBusy(`view:${doc._id}`, async () => {
      try {
        const reqDocs = await getRequestdocumentByIds(doc.request_ids);
        setCurrentDocument(doc);
        setRequestDocuments(reqDocs);
        setOpenPreviewDialog(true);
      } catch (err) {
        toast.error(errorText(err, 'Dalolatnoma tarkibini yuklab bo‘lmadi'));
      }
    });

  const printDalolatnoma = async (doc: IXatlovDocument) => {
    const dalolatnomaData = await getXatlovDocumentById(doc._id);
    const reqDocs = await getRequestdocumentByIds(doc.request_ids);
    const mahalla = await getMahallaById(doc.mahallaId.toString());

    useOdamSoniXatlovStore.setState((state) => ({
      dalolatnoma: {
        ...state.dalolatnoma,
        data: dalolatnomaData,
        mahalla: {
          ...mahalla.data,
          biriktirilganNazoratchi: {
            inspector_name: mahalla.data.biriktirilganNazoratchi?.inspector_name || ''
          },
          mfy_rais_name: mahalla.data.mfy_rais_name,
          name: mahalla.data.name
        },
        rows: reqDocs.map((r: any) => ({ ...r, accountNumber: r.KOD.toString() })),
        _id: dalolatnomaData._id,
        documentNumber: dalolatnomaData.documentNumber,
        isPrinting: true
      }
    }));
    setPrintModal(true);
  };

  const handleClickPrintDalolatnoma = (doc: IXatlovDocument) =>
    withBusy(`print:${doc._id}`, async () => {
      try {
        await printDalolatnoma(doc);
      } catch (err) {
        toast.error(errorText(err, 'Chop etish uchun ma’lumotlarni yuklab bo‘lmadi'));
      }
    });

  return {
    dalolatnomaRows,
    dalolatnomaPaging,
    setDalolatnomaPaging,
    dalolatnomaMeta,
    dalolatnomaStatusFilter,
    setDalolatnomaStatusFilter,
    dalolatnomaMahallaFilter,
    setDalolatnomaMahallaFilter,
    dalolatnomaLoading,
    currentDocument,
    requestDocuments,
    openPreviewDialog,
    setOpenPreviewDialog,
    fetchDalolatnomalar,
    handleExportDalolatnomalarExcel,
    handleClickCancelDalolatnoma,
    handleClickViewDalolatnoma,
    handleClickPrintDalolatnoma
  };
}
