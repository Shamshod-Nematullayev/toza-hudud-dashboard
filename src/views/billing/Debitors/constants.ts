import { DebitorStatus, PhoneStatus } from './types';

export interface SmsBalance {
  amount: number;
  estimatedMessages: number;
}

export interface Stat {
  count: number;
  summ: number;
}

export interface DebitorStats {
  totalDebtors: Stat;
  debt_identified: Stat;
  no_het_account: Stat;
  sms_sent: Stat;
  awaiting_het_sync: Stat;
  ready_to_block: Stat;
  blocked: Stat;
  resolved: Stat;
  no_phone: Stat;
  phoneStatus: {
    new: Stat;
    confirmed_previously: Stat;
    checking: Stat;
    confirmed_this_cycle: Stat;
    needs_het_sync: Stat;
    het_synced: Stat;
    not_found: Stat;
  };
  needsHetSyncBreakdown: {
    confirmed: Stat;
    unconfirmed: Stat;
  };
  readyToBlockBreakdown: {
    confirmed: Stat;
    needs_het_sync: Stat;
  };
}

export type OperationalQueue = 'DATA_NEEDS_ATTENTION' | 'SMS_PENDING_WAIT' | 'READY_TO_BLOCK' | 'CURRENTLY_BLOCKED';

export interface Debitor {
  _id: string;
  accountNumberEtk: string;
  residentId: number;
  fullName: string;
  debtAmount: number;
  debtMonths: number;
  status: DebitorStatus;
  operationalQueue?: OperationalQueue;
  subStatus?: string;
  phones: {
    number: string;
    source: string;
    verified: boolean;
  }[];
  primaryPhone: string | null;
  phoneIdentified: boolean;
  companyId: number;
  createdAt: string;
  updatedAt: string;
  __v: 0;
  phoneStatus: PhoneStatus;
  primaryPhoneSource: string | null;
  hetPhoneSync?: { status: 'synced' | 'failed'; phone: string | null; checkedAt: string } | null;
  accountNumber: string;
  id: string;
}

export const getHetPhoneSyncCfg = (row: Debitor) => {
  if (!['needs_het_sync', 'confirmed'].includes(row.phoneStatus) || !row.hetPhoneSync || row.hetPhoneSync.phone !== row.primaryPhone)
    return null;
  return row.hetPhoneSync.status === 'synced'
    ? { label: '✅ Skript: HETga ulandi', color: 'success' as const }
    : { label: '❌ Skript: ulanmadi', color: 'error' as const };
};

export const QUEUE_CFG: Record<OperationalQueue, { label: string; color: 'error' | 'warning' | 'info' | 'secondary' }> = {
  DATA_NEEDS_ATTENTION: { label: 'Diqqat talab', color: 'error' },
  SMS_PENDING_WAIT: { label: 'SMS Kutilmoqda', color: 'warning' },
  READY_TO_BLOCK: { label: 'Uzishga tayyor', color: 'info' },
  CURRENTLY_BLOCKED: { label: 'Bloklanganlar', color: 'secondary' }
};

export const SUBSTATUS_MAP: Record<string, string> = {
  phone_missing: 'Raqam topilmadi',
  no_het_account: "HET kodi yo'q",
  account_not_found: 'Hisob topilmadi',
  invalid_account_number: "Noto'g'ri hisob kodi",
  smsc_not_found: 'SMS markaz xatosi',
  sms_queued_in_flight: 'SMS navbatda',
  sms_newly_sent: 'SMS yuborildi',
  sms_pending_delivery: 'SMS yetkazilmoqda',
  sms_delivered_ready: 'SMS yetkazildi (Tayyor)',
  previously_blocked: "Ilgari o'chirilgan",
  tozamakon_phone_needs_het_sync: 'HET ga sinxronlash kerak',
  actively_blocked_in_het: 'HET da bloklangan',
  block_requested_in_het: 'HET blok so‘rovi qabul qilindi',
  unblocked_in_het: 'HET da blokdan chiqarilgan',
  sms_operator_not_allowed: 'Operatorga SMS ruxsat etilmagan',
  sms_invalid_number: 'Raqam yaroqsiz (SMS operatori topilmadi)',
  sms_failed: 'SMS yetkazilmadi',
  het_phone_synced_by_script: 'Telefon HETga skript orqali ulandi',
  actively_blocked: 'Blokda',
  resolved: 'Hal etildi',
  ready_to_block: 'Tayyor',
  needs_het_sync: 'HET kutilmoqda'
};

export const fmt = (n: number) => new Intl.NumberFormat('uz-UZ').format(n);
export const fmtMoney = (n: number) => fmt(n) + " so'm";

export const INIT_FILTERS = {
  status: [] as string[],
  hetAccountStatus: [] as string[],
  phoneStatus: [] as string[],
  debtFrom: '',
  debtTo: ''
};
