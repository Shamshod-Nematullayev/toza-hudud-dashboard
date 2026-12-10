import { GridSortDirection } from '@mui/x-data-grid';
import { FetchParams, FetchResult } from 'hooks/useServerDataGrid';
import { t } from 'i18next';
import { toast } from 'react-toastify';
import useLoaderStore from 'store/loaderStore';
import api from 'utils/api';
import { create } from 'zustand';

interface IMahalla {
  id: number;
  mfy_rais_name: string;
  name: string;
  biriktirilganNazoratchi?: {
    inspector_name?: string;
    inspactor_id?: number;
  };
}

export type TaskGenerationType = 'electricity' | 'phone';
export type LimitMode = 'unlimited' | 'total' | 'per_type';
export type CountMode = 'cap' | 'add';
export type SortByMode = 'debt_desc' | 'debt_asc' | 'newest';

export interface ITaskGenerationConfig {
  workflowId?: string;
  mahallaIds: number[];
  types: TaskGenerationType[];
  limitMode: LimitMode;
  countMode: CountMode;
  totalLimit?: number | null;
  electricityLimit?: number | null;
  phoneLimit?: number | null;
  syncExisting: boolean;
  excludeUnassignedMahallas: boolean;
  sortBy: SortByMode;
}

export interface ISpecialTaskWorkflow extends ITaskGenerationConfig {
  _id: string;
  name: string;
  description?: string;
  isDefault?: boolean;
  lastRunAt?: string;
  lastRunSummary?: {
    totalAdded: number;
    addedPhoneTasks: number;
    addedElectricityTasks: number;
    reassignedCount: number;
    message: string;
  };
}

export interface IInspectorPreviewRow {
  inspectorId: number;
  inspectorName: string;
  mahallaIds: number[];
  mahallaNames: string[];
  existingActive: {
    electricity: number;
    phone: number;
    total: number;
  };
  availableInDebitors: {
    electricity: number;
    phone: number;
    total: number;
  };
  willAdd: {
    electricity: number;
    phone: number;
    total: number;
  };
  projectedTotal: {
    electricity: number;
    phone: number;
    total: number;
  };
}

export interface ITaskGenerationResult {
  dryRun: boolean;
  addedPhoneTasks: number;
  addedElectricityTasks: number;
  totalAdded: number;
  totalReassigned: number;
  nameUpdatedCount: number;
  mahallaUpdatedCount: number;
  inspectorCount: number;
  perInspector: IInspectorPreviewRow[];
  message: string;
}

export interface IFilters {
  accountNumber?: string;
  fullName?: string;
  mahallaId?: number;
  type?: 'electricity' | 'phone';
  nazoratchi_id?: number;
  status?: 'completed' | 'in-progress' | 'rejected' | 'checking';
  _nonce?: number;
}

export interface ITask {
  accountNumber: string;
  fullName: string;
  id: number;
  mahallaId: number;
  companyId: number;
  type: 'phone' | 'electricity';
  nazoratchi_id: number;
  nazoratchiName: string;
  status: 'completed' | 'in-progress' | 'rejected' | 'checking';
  purpose: string;
  fileId?: string;
  rejectedReason?: string;
  rejectedReasonType?: string;
  rejectedAt?: string | Date;
  rejectedBy?: string;
  legalAccountNumber?: string;
  caoto?: number | string;
  legalDetails?: any;
  _id?: string;
}

export interface ITaskStats {
  totalTasks: number;
  completedTasks: number;
  checkingTasks?: number;
  inProgressTasks: number;
  rejectedTasks: number;
  phoneTasks: number;
  electricityTasks: number;
  completionRate: number;
}

