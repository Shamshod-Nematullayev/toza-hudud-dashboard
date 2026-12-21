import { create } from 'zustand';

export interface PdfFileState {
  file?: File;
  url?: string;
}

interface DeleteDuplicateStore {
  pdfFile: PdfFileState;
  setPdfFile: (file: PdfFileState) => void;
}

const useStore = create<DeleteDuplicateStore>((set) => ({
  pdfFile: {},
  setPdfFile: (file) => set({ pdfFile: file })
}));

export default useStore;
