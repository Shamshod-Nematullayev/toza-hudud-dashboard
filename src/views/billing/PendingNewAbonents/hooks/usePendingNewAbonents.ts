import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import api from 'utils/api';
import { IApprovePayload, INewAbonentItem, IStats } from '../types';

export type PendingStatusTab = 'all' | 'pending' | 'document_created' | 'approved' | 'rejected';

export function usePendingNewAbonents() {
  const [items, setItems] = useState<INewAbonentItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [stats, setStats] = useState<IStats>({ total: 0, pending: 0, document_created: 0, approved: 0, rejected: 0 });

  const [statusTab, setStatusTab] = useState<PendingStatusTab>('pending');
  const [search, setSearch] = useState<string>('');
  const [searchInput, setSearchInput] = useState<string>('');
  const [page, setPage] = useState<number>(0);
  const [rowsPerPage, setRowsPerPage] = useState<number>(10);
  const [totalCount, setTotalCount] = useState<number>(0);

  const [selectedItem, setSelectedItem] = useState<INewAbonentItem | null>(null);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [createManualOpen, setCreateManualOpen] = useState<boolean>(false);
  const [excelImportOpen, setExcelImportOpen] = useState<boolean>(false);
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [rowActionLoading, setRowActionLoading] = useState<string | null>(null);
  const [todayRefreshTrigger, setTodayRefreshTrigger] = useState<number>(0);
  const [newlyCreatedId, setNewlyCreatedId] = useState<string | null>(null);

  const [printItem, setPrintItem] = useState<INewAbonentItem | null>(null);
  const [printDialogOpen, setPrintDialogOpen] = useState<boolean>(false);
  const [importScannedModalOpen, setImportScannedModalOpen] = useState<boolean>(false);

  const [rowRejectItem, setRowRejectItem] = useState<INewAbonentItem | null>(null);
  const [rowRejectDialogOpen, setRowRejectDialogOpen] = useState<boolean>(false);

  const [rokirovkaItem, setRokirovkaItem] = useState<INewAbonentItem | null>(null);
  const [rokirovkaModalOpen, setRokirovkaModalOpen] = useState<boolean>(false);

  const [conflictRequestId, setConflictRequestId] = useState<string | null>(null);

  const [queueIndex, setQueueIndex] = useState<number>(0);
  const [autoAdvance, setAutoAdvance] = useState<boolean>(true);

  const pendingQueue = useMemo(() => {
    return items.filter((item) => item.status === 'pending' || item.status === 'document_created');
  }, [items]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/pendingNewAbonents', {
        params: {
          page: page + 1,
          limit: rowsPerPage,
          status: statusTab,
          search: search.trim()
        }
      });
      const data = res.data;
      if (data.ok || data.success) {
        setItems(data.items || data.pendingNewAbonents || []);
        setTotalCount(data.total || data.count || 0);
        if (data.stats) setStats(data.stats);
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err?.response?.data?.message || "Yangi abonentlar ro'yxatini yuklashda xatolik yuz berdi");
    } finally {
      setLoading(false);
    }
  }, [page, rowsPerPage, statusTab, search]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleOpenPrint = (item: INewAbonentItem) => {
    setPrintItem(item);
    setPrintDialogOpen(true);
  };

  const handleOpenReview = async (item: INewAbonentItem) => {
    const pIndex = pendingQueue.findIndex((q) => q._id === item._id);
    setQueueIndex(pIndex >= 0 ? pIndex : 0);
    setSelectedItem(item);
    setModalOpen(true);

    try {
      const res = await api.get(`/pendingNewAbonents/get-by-id/${item._id}`);
      if (res.data?.ok && res.data?.data) setSelectedItem(res.data.data);
    } catch {}
  };

  const handleStartFastQueue = async () => {
    if (pendingQueue.length === 0) {
      toast.info('Hozirda kutilayotgan so‘rovlar mavjud emas');
      return;
    }
    setQueueIndex(0);
    setSelectedItem(pendingQueue[0]);
    setModalOpen(true);
    try {
      const res = await api.get(`/pendingNewAbonents/get-by-id/${pendingQueue[0]._id}`);
      if (res.data?.ok && res.data?.data) setSelectedItem(res.data.data);
    } catch {}
  };

  const handleNextInQueue = () => {
    if (queueIndex < pendingQueue.length - 1) {
      const nextIdx = queueIndex + 1;
      setQueueIndex(nextIdx);
      setSelectedItem(pendingQueue[nextIdx]);
    } else {
      toast.success('Barcha kutilayotgan so‘rovlar ko‘rib chiqildi!');
      setModalOpen(false);
    }
  };

  const handlePrevInQueue = () => {
    if (queueIndex > 0) {
      const prevIdx = queueIndex - 1;
      setQueueIndex(prevIdx);
      setSelectedItem(pendingQueue[prevIdx]);
    }
  };

  const advanceOrCloseModal = () => {
    if (modalOpen && autoAdvance) {
      if (queueIndex < pendingQueue.length - 1) handleNextInQueue();
      else setModalOpen(false);
    } else if (modalOpen) {
      setModalOpen(false);
    }
  };

  const handleApprove = async (id: string, payload?: IApprovePayload): Promise<boolean> => {
    setRowActionLoading(id);
    setActionLoading(true);
    try {
      const res = await api.post(`/pendingNewAbonents/accept/${id}`, payload || {});
      if (res.data?.ok) {
        toast.success(res.data.message || `Abonent muvaffaqiyatli ochildi! Hisob raqami: ${res.data.accountNumber || ''}`);
        setNewlyCreatedId(id);
        setTodayRefreshTrigger((prev) => prev + 1);
        advanceOrCloseModal();
        fetchData();
        return true;
      }
      toast.error(res.data?.message || 'Tasdiqlashda xatolik yuz berdi');
      return false;
    } catch (err: any) {
      console.error(err);
      const errData = err?.response?.data;
      if (errData?.code === 'CADASTRAL_NUMBER_ALREADY_EXISTS') {
        toast.warning("Kadastr raqami boshqa abonentga biriktirilgan — so'rovni mavjud abonentga yo'naltirishingiz mumkin");
        setConflictRequestId(id);
        return false;
      }
      toast.error(errData?.message || 'Tasdiqlashda xatolik yuz berdi');
      return false;
    } finally {
      setActionLoading(false);
      setRowActionLoading(null);
    }
  };

  const handleOpenRowReject = (item: INewAbonentItem) => {
    setRowRejectItem(item);
    setRowRejectDialogOpen(true);
  };

  const handleConfirmReject = async (reason: string) => {
    if (!rowRejectItem) return;
    setRowActionLoading(rowRejectItem._id);
    setActionLoading(true);
    try {
      const res = await api.post(`/pendingNewAbonents/cancel/${rowRejectItem._id}`, { reason });
      if (res.data?.ok) {
        toast.success(res.data.message || 'So‘rov muvaffaqiyatli rad etildi');
        setRowRejectDialogOpen(false);
        setRowRejectItem(null);
        advanceOrCloseModal();
        fetchData();
      } else {
        toast.error(res.data?.message || 'Rad etishda xatolik yuz berdi');
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err?.response?.data?.message || 'Rad etishda xatolik yuz berdi');
    } finally {
      setActionLoading(false);
      setRowActionLoading(null);
    }
  };

  const handleOpenRokirovka = (item: INewAbonentItem) => {
    setRokirovkaItem(item);
    setRokirovkaModalOpen(true);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    setSearch(searchInput);
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setSearch('');
    setPage(0);
  };

  const copyToClipboard = (text?: string, label?: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    toast.info(`${label || 'Matn'} nusxalandi: ${text}`);
  };

  const getFullName = (item: INewAbonentItem) => {
    return (
      item.abonent_name ||
      `${item.citizen?.lastName || ''} ${item.citizen?.firstName || ''} ${item.citizen?.patronymic || ''}`.trim() ||
      'Noma’lum fuqaro'
    );
  };

  return {
    items,
    loading,
    stats,
    statusTab,
    setStatusTab,
    searchInput,
    setSearchInput,
    page,
    setPage,
    rowsPerPage,
    setRowsPerPage,
    totalCount,
    selectedItem,
    modalOpen,
    setModalOpen,
    createManualOpen,
    setCreateManualOpen,
    excelImportOpen,
    setExcelImportOpen,
    actionLoading,
    rowActionLoading,
    todayRefreshTrigger,
    setTodayRefreshTrigger,
    newlyCreatedId,
    setNewlyCreatedId,
    printItem,
    setPrintItem,
    printDialogOpen,
    setPrintDialogOpen,
    importScannedModalOpen,
    setImportScannedModalOpen,
    rowRejectDialogOpen,
    setRowRejectDialogOpen,
    setRowRejectItem,
    rokirovkaItem,
    setRokirovkaItem,
    rokirovkaModalOpen,
    setRokirovkaModalOpen,
    conflictRequestId,
    setConflictRequestId,
    queueIndex,
    autoAdvance,
    setAutoAdvance,
    pendingQueue,
    fetchData,
    handleOpenPrint,
    handleOpenReview,
    handleStartFastQueue,
    handleNextInQueue,
    handlePrevInQueue,
    advanceOrCloseModal,
    handleApprove,
    handleOpenRowReject,
    handleConfirmReject,
    handleOpenRokirovka,
    handleSearchSubmit,
    handleClearSearch,
    copyToClipboard,
    getFullName
  };
}