interface ITasksStore {
  tasks: any[];
  stats: ITaskStats | null;
  statsLoading: boolean;
  fetchStats: () => Promise<void>;
  triggerUpdateStatus: () => Promise<void>;
  triggerGenerateTasks: (config?: ITaskGenerationConfig) => Promise<ITaskGenerationResult | null>;
  previewGenerateTasks: (config: ITaskGenerationConfig) => Promise<ITaskGenerationResult | null>;
  workflows: ISpecialTaskWorkflow[];
  workflowsLoading: boolean;
  fetchWorkflows: () => Promise<ISpecialTaskWorkflow[]>;
  createWorkflow: (payload: ITaskGenerationConfig & { name: string; description?: string }) => Promise<ISpecialTaskWorkflow | null>;
  updateWorkflow: (
    id: string,
    payload: Partial<ITaskGenerationConfig & { name: string; description?: string }>
  ) => Promise<ISpecialTaskWorkflow | null>;
  deleteWorkflow: (id: string) => Promise<boolean>;
  openWorkflowDialog: boolean;
  setOpenWorkflowDialog: (open: boolean) => void;
  openSETTDialogDate: boolean;
  setOpenSETTDialogDate: (open: boolean) => void;
  openInfoDialog: boolean;
  setOpenInfoDialog: (open: boolean) => void;
  openFilterDrawer: boolean;
  setOpenFilterDrawer: (open: boolean) => void;
  file: File | null;
  setFile: (file: File) => void;
  clearFile: () => void;
  handleSETT: () => void;
  downloadTemplate: () => void;
  mahallalar: IMahalla[];
  setMahallalar: (mahallalar: IMahalla[]) => void;
  fetchMahallas: () => void;
  fetchTasks: ({ page, limit, sortField, sortDirection, filters }: FetchParams) => Promise<FetchResult<any>>;
  filters: IFilters;
  setFilters: (filters: IFilters) => void;
  applyQuickFilter: (filterUpdate: {
    type?: '' | 'electricity' | 'phone';
    status?: '' | 'completed' | 'in-progress' | 'rejected' | 'checking';
  }) => void;
  triggerRefresh: () => void;
  downloadExcel: () => void;
  accountNumber: string;
  fullName: string;
  mahallaId: string;
  type: '' | 'electricity' | 'phone';
  nazoratchi_id: number | '';
  status: '' | 'completed' | 'in-progress' | 'rejected' | 'checking';
  setAccountNumber: (accountNumber: string) => void;
  setFullName: (fullName: string) => void;
  setMahallaId: (mahallaId: string) => void;
  setType: (type: '' | 'electricity' | 'phone') => void;
  setNazoratchiId: (nazoratchi_id: number | '') => void;
  setStatus: (status: '' | 'completed' | 'in-progress' | 'rejected' | 'checking') => void;
  openEditTaskDialog: boolean;
  handleOpenEditTaskDialog: (taskId: string) => void;
  handleCloseEditTaskDialog: () => void;
  openRejectDialog: boolean;
  rejectTargetTask: ITask | null;
  handleOpenRejectDialog: (task: ITask) => void;
  handleCloseRejectDialog: () => void;
  task: ITask | null;
  setTask: (task: ITask | null) => void;
  handleSaveTask: () => void;
}

