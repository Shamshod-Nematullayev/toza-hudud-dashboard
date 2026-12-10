import api from 'utils/api';
import { create } from 'zustand';

export interface ServiceSlot {
  day: number;
  time: number;
  volume?: number;
  isDuty?: boolean;
}

export interface BiriktirilganMahalla {
  mahallaId: number;
  name: string;
  service: ServiceSlot[];
}

export interface AutoMobile {
  _id: string;
  name: string;
  model?: string;
  year?: number;
  km?: number;
  currentDriver?: string;
  companyId: number;
  status: 'soz' | 'nosoz';
  tozamakonId?: number;
  wialonId?: number;
  capacityMkub?: number;
  phone?: string;
  mahallalar: BiriktirilganMahalla[];
}

interface VisitGrafikState {
  automobiles: AutoMobile[];
  loading: boolean;
  filterValue: string;
  statusFilter: 'all' | 'soz' | 'nosoz';
  dayFilter: number | null;
  setFilterValue: (value: string) => void;
  setStatusFilter: (status: 'all' | 'soz' | 'nosoz') => void;
  setDayFilter: (day: number | null) => void;
  clearFilter: () => void;
  fetchVisitGrafik: () => Promise<void>;
  addAutoMobile: (props: {
    name: string;
    model?: string;
    year?: number;
    km?: number;
    currentDriver?: string;
    status?: 'soz' | 'nosoz';
    tozamakonId?: number;
    capacityMkub?: number;
    phone?: string;
    mahallalar?: BiriktirilganMahalla[];
  }) => Promise<void>;
  updateAutoMobile: (
    id: string,
    props: Partial<Pick<AutoMobile, 'name' | 'model' | 'year' | 'km' | 'currentDriver' | 'status' | 'tozamakonId' | 'wialonId' | 'capacityMkub' | 'phone'>> & { wialonId?: number | null }
  ) => Promise<void>;
  deleteAutoMobile: (id: string) => Promise<void>;
  addMahallaToAuto: (autoId: string, mahallaId: number, mahallaName: string, service: ServiceSlot[]) => Promise<void>;
  updateMahallaOfAuto: (
    autoId: string,
    mahallaId: number,
    service: ServiceSlot[],
    newMahallaId?: number,
    newMahallaName?: string
  ) => Promise<void>;
  deleteMahallaOfAuto: (autoId: string, mahallaId: number) => Promise<void>;
}

export const useVisitGrafikStore = create<VisitGrafikState>((set, get) => ({
  automobiles: [],
  loading: false,
  filterValue: '',
  statusFilter: 'all',
  dayFilter: null,
  setFilterValue: (value) => set({ filterValue: value }),
  setStatusFilter: (statusFilter) => set({ statusFilter }),
  setDayFilter: (dayFilter) => set({ dayFilter }),
  clearFilter: () => set({ filterValue: '', statusFilter: 'all', dayFilter: null }),
  fetchVisitGrafik: async () => {
    set({ loading: true });
    try {
      const { data } = await api.get('/automobiles');
      set({ automobiles: Array.isArray(data) ? data : [], loading: false });
    } catch (error) {
      console.error('Error fetching visit grafik:', error);
      set({ loading: false });
    }
  },
  addAutoMobile: async (props) => {
    await api.post('/automobiles', props);
    await get().fetchVisitGrafik();
  },
  updateAutoMobile: async (id, props) => {
    await api.put('/automobiles/' + id, props);
    await get().fetchVisitGrafik();
  },
  deleteAutoMobile: async (id) => {
    await api.delete('/automobiles/' + id);
    await get().fetchVisitGrafik();
  },
  addMahallaToAuto: async (autoId, mahallaId, mahallaName, service) => {
    await api.post('/automobiles/add-mahalla/' + autoId, {
      mahallaId,
      name: mahallaName,
      service
    });
    await get().fetchVisitGrafik();
  },
  updateMahallaOfAuto: async (autoId, mahallaId, service, newMahallaId, newMahallaName) => {
    // Optimistic update for snappy inline editing
    const prev = get().automobiles;
    set({
      automobiles: prev.map((auto) =>
        auto._id !== autoId
          ? auto
          : {
              ...auto,
              mahallalar: auto.mahallalar.map((m) =>
                m.mahallaId !== mahallaId
                  ? m
                  : {
                      mahallaId: newMahallaId ?? m.mahallaId,
                      name: newMahallaName ?? m.name,
                      service
                    }
              )
            }
      )
    });
    try {
      await api.patch('/automobiles/update-mahalla/' + autoId, {
        mahallaId,
        ...(newMahallaId !== undefined ? { newMahallaId } : {}),
        ...(newMahallaName !== undefined ? { newMahallaName } : {}),
        service
      });
    } catch (error) {
      console.error('Error updating mahalla of automobile:', error);
      set({ automobiles: prev });
      throw error;
    }
  },
  deleteMahallaOfAuto: async (autoId, mahallaId) => {
    await api.delete(`/automobiles/remove-mahalla/${autoId}/${mahallaId}`);
    await get().fetchVisitGrafik();
  }
}));
