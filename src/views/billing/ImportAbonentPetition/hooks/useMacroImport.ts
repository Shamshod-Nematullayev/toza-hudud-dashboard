import { useCallback, useEffect, useRef } from 'react';
import useStore from './useStore';
import { useUiStore } from './useUiStore';
import { useMacroStore } from './useMacroStore';
import { IAriza } from 'types/models';
import { toast } from 'react-toastify';

export interface MacroLiveSnapshot {
  ariza: IAriza | null;
  isDhjReady: boolean;
  loadedResidentId: number | null;
  arizaLoading: boolean;
  tariffsLoading: boolean;
  adjustmentData: any;
  executeSubmit: (
    overrideShouldTransferMoney?: boolean,
    options?: { isMacro?: boolean }
  ) => Promise<{ ok: boolean; isPending?: boolean; message?: string }>;
  setAutoAdjustEnabled: (val: boolean) => void;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const ADJUSTMENT_SKIP_TYPES = new Set(['viza', 'cancelContract', 'pul_kuchirish', 'yashovchi_kuchirish']);

export function useMacroImport(snapshot: MacroLiveSnapshot) {
  const liveRef = useRef<MacroLiveSnapshot>(snapshot);
  liveRef.current = snapshot;

  const waitUntil = useCallback(async (predicate: (s: MacroLiveSnapshot) => boolean, timeoutMs: number, intervalMs = 120) => {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      if (useMacroStore.getState().stopRequested) return false;
      if (predicate(liveRef.current)) return true;
      await sleep(intervalMs);
    }
    return predicate(liveRef.current);
  }, []);

  const runMacro = useCallback(async () => {
    const macroStore = useMacroStore.getState();
    if (macroStore.status === 'running' || macroStore.status === 'stopping') return;

    const files = useStore.getState().pdfFiles;
    if (files.length === 0) {
      toast.info('Yuklangan PDF fayllar topilmadi');
      return;
    }

    const queue = files.map((f) => f.file.name);
    macroStore.startMacro(queue.length);
    liveRef.current.setAutoAdjustEnabled(true);

    try {
      for (const fileName of queue) {
        if (useMacroStore.getState().stopRequested) break;

        // 1. PDF ni tanlash va QR kodni o'qish
        useMacroStore.getState().setCurrentProgress(fileName, 'qr');
        useUiStore.getState().setPdfFileLoading(true);
        const processRes = await useStore.getState().processFile(fileName);
        useUiStore.getState().setPdfFileLoading(false);

        if (useMacroStore.getState().stopRequested) break;

        if (!processRes.ok || !processRes.ariza) {
          useMacroStore.getState().addResult({
            fileName,
            outcome: 'skipped',
            message: processRes.reason || 'QR kod aniqlanmadi'
          });
          continue;
        }

        const ariza = processRes.ariza;

        if (ariza.status !== 'yangi' && ariza.status !== 'qabul qilindi') {
          useMacroStore.getState().addResult({
            fileName,
            outcome: 'skipped',
            message: `Ariza holati kiritish uchun mos emas: ${ariza.status}`,
            documentNumber: ariza.document_number,
            licshet: ariza.licshet
          });
          continue;
        }

        if (!ariza.abonentId || Number(ariza.abonentId) <= 0) {
          useMacroStore.getState().addResult({
            fileName,
            outcome: 'skipped',
            message: 'Abonent ID aniqlanmadi',
            documentNumber: ariza.document_number,
            licshet: ariza.licshet
          });
          continue;
        }

        // 2. DHJ va tariflar yuklanishini kutish
        useMacroStore.getState().setCurrentProgress(fileName, 'dhj');
        const dhjReady = await waitUntil(
          (s) =>
            s.ariza?._id === ariza._id &&
            s.isDhjReady &&
            s.loadedResidentId === ariza.abonentId &&
            !s.arizaLoading &&
            !s.tariffsLoading,
          25000
        );

        if (useMacroStore.getState().stopRequested) break;

        if (!dhjReady) {
          useMacroStore.getState().addResult({
            fileName,
            outcome: 'error',
            message: 'DHJ jadvali yuklanmadi (vaqt tugadi)',
            documentNumber: ariza.document_number,
            licshet: ariza.licshet
          });
          continue;
        }

        // 3. Auto-adjust hisob-kitobi va default yoqilishini kutish
        useMacroStore.getState().setCurrentProgress(fileName, 'adjustment');
        liveRef.current.setAutoAdjustEnabled(true);

        if (!ADJUSTMENT_SKIP_TYPES.has(ariza.document_type)) {
          await waitUntil(
            (s) => s.adjustmentData?.arizaId === ariza._id && s.adjustmentData?.residentId === ariza.abonentId,
            5000
          );
        }
        // AdjustmentAlert / cancelContract effektlari aktSumm va autoAdjustEnabled ni yangilashi uchun qisqa kutish
        await sleep(120);

        if (useMacroStore.getState().stopRequested) break;

        // 4. Aktni kiritish
        useMacroStore.getState().setCurrentProgress(fileName, 'submitting');
        liveRef.current.setAutoAdjustEnabled(true);

        const overrideTransfer = ariza.document_type === 'dvaynik' ? Boolean(ariza.shouldBeMoneyTransfer) : undefined;
        const submitRes = await liveRef.current.executeSubmit(overrideTransfer, { isMacro: true });

        if (submitRes.ok) {
          useMacroStore.getState().addResult({
            fileName,
            outcome: submitRes.isPending ? 'pending' : 'success',
            message: submitRes.message || 'Muvaffaqiyatli kiritildi',
            documentNumber: ariza.document_number,
            licshet: ariza.licshet
          });
        } else {
          useMacroStore.getState().addResult({
            fileName,
            outcome: 'error',
            message: submitRes.message || 'Aktni kiritishda xatolik',
            documentNumber: ariza.document_number,
            licshet: ariza.licshet
          });
        }
      }
    } finally {
      useUiStore.getState().setPdfFileLoading(false);
      useMacroStore.getState().completeMacro();
      useStore.getState().setCurrentFile('');
      useStore.getState().setAriza(null);

      const { results } = useMacroStore.getState();
      const successCount = results.filter((r) => r.outcome === 'success' || r.outcome === 'pending').length;
      const skippedCount = results.filter((r) => r.outcome === 'skipped').length;
      const errorCount = results.filter((r) => r.outcome === 'error').length;
      toast.info(`Avto kiritish yakunlandi: ${successCount} ta kiritildi, ${skippedCount} ta o'tkazildi, ${errorCount} ta xato`);
    }
  }, [waitUntil]);

  useEffect(() => {
    useMacroStore.getState().setRunner(runMacro);
    return () => {
      useMacroStore.getState().setRunner(null);
    };
  }, [runMacro]);
}
