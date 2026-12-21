import { create } from 'zustand';

export interface PlaylistAct {
  id: number | string;
  [key: string]: any;
}

interface ActsState {
  playlist: PlaylistAct[];
  setPlaylist: (playlist: PlaylistAct[]) => void;
}

const useActsStore = create<ActsState>((set) => ({
  playlist: [],
  setPlaylist: (playlist) => set({ playlist })
}));

export default useActsStore;
