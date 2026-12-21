import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import dayjs, { Dayjs } from 'dayjs';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';

import api from 'utils/api';
import { useTariff } from 'hooks/useTariff';
import { getCleanAsoslantiruvchi } from '../../../CreateAbonentPetition.jsx/useStore';
import { calculateTariffBreakdown, explainCalculationReason, CalculationAuditResult } from '../../utils/arizaAuditUtils';
import { fetchAbonentLocation, saveAbonentLocation, isValidLatLng } from 'services/abonentLocation';

interface UseArizaAuditDataParams {
  arizaProp: any;
  initialPdfUrl?: string | null;
  onReloadList?: () => void;
}

export function useArizaAuditData({ arizaProp, initialPdfUrl, onReloadList }: UseArizaAuditDataParams) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { tariffs } = useTariff();

  const [syncedAriza, setSyncedAriza] = useState<any>(null);
  useEffect(() => {
    setSyncedAriza(null);
  }, [arizaProp]);
  const ariza = syncedAriza && syncedAriza._id === arizaProp?._id ? syncedAriza : arizaProp;

  const [pdfFileUrl, setPdfFileUrl] = useState<string | null>(initialPdfUrl || null);
  const [isLoadingPdf, setIsLoadingPdf] = useState(false);
  const [pdfContainerHeight, setPdfContainerHeight] = useState<number>(580);
  const [isUpdatingFromBilling, setIsUpdatingFromBilling] = useState(false);
  const autoSyncedIdsRef = useRef<Set<string>>(new Set());

  const handlePdfResizeStart = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    const startY = e.clientY;
    const startHeight = pdfContainerHeight;
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'ns-resize';

    const onMouseMove = (moveEvent: MouseEvent) => {
      const nextHeight = Math.max(240, Math.min(1400, startHeight + (moveEvent.clientY - startY)));
      setPdfContainerHeight(nextHeight);
    };

    const onMouseUp = () => {
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  const [actChangerOpen, setActChangerOpen] = useState(false);
  const [actDetailOpen, setActDetailOpen] = useState(false);
  const [actDetailLoading, setActDetailLoading] = useState(false);
  const [selectedActDetail, setSelectedActDetail] = useState<{
    title: string;
    actId?: number | string | null;
    data?: any;
  } | null>(null);

  const [abonentActsOpen, setAbonentActsOpen] = useState(false);
  const [abonentActsLoading, setAbonentActsLoading] = useState(false);
  const [abonentActsLicshet, setAbonentActsLicshet] = useState<string>('');
  const [abonentActsTitle, setAbonentActsTitle] = useState<string>('');
  const [abonentActsRows, setAbonentActsRows] = useState<any[]>([]);

  const [calcOpen, setCalcOpen] = useState(false);
  const [calcStartMonth, setCalcStartMonth] = useState<Dayjs | null>(null);
  const [calcEndMonth, setCalcEndMonth] = useState<Dayjs | null>(dayjs());
  const [calcInhabitants, setCalcInhabitants] = useState<number>(1);
  const [calcResult, setCalcResult] = useState<CalculationAuditResult | null>(null);
  const [showTariffGuide, setShowTariffGuide] = useState(false);

  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [pasteImageOpen, setPasteImageOpen] = useState(false);

  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number; source?: string } | null>(
    ariza?.location && isValidLatLng(ariza.location.lat, ariza.location.lng) ? ariza.location : null
  );
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);

  const handleFetchPdf = async () => {
    setIsLoadingPdf(true);
    try {
      const fileId = ariza?.aktInfo?.fileId || ariza?.fileId;
      if (fileId) {
        const cleanFileId = fileId.includes('*') ? fileId.split('*').pop() : fileId;
        const res = await api.get('/billing/get-file/', {
          params: { file_id: cleanFileId },
          headers: { 'hide-error': true }
        });
        if (res.data?.file) {
          setPdfFileUrl(res.data.file);
          toast.success('PDF fayl muvaffaqiyatli yuklandi');
          return;
        }
      }
      if (ariza?.akt_id) {
        const res = await api.get(`/billing/get-act-file/${ariza.akt_id}`);
        if (res.data?.file) {
          setPdfFileUrl(res.data.file);
          toast.success('Fayl Tozamakon tizimidan muvaffaqiyatli yuklandi');
          return;
        }
      }
      toast.warn('Tozamakonda ushbu arizaga/aktga biriktirilgan fayl topilmadi');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Faylni yuklashda xatolik yuz berdi');
    } finally {
      setIsLoadingPdf(false);
    }
  };

  useEffect(() => {
    if (initialPdfUrl) {
      setPdfFileUrl(initialPdfUrl);
      return;
    }
    const loadInitialPdf = async () => {
      const fileId = ariza?.aktInfo?.fileId || ariza?.fileId;
      if (fileId) {
        setIsLoadingPdf(true);
        try {
          const cleanFileId = fileId.includes('*') ? fileId.split('*').pop() : fileId;
          const res = await api.get('/billing/get-file/', {
            params: { file_id: cleanFileId },
            headers: { 'hide-error': true }
          });
          if (res.data?.file) {
            setPdfFileUrl(res.data.file);
            return;
          }
        } catch {
          // ignore fallback to act file
        } finally {
          setIsLoadingPdf(false);
        }
      }
      if (ariza?.akt_id) {
        setIsLoadingPdf(true);
        try {
          const res = await api.get(`/billing/get-act-file/${ariza.akt_id}`);
          if (res.data?.file) {
            setPdfFileUrl(res.data.file);
            return;
          }
        } catch {
          // ignore
        } finally {
          setIsLoadingPdf(false);
        }
      }
      setPdfFileUrl(null);
    };
    loadInitialPdf();
  }, [ariza, initialPdfUrl]);

  useEffect(() => {
    if (ariza?.location && isValidLatLng(ariza.location.lat, ariza.location.lng)) {
      setCurrentLocation(ariza.location);
      return;
    }
    if (ariza?.abonentId) {
      let cancelled = false;
      setLocationLoading(true);
      fetchAbonentLocation(ariza.abonentId)
        .then((res) => {
          if (!cancelled && res.location && isValidLatLng(res.location.lat, res.location.lng)) {
            setCurrentLocation({ lat: res.location.lat, lng: res.location.lng, source: res.location.source });
          }
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setLocationLoading(false);
        });
      return () => {
        cancelled = true;
      };
    } else {
      setCurrentLocation(null);
    }
  }, [ariza]);

  const handleSaveLocation = async (point: { lat: number; lng: number; source?: any; accuracy?: number }) => {
    if (!ariza) return;
    try {
      if (ariza.abonentId) {
        await saveAbonentLocation(ariza.abonentId, point, {
          accountNumber: ariza.licshet,
          fullName: ariza.fullName || ariza.fio,
          mahallaName: ariza.address || ariza.manzil
        });
      }
      setCurrentLocation({ lat: point.lat, lng: point.lng, source: point.source });
      toast.success('Xaritadagi joylashuv muvaffaqiyatli saqlandi');
      if (onReloadList) onReloadList();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Joylashuvni saqlashda xatolik yuz berdi');
    }
  };

  const docType = ariza?.document_type || 'odam_soni';
  const isRecalcType = ['odam_soni', 'vafot', 'viza', 'gps'].includes(docType);
  const isGps = docType === 'gps';
  const isDvaynik = docType === 'dvaynik';
  const isMoneyTransfer = ['pul_kuchirish', 'tulov_kuchirish'].includes(docType);
  const isResidentTransfer = docType === 'yashovchi_kuchirish';
  const isCancelContract = docType === 'cancelContract';

  const reasonInfo = useMemo(() => explainCalculationReason(ariza), [ariza]);

  const rawPeriods: any[] = useMemo(() => {
    if (Array.isArray(ariza?.recalculationPeriods) && ariza.recalculationPeriods.length > 0) {
      return ariza.recalculationPeriods;
    }
    if (Array.isArray(ariza?.bosqichlar) && ariza.bosqichlar.length > 0) {
      return ariza.bosqichlar.map((b: any) => {
        const [fm, fy] = b.from.split('.').map(Number);
        const [tm, ty] = b.to.split('.').map(Number);
        return {
          startDate: new Date(fy, fm - 1, 1),
          endDate: new Date(ty, tm - 1, 1),
          yashovchilar_soni: b.count,
          total: Number(b.amount || 0)
        };
      });
    }
    return [];
  }, [ariza]);

  const autoAdjustInfo = useMemo(() => {
    const isActEntered = Boolean(ariza?.akt_id || ariza?.status === 'akt_kiritilgan' || ariza?.status === 'tasdiqlangan');
    if (!isActEntered || !ariza?.autoAdjust) return null;

    const adj = ariza.autoAdjust;
    const amount = Number(adj.adjustment ?? adj.adjustmentAmount ?? 0);
    if (amount === 0 && !adj.isAdjusted) return null;

    return {
      isAdjusted: true,
      startPeriod: adj.actMonth || adj.startPeriod || (ariza.sana ? dayjs(ariza.sana).format('MM.YYYY') : ''),
      endPeriod: adj.currentMonth || adj.endPeriod || (ariza.akt_date ? dayjs(ariza.akt_date).format('MM.YYYY') : ''),
      monthsCount: adj.monthsDiff || adj.monthsCount || 1,
      inhabitantsDiff:
        adj.inhabitantDiff || adj.inhabitantsDiff || Number(ariza.current_prescribed_cnt) - Number(ariza.next_prescribed_cnt),
      oldCount: adj.currentInhabitantCount || ariza.current_prescribed_cnt,
      newCount: adj.nextInhabitantCount || ariza.next_prescribed_cnt,
      adjustmentAmount: amount,
      difference: amount
    };
  }, [ariza]);

  const recalcTotalSum = useMemo(() => {
    let sum = rawPeriods.reduce((acc, p) => acc + (Number(p.total) || 0), 0);
    if (autoAdjustInfo?.adjustmentAmount) sum += Number(autoAdjustInfo.adjustmentAmount);
    return sum;
  }, [rawPeriods, autoAdjustInfo]);

  const aktAmount = useMemo(() => {
    const raw = ariza?.aktSummCounts?.total ?? ariza?.aktSummasi ?? ariza?.akt_sum;
    return Number(raw || 0);
  }, [ariza]);

  const warningMessageText = useMemo(() => {
    if (ariza?.aktInfo?.warningMessage) return ariza.aktInfo.warningMessage;
    if (ariza?.warningMessage) return ariza.warningMessage;
    if (ariza?.warning_comment) return ariza.warning_comment;
    if (Array.isArray(ariza?.actHistory)) {
      const w = ariza.actHistory.find((h: any) => h.warningMessage || h.status === 'WARNED');
      if (w?.warningMessage) return w.warningMessage;
      if (w?.reason) return w.reason;
    }
    return null;
  }, [ariza]);

  const warningDateText = useMemo(() => {
    const d = ariza?.aktInfo?.warningDate || ariza?.warningDate;
    return d ? dayjs(d).format('DD.MM.YYYY') : null;
  }, [ariza]);

  const cancellationText = useMemo(() => {
    if (ariza?.canceling_description) return ariza.canceling_description;
    if (ariza?.cancellationConclusion) return ariza.cancellationConclusion;
    if (ariza?.aktInfo?.cancellationReason) return ariza.aktInfo.cancellationReason;
    if (Array.isArray(ariza?.actHistory)) {
      const c = ariza.actHistory.find((h: any) => h.cancellationConclusion || h.status === 'CANCELLED' || h.action === 'cancelled');
      if (c?.cancellationConclusion) return c.cancellationConclusion;
      if (c?.reason) return c.reason;
      if (c?.description) return c.description;
    }
    return null;
  }, [ariza]);

  const cancellationDateText = useMemo(() => {
    const d = ariza?.canceling_date || ariza?.updatedAt;
    return d ? dayjs(d).format('DD.MM.YYYY') : null;
  }, [ariza]);

  const isActEntered = Boolean(ariza?.akt_id || ariza?.status === 'akt_kiritilgan' || ariza?.status === 'tasdiqlangan');
  const isCancelled = ariza?.status === 'bekor qilindi';
  const isConfirmed = ariza?.status === 'tasdiqlangan';

  const canEditRecalculation =
    !isCancelled &&
    (['odam_soni', 'viza', 'death', 'vafot', 'cancelContract'].includes(docType) ||
      (Array.isArray(ariza?.recalculationPeriods) && ariza.recalculationPeriods.length > 0));

  const handleEditRecalculation = () => {
    if (!ariza?._id) return;
    navigate(`/billing/createAbonentAriza?editArizaId=${ariza._id}`);
  };

  const handleCopyLicshet = () => {
    if (!ariza?.licshet) return;
    navigator.clipboard.writeText(ariza.licshet);
    toast.success(`Hisob raqami nusxalandi: ${ariza.licshet}`);
  };

  const handleOpenAbonentActs = async (licshet?: string, ownerName?: string) => {
    if (!licshet) return;
    setAbonentActsLicshet(licshet);
    setAbonentActsTitle(ownerName ? `${licshet} — ${ownerName}` : licshet);
    setAbonentActsRows([]);
    setAbonentActsOpen(true);
    setAbonentActsLoading(true);
    try {
      const res = await api.get(`/billing/get-abonent-acts-by-licshet/${encodeURIComponent(licshet)}`, {
        headers: { 'hide-error': true }
      });
      const rows = Array.isArray(res.data?.rows) ? res.data.rows : [];
      rows.sort((a: any, b: any) => (Number(b.id) || 0) - (Number(a.id) || 0));
      setAbonentActsRows(rows);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Abonent aktlarini yuklashda xatolik');
    } finally {
      setAbonentActsLoading(false);
    }
  };

  const getActStatusLabel = (status?: string, fallback?: string) => {
    const s = String(status || '').toUpperCase();
    if (!s) return fallback || 'Kutilmoqda';
    return t(`actStatus.${s}`, fallback || s);
  };

  const handleSyncBilling = useCallback(
    async (silent = false) => {
      if (!ariza?._id) return;
      try {
        setIsUpdatingFromBilling(true);
        const res = await api.put(`/arizalar/update-from-billing/${ariza._id}`, undefined, {
          headers: silent ? { 'hide-error': true } : undefined
        });
        if (res.data?.ariza) setSyncedAriza(res.data.ariza);
        if (!silent) {
          if (res.data?.warning) toast.warn(res.data.warning);
          else toast.success('Billing tizimidan barcha aktlar yangilandi!');
          if (onReloadList) onReloadList();
        }
      } catch (error: any) {
        if (!silent) toast.error(error?.response?.data?.message || 'Yangilashda xatolik yuz berdi');
      } finally {
        setIsUpdatingFromBilling(false);
      }
    },
    [ariza?._id, onReloadList]
  );

  useEffect(() => {
    if (!ariza?._id) return;
    const hasAnyAct = Boolean(
      ariza.akt_id || ariza.balance_akt_id || (Array.isArray(ariza.moneyTransferActIds) && ariza.moneyTransferActIds.length > 0)
    );
    if (!hasAnyAct || autoSyncedIdsRef.current.has(ariza._id)) return;

    const isStale = !ariza.billingUpdatedAt || dayjs().diff(dayjs(ariza.billingUpdatedAt), 'hour') >= 24;
    if (isStale) {
      autoSyncedIdsRef.current.add(ariza._id);
      handleSyncBilling(true);
    }
  }, [ariza?._id, ariza?.akt_id, ariza?.balance_akt_id, ariza?.moneyTransferActIds, ariza?.billingUpdatedAt, handleSyncBilling]);

  const handleOpenActDetail = async (title: string, actId?: number | string | null, cachedData?: any) => {
    if (!actId && !cachedData) {
      toast.info('Ushbu bosqich bo‘yicha alohida akt ID mavjud emas');
      return;
    }
    setSelectedActDetail({ title, actId, data: cachedData || null });
    setActDetailOpen(true);

    if (actId && !Number.isNaN(Number(actId))) {
      setActDetailLoading(true);
      try {
        const res = await api.get(`/billing/act-info/${actId}`, { headers: { 'hide-error': true } });
        if (res.data?.act) {
          setSelectedActDetail((prev) => (prev ? { ...prev, data: res.data.act } : prev));
        }
      } catch {
        // Keep cached data if live fetch fails
      } finally {
        setActDetailLoading(false);
      }
    }
  };

  const handleRunCalculator = () => {
    if (!calcStartMonth || !calcEndMonth) {
      toast.warn('Boshlanish va tugash oylarini tanlang');
      return;
    }
    const res = calculateTariffBreakdown(calcStartMonth.toDate(), calcEndMonth.toDate(), calcInhabitants, tariffs);
    setCalcResult(res);
  };

  const docTypeTitle = useMemo(() => {
    switch (docType) {
      case 'vafot':
        return 'Vafot etganlik guvohnomasi';
      case 'odam_soni':
        return 'Aholi soni kamayishi / Qayta hisob';
      case 'dvaynik':
        return 'Ikkilamchi kodni o‘chirish (Dvaynik)';
      case 'pul_kuchirish':
      case 'tulov_kuchirish':
        return 'Mablag‘ ko‘chirish dalolatnomasi';
      case 'yashovchi_kuchirish':
        return 'Yashovchini boshqa manzilga ko‘chirish';
      case 'cancelContract':
        return 'Shartnomani bekor qilish';
      case 'viza':
        return 'Viza (Xorijga chiqish bo‘yicha qayta hisob)';
      case 'gps':
        return 'GPS / Xizmat ko‘rsatilmagan davr';
      default:
        return 'Abonent arizasi';
    }
  }, [docType]);

  const cleanComment = getCleanAsoslantiruvchi(ariza?.comment) || ariza?.comment;

  return {
    ariza,
    setSyncedAriza,
    tariffs,
    pdfFileUrl,
    setPdfFileUrl,
    isLoadingPdf,
    pdfContainerHeight,
    isUpdatingFromBilling,
    handlePdfResizeStart,
    handleFetchPdf,
    actChangerOpen,
    setActChangerOpen,
    actDetailOpen,
    setActDetailOpen,
    actDetailLoading,
    selectedActDetail,
    abonentActsOpen,
    setAbonentActsOpen,
    abonentActsLoading,
    abonentActsLicshet,
    abonentActsTitle,
    abonentActsRows,
    calcOpen,
    setCalcOpen,
    calcStartMonth,
    setCalcStartMonth,
    calcEndMonth,
    setCalcEndMonth,
    calcInhabitants,
    setCalcInhabitants,
    calcResult,
    showTariffGuide,
    setShowTariffGuide,
    imageModalOpen,
    setImageModalOpen,
    pasteImageOpen,
    setPasteImageOpen,
    currentLocation,
    locationLoading,
    locationPickerOpen,
    setLocationPickerOpen,
    handleSaveLocation,
    docType,
    docTypeTitle,
    isRecalcType,
    isGps,
    isDvaynik,
    isMoneyTransfer,
    isResidentTransfer,
    isCancelContract,
    reasonInfo,
    rawPeriods,
    autoAdjustInfo,
    recalcTotalSum,
    aktAmount,
    warningMessageText,
    warningDateText,
    cancellationText,
    cancellationDateText,
    isActEntered,
    isCancelled,
    isConfirmed,
    canEditRecalculation,
    cleanComment,
    handleEditRecalculation,
    handleCopyLicshet,
    handleOpenAbonentActs,
    getActStatusLabel,
    handleSyncBilling,
    handleOpenActDetail,
    handleRunCalculator
  };
}
