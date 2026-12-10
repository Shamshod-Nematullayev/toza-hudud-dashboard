import { promptDialog } from 'ui-component/ConfirmDialog';
import { useCallback, useEffect, useRef, useState } from 'react';
import useStore from './useStore';
import useLoaderStore from 'store/loaderStore';
import { useTariff } from 'hooks/useTariff';
import { useArizaData } from 'hooks/useArizaData';
import {
  useStore as useRecalculatorStore,
  IRecalculationPeriod,
  aktType,
  buildActDescriptionFromPeriods,
  getCleanAsoslantiruvchi
} from '../../CreateAbonentPetition.jsx/useStore';
import api from 'utils/api';
import { toast } from 'react-toastify';
import { IAriza } from 'types/models';
import { AxiosError } from 'axios';
import { PendingActModalInfo } from '../PendingActPermissionDialog';

/** Backend: createResidentAct — ariza ixtiyoriy */
export const CREATE_RESIDENT_ACT_URL = '/billing/create-full-akt';

export interface IRow {
  id: number;
  davr: string;
  saldo_n: number;
  nachis: number;
  saldo_k: number;
  akt: number;
  yashovchilar_soni: number;
  allPaymentsSum: number;
}

export function hasValidAriza(ariza: IAriza | null): ariza is IAriza {
  return Boolean(ariza && typeof (ariza as IAriza)._id === 'string' && Number((ariza as IAriza).abonentId) > 0);
}

/**
 * Ariza bo'yicha yangi yashovchi sonini aniqlaydi.
 * undefined — yashovchi soni o'zgarmaydi (viza, ko'rsatilmagan yoki dvaynikda joriy bilan bir xil).
 * 0 — haqiqiy qiymat: "0 kishi" kiritilgan bo'lsa 0 qoladi.
 */
export function getArizaNextInhabitant(a: Partial<IAriza> | null | undefined, currentCnt?: number): number | undefined {
  if (!a || a.document_type === 'viza') return undefined;
  const n = a.next_prescribed_cnt as number | null | undefined | string;
  if (n === null || n === undefined || (n as any) === '' || Number.isNaN(Number(n))) return undefined;
  const next = Number(n);
  if (a.document_type === 'dvaynik') {
    const current = a.current_prescribed_cnt ?? currentCnt;
    if (current !== undefined && current !== null && Number(current) === next) return undefined;
  }
  return next;
}

export function parseAktSumExpression(raw: string): number {
  try {
    // eslint-disable-next-line no-eval
    return Math.floor(Number(eval(raw)));
  } catch {
    return Math.floor(Number(raw)) || 0;
  }
}

const MAX_ACT_DESCRIPTION_LENGTH = 255;

function getFormDataStringLength(text: string): number {
  return text.replace(/\r?\n/g, '\r\n').length;
}

function getFallbackActDescription(documentType?: string): string {
  switch (documentType) {
    case 'viza':
      return 'Pasport vizalarga asosan';
    case 'death':
      return "O'lim haqidagi guvohnomaga asosan";
    case 'gps':
      return "GPS monitoring ma'lumotlariga asosan";
    case 'cancelContract':
      return 'Shartnoma bekor qilish akti';
    case 'dvaynik':
      return 'Takroriy hisob raqam (fuqaro arizasi)';
    case 'yashovchi_kuchirish':
      return "Yashovchini ko'chirish (fuqaro arizasi)";
    default:
      return 'fuqaro arizasi';
  }
}

function buildManualActDescription(periods: IRecalculationPeriod[], aktType?: string): string {
  const fallback = aktType && aktType !== 'odam_soni' ? getFallbackActDescription(aktType) : "Qo'lda kiritilgan akt";
  const generated = buildActDescriptionFromPeriods(periods);
  if (!generated) return fallback;
  return getFormDataStringLength(generated) <= MAX_ACT_DESCRIPTION_LENGTH ? generated : fallback;
}

function buildArizaActDescription(a: IAriza): string {
  const fallback = getFallbackActDescription(a.document_type);
  const asoslantiruvchi = getCleanAsoslantiruvchi(a.comment).trim();
  const rawText = asoslantiruvchi || buildActDescriptionFromPeriods(a.recalculationPeriods);
  if (!rawText) return fallback;
  const withPrefix = `fuqaro arizasi ${rawText}`;
  if (getFormDataStringLength(withPrefix) <= MAX_ACT_DESCRIPTION_LENGTH) return withPrefix;
  if (getFormDataStringLength(rawText) <= MAX_ACT_DESCRIPTION_LENGTH) return rawText;
  return fallback;
}

