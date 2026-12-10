import { create } from 'zustand';

export type MacroStatus = 'idle' | 'running' | 'stopping' | 'completed';
export type MacroStep = 'qr' | 'dhj' | 'adjustment' | 'submitting' | null;
export type MacroFileOutcome = 'success' | 'pending' | 'skipped' | 'error';

export interface MacroFileResult {
  fileName: string;
  outcome: MacroFileOutcome;
  message: string;
  documentNumber?: number;
  licshet?: string;
}

interface MacroState {
  status: MacroStatus;
  totalCount: number;
  processedCount: number;
  currentFileName: string | null;
  currentStep: MacroStep;
  stopRequested: boolean;
  results: MacroFileResult[];
  /** FindedDataTable ichidagi makros ijrochisini ro'yxatdan o'tkazish */
  runner: (() => Promise<void>) | null;
  setRunner: (runner: (() => Promise<void>) | null) => void;
  startMacro: (totalCount: number) => void;
  setCurrentProgress: (fileName: string | null, step: MacroStep) => void;
  addResult: (result: MacroFileResult) => void;
  requestStop: () => void;
  completeMacro: () => void;
  resetMacro: () => void;
}

const initialState = {
  status: 'idle' as MacroStatus,
  totalCount: 0,
  processedCount: 0,
  currentFileName: null as string | null,
  currentStep: null as MacroStep,
  stopRequested: false,
  results: [] as MacroFileResult[]
};

export const useMacroStore = create<MacroState>((set) => ({
  ...initialState,
  runner: null,
  setRunner: (runner) => set({ runner }),
  startMacro: (totalCount) =>
    set({
      status: 'running',
      totalCount,
      processedCount: 0,
      currentFileName: null,
      currentStep: null,
      stopRequested: false,
      results: []
    }),
  setCurrentProgress: (currentFileName, currentStep) => set({ currentFileName, currentStep }),
  addResult: (result) =>
    set((state) => ({
      results: [...state.results, result],
      processedCount: state.processedCount + 1
    })),
  requestStop: () =>
    set((state) => (state.status === 'running' ? { stopRequested: true, status: 'stopping' } : state)),
  completeMacro: () =>
    set({
      status: 'completed',
      currentFileName: null,
      currentStep: null,
      stopRequested: false
    }),
  resetMacro: () => set({ ...initialState })
}));
