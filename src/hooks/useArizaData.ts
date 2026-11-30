import { useEffect, useState, useCallback } from 'react';
import { getAbonentDataByAccountnumber } from 'services/getAbonentDataByAccountnumber';
import { getAbonentDxjByResidentId } from 'services/getAbonentDHJ';
import { IAriza } from 'types/models';

interface IRow {
  id: number;
  davr: string;
  saldo_n: number;
  nachis: number;
  saldo_k: number;
  akt: number;
  yashovchilar_soni: number;
  allPaymentsSum: number;
}

interface UseArizaDataReturn {
  rows: IRow[];
  rowsDublicate: IRow[];
  allPaymentsSumOnDublicate: number;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  isDhjReady: boolean;
  loadedResidentId: number | null;
}

export function useArizaData(ariza: IAriza | null, manualResidentId?: number | null): UseArizaDataReturn {
  const [rows, setRows] = useState<IRow[]>([]);
  const [rowsDublicate, setRowsDuplicate] = useState<IRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [allPaymentsSumOnDublicate, setAllPaymentsSumOnDuplicate] = useState<number>(0);
  const [loadedResidentId, setLoadedResidentId] = useState<number | null>(null);

  const transformRows = (data: any[]): IRow[] =>
    data.map((row, i) => ({
      id: i + 1,
      davr: row.period,
      saldo_n: row.nSaldo,
      nachis: row.accrual,
      saldo_k: row.kSaldo,
      akt: row.actAmount,
      yashovchilar_soni: row.inhabitantCount,
      allPaymentsSum: row.allPaymentsSum
    }));

  const effectiveResidentId =
    ariza?.abonentId && ariza.abonentId > 0
      ? ariza.abonentId
      : manualResidentId && manualResidentId > 0
        ? manualResidentId
        : null;

  useEffect(() => {
    // Abonent o'zgarganda eskirgan DHJ qatorlari darhol tozalanadi
    setRows([]);
    setRowsDuplicate([]);
    setLoadedResidentId(null);
    setAllPaymentsSumOnDuplicate(0);
    setError(null);
  }, [effectiveResidentId]);

  const fetchData = useCallback(async () => {
    if (!effectiveResidentId) {
      setRows([]);
      setRowsDuplicate([]);
      setLoadedResidentId(null);
      setAllPaymentsSumOnDuplicate(0);
      return;
    }

    const currentTargetId = effectiveResidentId;

    try {
      setLoading(true);
      setError(null);

      const resRows = await getAbonentDxjByResidentId(currentTargetId);

      // Agar so'rov vaqtida boshqa abonent tanlangan bo'lsa, eskirgan ma'lumot saqlanmaydi
      if (currentTargetId !== effectiveResidentId) return;

      const mappedRows = transformRows(resRows);
      setRows(mappedRows);
      setLoadedResidentId(currentTargetId);

      if ((ariza?.document_type === 'dvaynik' || ariza?.document_type === 'yashovchi_kuchirish') && ariza.ikkilamchi_licshet) {
        const abonentData = await getAbonentDataByAccountnumber(ariza.ikkilamchi_licshet);
        if (currentTargetId !== effectiveResidentId) return;
        const responseDublicateRows = await getAbonentDxjByResidentId(abonentData.id);
        if (currentTargetId !== effectiveResidentId) return;
        const mappedRowsDublicate = transformRows(responseDublicateRows);
        const sumOnDublicate = mappedRowsDublicate.reduce((sum, row) => sum + row.allPaymentsSum, 0);
        setAllPaymentsSumOnDuplicate(sumOnDublicate);
        setRowsDuplicate(mappedRowsDublicate);
      } else {
        setRowsDuplicate([]);
        setAllPaymentsSumOnDuplicate(0);
      }
    } catch (err) {
      if (currentTargetId !== effectiveResidentId) return;
      const message = err instanceof Error ? err.message : 'Failed to fetch ariza data';
      setError(message);
      setRows([]);
      setLoadedResidentId(null);
    } finally {
      if (currentTargetId === effectiveResidentId) {
        setLoading(false);
      }
    }
  }, [ariza?._id, ariza?.document_type, ariza?.ikkilamchi_licshet, effectiveResidentId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const isDhjReady =
    Boolean(effectiveResidentId) &&
    loadedResidentId === effectiveResidentId &&
    !loading &&
    !error;

  return {
    rows,
    rowsDublicate,
    allPaymentsSumOnDublicate,
    loading,
    error,
    refetch: fetchData,
    isDhjReady,
    loadedResidentId
  };
}