// 1. Manual holat uchun FormData yig'ish
const prepareManualFormData = async (currentFile: any, aktSumm: string, aktType: string, photos: string[], autoAdjustEnabled?: boolean): Promise<FormData | null> => {
  const { abonentData: ad, recalculationPeriods, yashovchiSoniInput } = useRecalculatorStore.getState();
  const nextInhabitantRaw = Number(yashovchiSoniInput);
  const next_inhabitant_count = !Number.isNaN(nextInhabitantRaw) ? nextInhabitantRaw : (ad.house?.inhabitantCnt ?? 1);
  const withoutQQS = Math.floor(recalculationPeriods.reduce((s, p) => s + (Number(p.withoutQQSTotal) || 0), 0));

  const formData = new FormData();
  formData.append('file', currentFile.blob, currentFile.file.name);
  formData.append('document_type', aktType);
  formData.append('residentId', String(ad.id));
  formData.append('next_inhabitant_count', String(next_inhabitant_count));
  formData.append('akt_sum', String(parseAktSumExpression(aktSumm)));
  formData.append('amountWithoutQQS', String(withoutQQS));
  if (autoAdjustEnabled !== undefined) {
    formData.append('autoAdjustEnabled', String(autoAdjustEnabled));
  }

  if (aktType === 'cancelContract') {
    const izoh = await promptDialog({
      title: 'Shartnoma bekor qilish akti',
      label: 'Akt uchun izoh',
      placeholder: 'Shartnoma bekor qilish akti',
      multiline: true,
      confirmText: 'Aktni kiritish'
    });
    // Oyna yopilsa akt kiritilmaydi
    if (izoh === null) return null;
    formData.append('description', izoh.trim() || 'Shartnoma bekor qilish akti');
  } else formData.append('description', buildManualActDescription(recalculationPeriods, aktType));

  photos.forEach((photo, index) => {
    formData.append(`photos[${index}]`, photo);
  });

  return formData;
};

import { useAdjustmentCalculation } from './useAdjustmentCalculation';

const prepareFormDataForAriza = (
  currentFile: any,
  a: IAriza,
  aktSumm: string,
  rows: IRow[],
  customShouldTransferMoney?: boolean,
  adjustmentData?: any,
  autoAdjustEnabled?: boolean
) => {
  const formData = new FormData();
  formData.append('file', currentFile.blob, currentFile.file.name);
  formData.append('document_type', a.document_type);
  formData.append('ariza_id', a._id);
  formData.append('licshet', a.licshet);
  formData.append('residentId', a.abonentId.toString());
  const nextInhabitant = getArizaNextInhabitant(a, rows[0]?.yashovchilar_soni) ?? rows[0]?.yashovchilar_soni;
  formData.append('next_inhabitant_count', String(nextInhabitant ?? 0));
  formData.append('akt_sum', String(parseAktSumExpression(aktSumm)));
  formData.append('amountWithoutQQS', (Math.floor(a.aktSummCounts?.withoutQQSTotal) || 0).toString());
  formData.append('description', buildArizaActDescription(a));
  a.tempPhotos?.forEach((photo, index) => {
    formData.append(`photos[${index}]`, photo);
  });
  if (a.document_type === 'dvaynik') {
    const shouldTransfer = customShouldTransferMoney !== undefined ? customShouldTransferMoney : a.shouldBeMoneyTransfer;
    formData.append('shouldTransferMoney', shouldTransfer ? '1' : '0');
  }
  if (autoAdjustEnabled !== undefined) {
    formData.append('autoAdjustEnabled', String(autoAdjustEnabled));
  }
  if (adjustmentData) {
    try {
      const payload =
        autoAdjustEnabled === false
          ? { ...adjustmentData, isAdjusted: false, adjustment: 0, adjustedPeriods: [] }
          : {
              ...adjustmentData,
              isAdjusted: Boolean(adjustmentData.isAdjusted ?? adjustmentData.adjustment !== 0)
            };
      formData.append('autoAdjust', JSON.stringify(payload));
    } catch (e) {
      // ignore
    }
  }
  return formData;
};