export const useTasksStore = create<ITasksStore>((set, get) => ({
  tasks: [],
  stats: null,
  statsLoading: false,
  fetchStats: async () => {
    try {
      set({ statsLoading: true });
      const { data } = await api.get('/tasks/stats');
      set({ stats: data.data });
    } catch (err) {
      console.error('Task stats loading error:', err);
    } finally {
      set({ statsLoading: false });
    }
  },
  triggerUpdateStatus: async () => {
    try {
      useLoaderStore.setState({ isLoading: true });
      const { data } = await api.post('/tasks/trigger-update-status');
      toast.success(data.message || 'Topshiriqlar holati yangilandi!');
      await get().fetchStats();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Topshiriqlar holatini yangilashda xatolik');
    } finally {
      useLoaderStore.setState({ isLoading: false });
    }
  },
  triggerGenerateTasks: async (config) => {
    try {
      useLoaderStore.setState({ isLoading: true });
      const { data } = await api.post('/tasks/trigger-generate-tasks', config || {});
      toast.success(data.message || 'Topshiriqlar yangilandi!');
      await Promise.all([get().fetchStats(), get().fetchWorkflows()]);
      get().triggerRefresh();
      return data.data as ITaskGenerationResult;
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Topshiriqlarni yuklashda xatolik');
      return null;
    } finally {
      useLoaderStore.setState({ isLoading: false });
    }
  },
  previewGenerateTasks: async (config) => {
    try {
      const { data } = await api.post('/tasks/preview-generate-tasks', config);
      return data.data as ITaskGenerationResult;
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Oldindan ko'rishda xatolik");
      return null;
    }
  },
  workflows: [],
  workflowsLoading: false,
  fetchWorkflows: async () => {
    try {
      set({ workflowsLoading: true });
      const { data } = await api.get('/tasks/workflows');
      const list = (data.data || []) as ISpecialTaskWorkflow[];
      set({ workflows: list });
      return list;
    } catch (err: any) {
      console.error('Workflows loading error:', err);
      return [];
    } finally {
      set({ workflowsLoading: false });
    }
  },
  createWorkflow: async (payload) => {
    try {
      const { data } = await api.post('/tasks/workflows', payload);
      toast.success(data.message || 'Workflow yaratildi');
      await get().fetchWorkflows();
      return data.data as ISpecialTaskWorkflow;
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Workflow yaratishda xatolik');
      return null;
    }
  },
  updateWorkflow: async (id, payload) => {
    try {
      const { data } = await api.put(`/tasks/workflows/${id}`, payload);
      toast.success(data.message || 'Workflow saqlandi');
      await get().fetchWorkflows();
      return data.data as ISpecialTaskWorkflow;
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Workflowni saqlashda xatolik');
      return null;
    }
  },
  deleteWorkflow: async (id) => {
    try {
      const { data } = await api.delete(`/tasks/workflows/${id}`);
      toast.success(data.message || "Workflow o'chirildi");
      await get().fetchWorkflows();
      return true;
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Workflowni o'chirishda xatolik");
      return false;
    }
  },
  openWorkflowDialog: false,
  setOpenWorkflowDialog: (open: boolean) => set({ openWorkflowDialog: open }),
  openSETTDialogDate: false,
  setOpenSETTDialogDate: (open: boolean) => set({ openSETTDialogDate: open }),
  openInfoDialog: false,
  setOpenInfoDialog: (open: boolean) => set({ openInfoDialog: open }),
  openFilterDrawer: false,
  setOpenFilterDrawer: (open: boolean) => set({ openFilterDrawer: open }),
  file: null,
  setFile: (file: File) => set({ file: file }),
  clearFile: () => set({ file: null }),
  handleSETT: async () => {
    await api.post(
      '/fetchTelegram/send-excel-to-telegram',
      {
        file: get().file
      },
      {
        headers: { 'Content-Type': 'multipart/form-data' }
      }
    );
  },
  downloadTemplate: async () => {
    try {
      const { data } = await api.get('/download-templates/send-excel-to-group', { responseType: 'arraybuffer' });
      const blob = new Blob([data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'template.xlsx';
      link.click();
    } catch (error: any) {
      toast.error(error?.message as string);
    }
  },
  mahallalar: [],
  setMahallalar: (mahallalar: IMahalla[]) => set({ mahallalar: mahallalar }),
  fetchMahallas: async () => {
    try {
      const { data } = await api.get('/mahallas', {
        params: {
          page: 1,
          limit: 1000
        }
      });
      set({ mahallalar: data.data });
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  },
  fetchTasks: async (params) => {
    try {
      const { page, limit, sortField, sortDirection, filters } = params;
      const cleanParams: Record<string, any> = {
        page,
        limit
      };

      if (sortField && sortField !== 'rowNumber') {
        cleanParams.sortField = sortField;
        cleanParams.sortDirection = sortDirection || 'asc';
      }

      if (filters) {
        const cleanFilters: Record<string, any> = {};
        if (filters.accountNumber?.trim()) cleanFilters.accountNumber = filters.accountNumber.trim();
        if (filters.fullName?.trim()) cleanFilters.fullName = filters.fullName.trim();
        if (filters.mahallaId) cleanFilters.mahallaId = Number(filters.mahallaId);
        if (filters.type) cleanFilters.type = filters.type;
        if (filters.nazoratchi_id) cleanFilters.nazoratchi_id = Number(filters.nazoratchi_id);
        if (filters.status) cleanFilters.status = filters.status;
        cleanParams.filters = cleanFilters;
      }

      const { data } = await api.get('/tasks', { params: cleanParams });
      const tasks =
        data.data.map((row: any, index: number) => ({
          ...row,
          mahallaId: get().mahallalar.find((m: IMahalla) => m.id == row.mahallaId)?.name || '',
          status: row.status,
          index: index
        })) || [];

      set({ tasks });
      return {
        data: tasks || [],
        meta: {
          limit: data.meta.limit as number,
          page: data.meta.page as number,
          total: data.meta.total as number
        }
      };
    } catch (error) {
      console.error('Error fetching data:', error);
      return {
        data: [],
        meta: {
          limit: 0,
          page: 0,
          total: 0
        }
      };
    }
  },
  filters: {},
  setFilters: (filters: IFilters) => set({ filters: { ...filters, _nonce: Date.now() } }),
  triggerRefresh: () => {
    const { accountNumber, fullName, mahallaId, type, nazoratchi_id, status } = get();
    let filters: IFilters = { _nonce: Date.now() };
    if (accountNumber) filters.accountNumber = accountNumber;
    if (fullName) filters.fullName = fullName;
    if (mahallaId) filters.mahallaId = Number(mahallaId);
    if (type) filters.type = type;
    if (nazoratchi_id) filters.nazoratchi_id = Number(nazoratchi_id);
    if (status) filters.status = status;
    set({ filters });
  },
  applyQuickFilter: (patch) => {
    const isTotal = patch.type === '' && patch.status === '';
    if (isTotal) {
      set({
        accountNumber: '',
        fullName: '',
        mahallaId: '',
        nazoratchi_id: '',
        type: '',
        status: '',
        filters: { _nonce: Date.now() }
      });
      return;
    }

    const nextType = patch.type !== undefined ? patch.type : get().type;
    const nextStatus = patch.status !== undefined ? patch.status : get().status;

    let filters: IFilters = { _nonce: Date.now() };
    if (get().accountNumber) filters.accountNumber = get().accountNumber;
    if (get().fullName) filters.fullName = get().fullName;
    if (get().mahallaId) filters.mahallaId = Number(get().mahallaId);
    if (nextType) filters.type = nextType;
    if (get().nazoratchi_id) filters.nazoratchi_id = Number(get().nazoratchi_id);
    if (nextStatus) filters.status = nextStatus;

    set({
      type: nextType,
      status: nextStatus,
      filters
    });
  },
  downloadExcel: () => {
    const currentFilters = get().filters;
    const cleanFilters: Record<string, any> = {};
    if (currentFilters.accountNumber?.trim()) cleanFilters.accountNumber = currentFilters.accountNumber.trim();
    if (currentFilters.fullName?.trim()) cleanFilters.fullName = currentFilters.fullName.trim();
    if (currentFilters.mahallaId) cleanFilters.mahallaId = Number(currentFilters.mahallaId);
    if (currentFilters.type) cleanFilters.type = currentFilters.type;
    if (currentFilters.nazoratchi_id) cleanFilters.nazoratchi_id = Number(currentFilters.nazoratchi_id);
    if (currentFilters.status) cleanFilters.status = currentFilters.status;

    api
      .get('/tasks/excel', {
        responseType: 'blob',
        params: {
          filters: cleanFilters
        }
      })
      .then((response) => {
        const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'tasks.xlsx';
        link.click();
      });
  },
  accountNumber: '',
  fullName: '',
  mahallaId: '',
  type: '',
  nazoratchi_id: '',
  status: '',
  setAccountNumber: (accountNumber: string) => set({ accountNumber: accountNumber }),
  setFullName: (fullName: string) => set({ fullName: fullName }),
  setMahallaId: (mahallaId: string) => set({ mahallaId: mahallaId }),
  setType: (type: '' | 'electricity' | 'phone') => set({ type: type }),
  setNazoratchiId: (nazoratchi_id: number | '') => set({ nazoratchi_id: nazoratchi_id }),
  setStatus: (status: '' | 'completed' | 'in-progress' | 'rejected' | 'checking') => set({ status: status }),
  openEditTaskDialog: false,
  handleOpenEditTaskDialog: async (taskId) => {
    useLoaderStore.setState({ isLoading: true });
    try {
      const task = (await api.get(`/tasks/${taskId}`)).data;
      set({ task, openEditTaskDialog: true });
    } catch (error) {
    } finally {
      useLoaderStore.setState({ isLoading: false });
    }
    set({ openEditTaskDialog: true });
  },
  handleCloseEditTaskDialog: () => set({ openEditTaskDialog: false }),
  openRejectDialog: false,
  rejectTargetTask: null,
  handleOpenRejectDialog: (task) => set({ openRejectDialog: true, rejectTargetTask: task }),
  handleCloseRejectDialog: () => set({ openRejectDialog: false, rejectTargetTask: null }),
  setTask: (task) => set({ task: task }),
  task: null,
  handleSaveTask: async () => {
    const currentTask = get().task;
    if (!currentTask) return;

    if (currentTask.status === 'rejected' && !currentTask.fileId) {
      toast.warning(
        "Topshiriqni 'Bajarib bo'lmaydi' holatiga o'tkazish uchun asoslantiruvchi hujjat yuklanishi shart! Iltimos, jadvaldagi maxsus qizil tugma orqali yakunlang."
      );
      return;
    }

    try {
      await api.put(`/tasks/${currentTask._id}`, currentTask);
      toast.success(t('successMessages.successSave'));
      get().handleCloseEditTaskDialog();
      get().triggerRefresh();
      get().fetchStats();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || (error?.message as string));
    }
  }
}));
