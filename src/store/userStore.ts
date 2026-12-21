import { create } from 'zustand';

interface UserState {
  settingsModalOpenState: boolean;
  openSettingsModal: () => void;
  closeSettingsModal: () => void;
}

export const useUserStore = create<UserState>((set) => ({
  settingsModalOpenState: false,
  openSettingsModal: () => set({ settingsModalOpenState: true }),
  closeSettingsModal: () => set({ settingsModalOpenState: false })
}));
