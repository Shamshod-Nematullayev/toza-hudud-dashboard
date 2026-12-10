import { toast } from 'react-toastify';
import { getArizaById, getArizasByNumber } from 'services/getArizaById';
import { IAriza } from 'types/models';
import { extractQRCodeFromPDF } from 'views/tools/extractQRCodeFromPDF';
import { create } from 'zustand';
import { defaultAbonentData, useStore as useRecalculatorStore } from '../../CreateAbonentPetition.jsx/useStore';

function sortFilesByNumber(files: any[]) {
  return files.sort((a, b) => {
    const extractNumber = (name: string) => {
      const match = name.match(/^\d+/); // Fayl nomining boshidagi raqamlarni olish
      return match ? parseInt(match[0], 10) : null;
    };

    const numA = extractNumber(a.file.name || a);
    const numB = extractNumber(b.file.name || b);

    // Agar ikkalasida ham raqam bo'lsa, ularni raqam bo'yicha solishtiramiz
    if (numA !== null && numB !== null) {
      return numA - numB;
    }

    // Agar faqat birida raqam bo'lsa, raqamli fayl birinchi keladi
    if (numA !== null) return -1;
    if (numB !== null) return 1;

    console.log(a);
    // Ikkalasida ham raqam bo'lmasa, alfavit bo'yicha solishtiramiz
    return (a.file.name || a).localeCompare(b.file.name || b);
  });
}

interface Ariza extends IAriza {
  isScanedFromQR?: boolean;
}

export interface PDFFile {
  blob: Blob;
  url: string;
  file: File;
  active?: boolean;
}

type ManualEnteringMode = 'ariza' | 'manual';

interface StateData {
  ariza: Ariza | null;
  arizalarList: Ariza[]; // raqam bilan izlaganda chiqadigan arizalar ro'yxati
  pdfFiles: PDFFile[];
  currentFile: PDFFile | null;
  enteringMode: ManualEnteringMode;
  ui: {
    showDialog: boolean;
    arizaChooseDialog: boolean;
  };
}

export interface ProcessFileResult {
  ok: boolean;
  reason?: string;
  ariza?: Ariza;
}

interface StateActions {
  setPdfFiles: (files: PDFFile[]) => void;
  setCurrentFile: (file_name: string) => void;
  removePdfFile: (file_name: string) => void;
  processFile: (fileName: string) => Promise<ProcessFileResult>;
  resetState: () => void;
  setAriza: (ariza: Ariza | null) => void;
  getArizalarByNumber: (number: number) => Promise<Ariza[]>;
  chooseArizaFromList: (arizaId: string) => void;
  setEnteringMode: (mode: ManualEnteringMode) => void;
}

interface State extends StateData, StateActions {}

const initialState: Readonly<StateData> = {
  arizalarList: [],
  ariza: null,
  currentFile: null,
  pdfFiles: [],
  enteringMode: 'ariza',
  ui: {
    showDialog: false,
    arizaChooseDialog: false
  }
};

const useStore = create<State>((set, get) => ({
  ...initialState,
  setPdfFiles: (files) => set({ pdfFiles: sortFilesByNumber(files) }),
  removePdfFile: (file_name) => set((state) => ({ pdfFiles: state.pdfFiles.filter(({ file }) => file.name != file_name) })),
  setCurrentFile: (file_name) => {
    set({ pdfFiles: get().pdfFiles.map((f) => ({ ...f, active: f.file.name === file_name })) });
    set({ currentFile: get().pdfFiles.find((f) => f.file.name === file_name) });
  },
  setAriza: (ariza) => set({ ariza }),
  processFile: async (fileName: string): Promise<ProcessFileResult> => {
    const { pdfFiles } = get();
    set({ ariza: null });
    useRecalculatorStore.setState({ abonentData: defaultAbonentData, abonentData2: defaultAbonentData, yashovchiSoniInput: '' });
    set({ enteringMode: 'ariza' });
    const target = pdfFiles.find((f) => f.file.name === fileName);
    if (!target?.file) {
      const reason = 'Fayl topilmadi.';
      toast.error(reason);
      return { ok: false, reason };
    }

    get().setCurrentFile(fileName);
    try {
      // PDF ishlov berish
      const buffer = new Uint8Array(await target.file.arrayBuffer());
      const data = await extractQRCodeFromPDF(buffer, 1);

      if (!data.ok) {
        const reason = data.message || 'QR kod topilmadi.';
        toast.error(reason);
        return { ok: false, reason };
      }

      const [key, id, docNum] = data.result?.split('_') || [];
      if (key !== 'ariza') {
        const reason = "Noma'lum QR kod";
        toast.error(reason);
        return { ok: false, reason };
      }

      // API va Validatsiya
      const ariza = await getArizaById(id);
      if (!ariza) {
        const reason = 'Ariza bazadan topilmadi';
        toast.error(reason);
        return { ok: false, reason };
      }
      if (ariza.document_number !== Number(docNum)) {
        const reason = 'QR koddagi va bazadagi ariza raqamlari mos emas';
        toast.error(reason);
        return { ok: false, reason };
      }

      const scannedAriza: Ariza = { ...ariza, isScanedFromQR: true };
      set({ ariza: scannedAriza });
      return { ok: true, ariza: scannedAriza };
    } catch (error: any) {
      const reason = error?.response?.data?.message || error?.message || "PDFni o'qishda xatolik";
      return { ok: false, reason };
    }
  },
  getArizalarByNumber: async (number) => {
    try {
      const arizalar = await getArizasByNumber(number);

      if (arizalar.length === 0) {
        toast.error('Bunday tartib raqamga ega ariza topilmadi');
        return [];
      }

      if (arizalar.length === 1) {
        set({ ariza: arizalar[0] });
      }
      set({ arizalarList: arizalar, ui: { ...get().ui, arizaChooseDialog: arizalar.length > 1 } });
      return arizalar;
    } catch (error) {
      toast.error('Xatolik kuzatildi');
      throw error;
    }
  },
  resetState: () => set({ ...initialState }),
  chooseArizaFromList: (arizaId) => {
    const { arizalarList } = get();
    const ariza = arizalarList.find((ariza) => ariza._id === arizaId);
    if (!ariza) return toast.error('Ariza topilmadi');
    set({ ariza });
  },
  setEnteringMode: (mode) => set({ enteringMode: mode })
}));

export default useStore;
