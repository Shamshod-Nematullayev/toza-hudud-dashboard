import { IMultiplyRequest } from 'types/billing';

export const getStatusRequest = (data: IMultiplyRequest) => {
  if (data.isCancel) return 'bekor qilindi';
  if (data.isPendingAct) return 'kutilmoqda';
  if (!data.document_id) return 'yangi';
  if (!data.actId) return 'xujjat yaratilgan';
  if (!data.confirm) return 'akt qilingan';
  return 'yakunlangan';
};

export const requestStatusColor = (status: string): 'success' | 'info' | 'warning' | 'default' | 'primary' => {
  if (status === 'yakunlangan') return 'success';
  if (status === 'akt qilingan') return 'info';
  if (status === 'kutilmoqda') return 'warning';
  if (status === 'bekor qilindi') return 'default';
  return 'primary';
};

export const errorText = (error: any, fallback: string) => error?.response?.data?.message || fallback;
