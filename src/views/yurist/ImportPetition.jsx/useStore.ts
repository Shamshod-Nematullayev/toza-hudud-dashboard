import { create } from 'zustand';

export interface PdfFileItem {
  file: File;
  url: string;
  blob: Blob;
}

interface ImportPetitionStore {
  pdfFiles: PdfFileItem[];
  setPdfFiles: (files: PdfFileItem[]) => void;
  removePdfFile: (file_name: string) => void;
  currentFile: PdfFileItem;
  setCurrentFile: (file_name: string | Record<string, never>) => void;
}

const useStore = create<ImportPetitionStore>((set) => ({
  pdfFiles: [],
  setPdfFiles: (files) => set({ pdfFiles: files }),
  removePdfFile: (file_name) => set((state) => ({ pdfFiles: state.pdfFiles.filter(({ file }) => file.name != file_name) })),
  currentFile: {} as PdfFileItem,
  setCurrentFile: (file_name) =>
    set((state) => {
      return { currentFile: state.pdfFiles.find(({ file }) => file.name == file_name) ?? ({} as PdfFileItem) };
    })
}));

export default useStore;
