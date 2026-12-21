import { create } from 'zustand';

export interface CourtProcessRow {
  id: number;
  _id: string;
  licshet: string;
  warningDate: Date | null;
  status: string;
  claimAmount: number;
  bildirish_xati?: string;
}

export interface CourtProcessPrintRow {
  _id: string;
  fio: string;
  pinfl: string;
  mfy_name: string;
  licshet: string;
  claimAmount: number;
  ariza_order_num: number | string;
  ariza_date?: string | Date;
  warningDate?: string | Date;
  warningDateString: string;
}

export interface CourtProcessFilter {
  status?: string | null;
  account_number?: string;
  warning_date_from?: Date | null;
  warning_date_to?: Date | null;
  claim_amount_from?: string | number | null;
  claim_amount_to?: string | number | null;
  case_number?: string;
  pinfl?: string;
}

export interface MalumotnomaData {
  case_number?: string;
  hearing_date?: string;
  claimAmount?: number;
  accountNumber?: string;
  [key: string]: unknown;
}

interface CourtProcessesStore {
  selectedRows: CourtProcessRow[];
  setSelectedRows: (rows: CourtProcessRow[]) => void;
  rowsForPrint: CourtProcessPrintRow[];
  setRowsForPrint: (rows: CourtProcessPrintRow[]) => void;
  filter: CourtProcessFilter;
  setFilter: (filter: CourtProcessFilter) => void;
  malumotnomaData: MalumotnomaData;
  setMalumotnomaData: (data: MalumotnomaData) => void;
}

const useStore = create<CourtProcessesStore>((set) => ({
  selectedRows: [],
  setSelectedRows: (rows) => set({ selectedRows: rows }),
  rowsForPrint: [],
  setRowsForPrint: (rows) => set({ rowsForPrint: rows }),
  filter: {},
  setFilter: (filter) => set({ filter }),
  malumotnomaData: {},
  setMalumotnomaData: (data) => set({ malumotnomaData: data })
}));

export default useStore;
