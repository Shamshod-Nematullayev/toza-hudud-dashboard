import { create } from 'zustand';

export interface ICourtNoteRow {
  id: number;
  _id: string;
  fullName: string;
  accountNumber: string;
  inspector_name?: string;
  status: string;
  [key: string]: unknown;
}

export interface ICourtNoteFilters {
  mahalla_id?: string | number;
  status?: string;
  accountNumber?: string;
  state?: boolean;
}

export interface IMahalla {
  id: number | string;
  name: string;
}

export interface ICourtNoteDocument {
  _id?: string;
  doc_num?: string | number;
  mahallaId?: string | number;
  file_id?: string;
  inspector?: {
    id?: string | number;
    name?: string;
  };
}

export interface CourtNotesStore {
  selectedRows: ICourtNoteRow[];
  setSelectedRows: (rows: ICourtNoteRow[]) => void;
  filters: ICourtNoteFilters;
  setFilters: (filters: ICourtNoteFilters) => void;
  mahallas: IMahalla[];
  setMahallas: (mahallas: IMahalla[]) => void;
  Document: ICourtNoteDocument;
  setDocument: (Document: ICourtNoteDocument) => void;
  showDialog: boolean;
  setShowDialog: (show: boolean) => void;
  state: boolean;
  refresh: () => void;
}

const useStore = create<CourtNotesStore>((set) => ({
  selectedRows: [],
  setSelectedRows: (rows) => set({ selectedRows: rows }),
  filters: {},
  setFilters: (filters) => set({ filters }),
  mahallas: [],
  setMahallas: (mahallas) => set({ mahallas: mahallas }),
  Document: {},
  setDocument: (Document) => set({ Document }),
  showDialog: false,
  setShowDialog: (show) => set({ showDialog: show }),
  state: true,
  refresh: () => set(({ filters, state }) => ({ filters: { ...filters, state: !state }, state: !state }))
}));

export default useStore;