/**
 * Bekor qilinadigan ariza uchun akt ma'lumotlari: kiritishdagi hisob-kitob bilan bir xil.
 * Akt TozaMakonda yaratilib darhol bekor qilinadi, izohiga bekor qilish sababi tushadi.
 */
const prepareCancelFormData = (currentFile: any, a: IAriza, aktSumm: string, rows: IRow[], reason: string) => {
  const formData = new FormData();
  formData.append('file', currentFile.blob, currentFile.file.name);
  formData.append('ariza_id', a._id);
  formData.append('canceling_description', reason);
  formData.append('akt_sum', String(parseAktSumExpression(aktSumm)));
  formData.append('amountWithoutQQS', (Math.floor(a.aktSummCounts?.withoutQQSTotal) || 0).toString());
  const nextInhabitant = getArizaNextInhabitant(a, rows[0]?.yashovchilar_soni) ?? rows[0]?.yashovchilar_soni;
  // Ma'lum bo'lmasa server joriy yashovchi sonini TozaMakondan oladi
  if (nextInhabitant !== undefined && nextInhabitant !== null) formData.append('next_inhabitant_count', String(nextInhabitant));
  a.tempPhotos?.forEach((photo, index) => {
    formData.append(`photos[${index}]`, photo);
  });
  return formData;
};

