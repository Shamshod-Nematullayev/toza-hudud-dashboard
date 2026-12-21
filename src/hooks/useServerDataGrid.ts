// useServerDataGrid.ts
import { useState, useEffect, useMemo, useRef } from 'react';
import { GridPaginationModel, GridSortModel, DataGridProps, GridSortDirection } from '@mui/x-data-grid';

// ... FetchParams va FetchResult tiplari (avvalgi kodingizdagi kabi) ...
export interface FetchParams {
  page: number;
  limit: number;
  sortField?: string;
  sortDirection?: GridSortDirection;
  filters?: Record<string, any>;
  signal?: AbortSignal;
}

export interface FetchResult<T> {
  data: T[];
  meta: { total: number; page: number; limit: number };
}

export type FetchData = (params: FetchParams) => Promise<FetchResult<any>>;

/**
 * useServerDataGrid hook -i bilan server tomonidan ma'lumotlarini
 * yetkazib beruvchi DataGrid komponentiga prop'lari
 * va server tomonidan ma'lumotlarni uchun
 *
 * @param {FetchData} fetchData - server tomonidan ma'lumotlarni
 * @param {GridSortModel} [initialSort] - dastlabki tartibni
 * @param {number} [initialPageSize] - dastlabki sahifani
 * @param {Record<string, any>} [filters] - dastlabki filterlar
 * @returns {Partial<DataGridProps>} - DataGrid prop'lari va server tomonidan
 * ma'lumotlarni uchun
 */
export function useServerDataGrid<T>(
  fetchData: (params: FetchParams) => Promise<FetchResult<T>>,
  initialSort: GridSortModel = [],
  initialPageSize: number = 15,
  filters: Record<string, any> = {}
) {
  const [rows, setRows] = useState<T[]>([]);
  const [rowCount, setRowCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [paginationModel, setPaginationModel] = useState<GridPaginationModel>({ page: 0, pageSize: initialPageSize });
  const [sortModel, setSortModel] = useState<GridSortModel>(initialSort);

  // Hook ichidagi DataGrid prop'lari, bu yerda butun abstraksiya joylashgan!
  const dataGridProps: Partial<DataGridProps> = useMemo(
    () => ({
      rows,
      rowCount,
      loading,
      paginationMode: 'server',
      sortingMode: 'server',
      paginationModel,
      onPaginationModelChange: setPaginationModel,
      sortModel,
      onSortModelChange: (model) => {
        // Yangi saralash qo'llanilganda sahifani 0 ga qaytarish
        setPaginationModel((prev) => (prev.page === 0 ? prev : { ...prev, page: 0 }));
        setSortModel(model);
      }
    }),
    [rows, rowCount, loading, paginationModel, sortModel]
  );

  // ... (useEffect logikasi yuqoridagi koddan olinadi) ...
  const stableSortKey = useMemo(() => JSON.stringify(sortModel), [sortModel]);
  const stableFiltersKey = useMemo(() => JSON.stringify(filters), [filters]);
  const prevFiltersKeyRef = useRef(stableFiltersKey);
  const fetchDataRef = useRef(fetchData);
  fetchDataRef.current = fetchData;

  useEffect(() => {
    // Filtr o'zgarganda sahifani 0 ga qaytarish va eski sahifa bilan ortiqcha so'rov yubormaslik (atomik page-reset)
    if (prevFiltersKeyRef.current !== stableFiltersKey) {
      prevFiltersKeyRef.current = stableFiltersKey;
      if (paginationModel.page !== 0) {
        setPaginationModel((prev) => (prev.page === 0 ? prev : { ...prev, page: 0 }));
        return;
      }
    }

    const controller = new AbortController();

    const load = async () => {
      setLoading(true);
      try {
        const currentSort = sortModel[0];
        const res = await fetchDataRef.current({
          page: paginationModel.page + 1,
          limit: paginationModel.pageSize,
          sortField: currentSort?.field,
          sortDirection: currentSort?.sort as 'asc' | 'desc' | undefined,
          filters,
          signal: controller.signal
        });

        if (controller.signal.aborted) return;

        setRows(
          res.data.map(
            (r, idx) =>
              ({
                ...r,
                id: (r as any)._id ?? (r as any).id ?? `${paginationModel.page * paginationModel.pageSize + idx + 1}`
              }) as T
          )
        );
        setRowCount(res.meta.total);
      } catch (err: any) {
        if (controller.signal.aborted || err?.name === 'AbortError' || err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') {
          return;
        }
        console.error('DataGrid fetch error:', err);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };
    load();

    return () => {
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paginationModel.page, paginationModel.pageSize, stableSortKey, stableFiltersKey]);

  return {
    rows,
    dataGridProps, // Buni DataGridga tarqatasiz
    setSortModel,
    setPaginationModel
    // ... boshqa kerakli funksiyalar
  };
}