export function useFindedTableLogic() {
  const { currentFile, removePdfFile, setCurrentFile, ariza, setAriza, getArizalarByNumber, enteringMode } = useStore();
  const [arizaNumberInput, setArizaNumberInput] = useState('');
  const [inputDisabled, setInputDisabled] = useState(true);
  const [showSpoiler, setShowSpoiler] = useState(false);
  const [aktSumm, setAktSumm] = useState('0');
  const [manualAccountNumber, setManualAccountNumber] = useState('');
  const [manualAbonentLoading, setManualAbonentLoading] = useState(false);
  const [manualAbonentError, setManualAbonentError] = useState<string | null>(null);
  // Hisob raqam o'zgarsa yoki qayta yuklansa, eski so'rov javobi e'tiborsiz qoldiriladi
  const manualLookupSeq = useRef(0);
  const manualLookupInFlight = useRef(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [moneyTransferDialogOpen, setMoneyTransferDialogOpen] = useState(false);
  const [autoAdjustEnabled, setAutoAdjustEnabled] = useState(true);
  const [pendingActModalInfo, setPendingActModalInfo] = useState<PendingActModalInfo | null>(null);

  const { setIsLoading } = useLoaderStore();
  const { currentTariff, loading: tariffsLoading } = useTariff();

  const [manualEditing, setManualEditing] = useState(false);
  const abonentData = useRecalculatorStore((s) => s.abonentData);
  const yashovchiSoniInput = useRecalculatorStore((s) => s.yashovchiSoniInput);

  const manualResidentIdForDh =
    (manualEditing || enteringMode === 'manual') && !hasValidAriza(ariza as IAriza | null) && abonentData.id > 0 ? abonentData.id : null;

  const {
    rows,
    rowsDublicate,
    allPaymentsSumOnDublicate,
    loading: arizaLoading,
    isDhjReady,
    loadedResidentId
  } = useArizaData(ariza as IAriza | null, manualResidentIdForDh);
  const [rowAfterAkt, setRowAfterAkt] = useState<IRow | null>(null);

  const residentId = (ariza as any)?.abonentId || abonentData?.id;
  const currentDocType = enteringMode === 'manual' ? useRecalculatorStore.getState().aktType : ariza?.document_type;
  const nextInhabitantCount = hasValidAriza(ariza as IAriza | null)
    ? (getArizaNextInhabitant(ariza as IAriza, rows[0]?.yashovchilar_soni) ?? rows[0]?.yashovchilar_soni)
    : undefined;
  const baseActAmount = parseAktSumExpression(aktSumm);

  const adjustmentData = useAdjustmentCalculation({
    arizaId: ariza?._id,
    residentId,
    nextInhabitantCount,
    actAmount: baseActAmount,
    documentType: currentDocType
  });

  useEffect(() => {
    if (tariffsLoading) {
      setIsLoading(true);
      setInputDisabled(true);
    } else {
      setInputDisabled(false);
      setIsLoading(false);
    }
  }, [tariffsLoading, arizaLoading]);

  useEffect(() => {
    if (!currentTariff) {
      return;
    }
    const first = rows[0];
    if (!first) {
      setRowAfterAkt(null);
      return;
    }
    if (showSpoiler) {
      let yashovchilar_soni: number;
      if (hasValidAriza(ariza as IAriza | null)) {
        yashovchilar_soni = getArizaNextInhabitant(ariza as IAriza, first.yashovchilar_soni) ?? first.yashovchilar_soni;
      } else {
        const isViza = useRecalculatorStore.getState().aktType === 'viza';
        const fromInput = Number(yashovchiSoniInput);
        yashovchilar_soni =
          !isViza && yashovchiSoniInput !== '' && !Number.isNaN(fromInput) && fromInput >= 0 ? fromInput : first.yashovchilar_soni;
      }
      const effectiveTariff =
        first.yashovchilar_soni > 0 && first.nachis > 0
          ? Math.round(first.nachis / first.yashovchilar_soni)
          : adjustmentData?.tariffRate || currentTariff?.hisoblandi || 0;
      const nachis = effectiveTariff * yashovchilar_soni;
      const aktDelta = parseAktSumExpression(aktSumm);
      setRowAfterAkt({
        id: 1,
        davr: first.davr,
        saldo_n: first.saldo_n,
        nachis,
        saldo_k: first.saldo_n + nachis + first.akt - first.allPaymentsSum - aktDelta,
        akt: first.akt - aktDelta,
        yashovchilar_soni,
        allPaymentsSum: first.allPaymentsSum
      });
    } else {
      setRowAfterAkt(first);
    }
  }, [showSpoiler, rows, ariza, aktSumm, currentTariff, adjustmentData?.tariffRate, yashovchiSoniInput]);

  useEffect(() => {
    if (ariza?.document_type === 'dvaynik') {
      setAktSumm(allPaymentsSumOnDublicate.toString() || '0');
    } else if (ariza?.document_type !== 'cancelContract') {
      // cancelContract summasi pastdagi effektda DHJ dan hisoblanadi
      setAktSumm(ariza?.aktSummCounts?.total?.toString() || '0');
    }
    setArizaNumberInput(ariza?.document_number?.toString() || '');
  }, [ariza, allPaymentsSumOnDublicate]);

  // Shartnoma bekor qilish akti: yashovchi soni 0, saldo oxiri ham 0 bo'lishi kerak.
  // Akt summasi joriy DHJ dan shunday hisoblanadiki, akt kiritilgandan keyin saldo oxiri 0 chiqadi
  // (joriy oy hisoblanmasi 0 kishiga — ya'ni 0 deb olinadi). Natija darhol DHJ da ko'rinadi.
  useEffect(() => {
    if (ariza?.document_type !== 'cancelContract') return;
    const first = rows[0];
    if (!first) {
      setAktSumm(ariza?.aktSummCounts?.total?.toString() || '0');
      return;
    }
    const zeroingSum = Math.round(
      (Number(first.saldo_n) || 0) + (Number(first.akt) || 0) - (Number(first.allPaymentsSum) || 0)
    );
    setAktSumm(String(zeroingSum));
    setShowSpoiler(true);
  }, [ariza, rows]);

  const handleClickRefreshButton = async () => {
    setIsLoading(true);
    try {
      await getArizalarByNumber(Number(arizaNumberInput));
    } catch (err) {
      toast.error('Xatolik kuzatildi');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const loadAbonentByAccountForManual = useCallback(async () => {
    const acc = manualAccountNumber.trim();
    if (!acc) {
      toast.error('Hisob raqamini kiriting');
      return;
    }
    const seq = ++manualLookupSeq.current;
    const isStale = () => seq !== manualLookupSeq.current;
    manualLookupInFlight.current = true;
    setManualAbonentLoading(true);
    setManualAbonentError(null);
    try {
      const ok = await useRecalculatorStore.getState().updateAbonentDataByAccNum(acc, 'main');
      if (isStale()) return;
      const { abonentData: ad, abonentLookup, setRowsDhjTable, setYashovchiSoniInput } = useRecalculatorStore.getState();
      if (!ok || !ad?.id) {
        setManualAbonentError(abonentLookup.main.error || 'Abonent topilmadi');
        return;
      }
      const { data } = await api.get<{ ok: boolean; message?: string; rows: any[] }>('/billing/get-abonent-dxj-by-id', {
        params: { residentId: ad.id }
      });
      if (isStale()) return;
      if (!data.ok) {
        setManualAbonentError(data.message || 'DHJ yuklanmadi');
        return;
      }
      const mapped = data.rows.map((row: any, i: number) => ({
        id: i + 1,
        davr: row.period,
        saldo_n: row.nSaldo,
        nachis: row.accrual,
        saldo_k: row.kSaldo,
        akt: row.actAmount,
        yashovchilar_soni: row.inhabitantCount,
        allPaymentsSum: row.allPaymentsSum
      }));
      setYashovchiSoniInput(String(mapped[0]?.yashovchilar_soni ?? ad.house?.inhabitantCnt ?? 0));
      setRowsDhjTable(mapped, ad.id, true);
      toast.success('Abonent yuklandi');
    } catch (error: any) {
      if (isStale()) return;
      console.error(error);
      setManualAbonentError(error?.response?.data?.message || error?.message || 'DHJ maʼlumotini olishda xatolik');
    } finally {
      if (!isStale()) {
        manualLookupInFlight.current = false;
        setManualAbonentLoading(false);
      }
    }
  }, [manualAccountNumber]);

  useEffect(() => {
    // Raqam o'zgardi: davom etayotgan yuklash bekor qilinadi va eski xato yashiriladi
    manualLookupSeq.current++;
    if (manualLookupInFlight.current) {
      manualLookupInFlight.current = false;
      useRecalculatorStore.getState().cancelAbonentLookup('main');
    }
    setManualAbonentLoading(false);
    setManualAbonentError(null);
  }, [manualAccountNumber]);

  const executeSubmit = async (
    overrideShouldTransferMoney?: boolean,
    options?: { isMacro?: boolean }
  ): Promise<{ ok: boolean; isPending?: boolean; message?: string }> => {
    if (!currentFile?.blob) {
      const message = 'Fayl tanlanmadi';
      toast.error(message);
      return { ok: false, message };
    }

    const validAriza = hasValidAriza(ariza as IAriza | null);
    if (enteringMode !== 'manual' && !validAriza) {
      const message = 'Ariza tanlanmadi';
      toast.error(message);
      return { ok: false, message };
    }

    try {
      let formData: FormData;
      let url: string;
      const effectiveAutoAdjust = options?.isMacro ? true : autoAdjustEnabled;

      if ((manualEditing || enteringMode === 'manual') && !validAriza) {
        const { abonentData: ad, aktType } = useRecalculatorStore.getState();

        if (!ad?.id) throw new Error("Avval hisob raqam bo'yicha abonentni yuklang");
        if (!aktType) throw new Error('Akt (hujjat) turini tanlang');
        if (aktType === 'dvaynik') throw new Error('Ikkilamchi kod akti uchun ariza talab qilinadi');

        const manualFormData = await prepareManualFormData(currentFile, aktSumm, aktType, photos, effectiveAutoAdjust);
        if (!manualFormData) return { ok: false, message: 'Bekor qilindi' };
        formData = manualFormData;
        const urlMap: Record<string, string> = {
          dvaynik: '/billing/create-dvaynik-akt',
          cancelContract: '/billing/create-cancelcontract-act'
        };
        url = urlMap[aktType] || CREATE_RESIDENT_ACT_URL;
      } else {
        if (!ariza) throw new Error('Ariza maʼlumotlari mavjud emas');

        if (ariza.document_type === 'pul_kuchirish') {
          formData = new FormData();
          formData.append('file', currentFile.blob, currentFile.file.name);
          url = `/arizalar/money-transfer-act/${ariza._id}`;
        } else if (ariza.document_type === 'yashovchi_kuchirish') {
          // Ikkala abonent aktlari ariza ma'lumotidan serverda tuziladi
          formData = new FormData();
          formData.append('file', currentFile.blob, currentFile.file.name);
          formData.append('ariza_id', ariza._id);
          url = '/billing/create-kuchirish-akt-by-ariza';
        } else {
          formData = prepareFormDataForAriza(
            currentFile,
            ariza as IAriza,
            aktSumm,
            rows,
            overrideShouldTransferMoney,
            adjustmentData,
            effectiveAutoAdjust
          );

          const urlMap: Record<string, string> = {
            dvaynik: '/billing/create-dvaynik-akt-by-ariza',
            cancelContract: '/billing/create-cancelcontract-act'
          };
          url = urlMap[ariza.document_type] || CREATE_RESIDENT_ACT_URL;
        }
      }

      // Izoh oynasi ochiq turganda yuklanish pardasi chiqmasligi uchun faqat so'rov oldidan yoqiladi
      setIsLoading(true);
      const { data } = await api.post(url, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (!data.ok) throw new Error(data.message);

      if (data.isPendingAct || data.status === 'keyinroq_kiritiladigan') {
        const docType = data.document_type || (ariza as IAriza)?.document_type || (enteringMode === 'manual' ? useRecalculatorStore.getState().aktType : undefined);
        const isMuz = Boolean(data.isMuzlatish || (ariza as IAriza)?.muzlatiladi);
        const isAdjustEligible = ['odam_soni', 'death', 'yashovchi_kuchirish'].includes(docType as string) || (docType === 'gps' && isMuz);

        if (isAdjustEligible && data.pendingActId) {
          if (options?.isMacro) {
            try {
              await api.put(`/pending-acts/${data.pendingActId}`, { autoAdjustEnabled: true });
            } catch (pendingErr) {
              console.error('Pending akt auto-adjust yoqishda xatolik:', pendingErr);
            }
            handleDeleteButtonClick();
            const msg = data.message || 'Akt kutilayotgan ro‘yxatga qo‘shildi (auto-adjust yoqildi)';
            toast.info(msg);
            return { ok: true, isPending: true, message: msg };
          }

          const abonentNumber = enteringMode === 'manual'
            ? useRecalculatorStore.getState().abonentData?.accountNumber
            : ((ariza as any)?.hisob_raqam || (ariza as any)?.accountNumber || (ariza as any)?.abonent?.accountNumber);

          setPendingActModalInfo({
            pendingActId: data.pendingActId,
            accountNumber: abonentNumber,
            documentType: docType,
            actAmount: Number(aktSumm || 0),
            isMuzlatish: isMuz
          });
          return { ok: true, isPending: true, message: data.message || 'Akt kutilayotgan ro‘yxatga qo‘shildi' };
        }

        handleDeleteButtonClick();
        const msg = data.message || 'Akt kutilayotgan ro‘yxatga qo‘shildi';
        toast.info(msg);
        return { ok: true, isPending: true, message: msg };
      }

      handleDeleteButtonClick();
      const msg = data.message || 'Muvaffaqiyatli bajarildi';
      toast.success(msg);
      return { ok: true, message: msg };
    } catch (err) {
      let message = err instanceof Error ? err.message : "Noma'lum xatolik";
      const axiosMsg = err instanceof AxiosError ? err.response?.data?.message || err.message : '';
      if (err instanceof AxiosError) message = '';
      if (message) toast.error(message);
      console.error(err);
      return { ok: false, message: axiosMsg || (err instanceof Error ? err.message : "Noma'lum xatolik") };
    } finally {
      setIsLoading(false);
    }
  };

  const handlePrimaryButtonClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();

    if (!currentFile?.blob) return toast.error('Fayl tanlanmadi');

    const validAriza = hasValidAriza(ariza as IAriza | null);
    if (enteringMode !== 'manual' && !validAriza) return toast.error('Ariza tanlanmadi');

    const targetResidentId = enteringMode === 'manual' ? abonentData?.id : (ariza as any)?.abonentId;
    if (!targetResidentId) {
      return toast.error("Abonent ma'lumotlari aniqlanmadi");
    }
    if (arizaLoading || !isDhjReady || loadedResidentId !== targetResidentId) {
      return toast.error("Abonentning DHJ jadvali to'liq yuklanmaguncha akt kiritib bo'lmaydi! Iltimos, yuklanishini kuting.");
    }
    if (tariffsLoading) {
      return toast.error("Tariflar yuklanmoqda, iltimos kuting...");
    }

    if (enteringMode !== 'manual' && validAriza && ariza?.document_type === 'dvaynik') {
      const transferAmount = Number(allPaymentsSumOnDublicate || 0);
      if (transferAmount > 0) {
        setMoneyTransferDialogOpen(true);
        return;
      }
      await executeSubmit(false);
      return;
    }

    await executeSubmit();
  };

  const handleMoneyTransferConfirm = async (shouldTransfer: boolean) => {
    setMoneyTransferDialogOpen(false);
    await executeSubmit(shouldTransfer);
  };

  const handleCancelArizaClick = async () => {
    if (!currentFile?.blob) return toast.error('Fayl tanlanmadi');
    if (!hasValidAriza(ariza as IAriza | null)) return toast.error('Bekor qilinadigan ariza topilmadi');
    const a = ariza as IAriza;
    if (a.akt_id) return toast.error(`Bu arizaga akt kiritilgan (akt id: ${a.akt_id}). Aktni Aktlar bo'limidan bekor qiling`);

    const alreadyCanceled = a.status === 'bekor qilindi';
    const reason = await promptDialog({
      title: 'Arizani bekor qilish',
      message: alreadyCanceled
        ? `№ ${a.document_number} ariza Greenzone'da bekor qilingan. Skaner fayli bilan TozaMakonda akt yaratiladi va bekor qilinadi.`
        : `№ ${a.document_number} ariza bekor qilinadi. Skaner fayli bilan TozaMakonda akt yaratiladi va bekor qilinadi.`,
      label: 'Bekor qilish sababi (akt izohiga yoziladi)',
      defaultValue: alreadyCanceled ? a.canceling_description || '' : '',
      required: true,
      multiline: true,
      confirmText: 'Bekor qilish',
      cancelText: 'Yopish',
      color: 'error'
    });
    if (!reason?.trim()) return;

    try {
      setIsLoading(true);
      const formData = prepareCancelFormData(currentFile, a, aktSumm, rows, reason.trim());
      const { data } = await api.post('/arizalar/cancel-with-act', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (!data.ok) throw new Error(data.message);
      if (data.isPendingAct) {
        toast.info(data.message || 'Bekor qilish akti navbatga qo‘yildi');
      } else {
        toast.success(data.message || 'Ariza bekor qilindi!');
      }
      handleDeleteButtonClick();
    } catch (err) {
      let message = err instanceof Error ? err.message : "Noma'lum xatolik";
      if (err instanceof AxiosError) message = '';
      if (message) toast.error(message);
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteButtonClick = async () => {
    if (!currentFile?.url) {
      toast.error('Fayl tanlanmadi');
      return;
    }
    removePdfFile(currentFile.file.name);
    setCurrentFile('');
    setAriza(null);
    setArizaNumberInput('0');
    setAktSumm('');
    setManualAccountNumber('');
    useStore.getState().setEnteringMode('ariza');
    useRecalculatorStore.getState().setRecalculationPeriods([]);
  };

  const [tabIndex, setTabIndex] = useState(0);

  const handleTabChange = (_: any, newValue: number) => setTabIndex(newValue);

  const { recalculationPeriods } = useRecalculatorStore();

  useEffect(() => {
    if (enteringMode === 'manual') {
      setTabIndex(0);
      let summ = 0;
      recalculationPeriods.forEach((item) => {
        summ += item.total;
      });
      setAktSumm(summ.toString());
    }
  }, [enteringMode, recalculationPeriods]);

  return {
    handlePrimaryButtonClick,
    executeSubmit,
    handleDeleteButtonClick,
    handleCancelArizaClick,
    handleClickRefreshButton,
    tabIndex,
    handleTabChange,
    inputDisabled,
    arizaNumberInput,
    setArizaNumberInput,
    showSpoiler,
    setShowSpoiler,
    rowAfterAkt,
    aktSumm,
    setAktSumm,
    manualEditing,
    setManualEditing,
    rows,
    rowsDublicate,
    manualAccountNumber,
    setManualAccountNumber,
    loadAbonentByAccountForManual,
    manualAbonentLoading,
    manualAbonentError,
    photos,
    setPhotos,
    allPaymentsSumOnDublicate,
    moneyTransferDialogOpen,
    setMoneyTransferDialogOpen,
    handleMoneyTransferConfirm,
    autoAdjustEnabled,
    setAutoAdjustEnabled,
    pendingActModalInfo,
    setPendingActModalInfo,
    isDhjReady,
    loadedResidentId,
    arizaLoading,
    tariffsLoading
  };
}
