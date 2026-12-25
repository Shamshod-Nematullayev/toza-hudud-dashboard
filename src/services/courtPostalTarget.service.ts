import api from 'utils/api';
import { extractQRCodeFromPDF } from 'views/tools/extractQRCodeFromPDF';

export const MONO_FONT = "'JetBrains Mono', 'Fira Code', Consolas, monospace";

// ─── Types: Target ──────────────────────────────────────────────────────────
export type TargetSource = 'INSPECTOR' | 'ADMIN_ASSIGNED';
export type TargetVerificationStatus = 'DRAFT' | 'ASSIGNED' | 'VERIFIED' | 'REJECTED';

export interface TargetItem {
  _id: string;
  companyId: number;
  abonent_id: number;
  abonentId?: number;
  accountNumber: string;
  fullName?: string;
  mahalla_id?: string;
  mahallaName?: string;
  inspector_id?: string;
  inspector_name?: string;
  kSaldo?: number;
  status: string;
  source: TargetSource;
  assignedTo?: string;
  assignedBy?: string;
  taskNote?: string;
  verificationStatus: TargetVerificationStatus;
  actDocumentUrl?: string;
  verifiedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface PaginatedResponse<T> {
  ok?: boolean;
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// ─── Types: CourtSession ────────────────────────────────────────────────────
export const COURT_SESSION_STATUSES = [
  'DRAFT',
  'VERIFICATION',
  'WARNING_SENT',
  'READY',
  'FILED',
  'DECISION_RECEIVED',
  'COMPLETED',
  'UNRESOLVED',
  'REJECTED',
  'CANCELLED'
] as const;

export type CourtSessionStatus = (typeof COURT_SESSION_STATUSES)[number];

export const COURT_DOCUMENT_TYPES = ['ACT', 'WARNING_LETTER', 'RECEIPT', 'APPLICATION', 'DECISION', 'OTHER'] as const;
export type CourtDocumentType = (typeof COURT_DOCUMENT_TYPES)[number];

export interface CourtDocumentItem {
  _id?: string;
  type: CourtDocumentType;
  title: string;
  fileUrl: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface CourtDebtVerification {
  isRequired: boolean;
  targetId?: string;
  actId?: string;
  isVerified: boolean;
  verifiedAt?: string;
}

export interface CourtSessionItem {
  _id: string;
  companyId: number;
  abonentId: number;
  accountNumber: string;
  debtAmountAtFiling: number;
  debtVerification: CourtDebtVerification;
  warningDispatchId?: string;
  warningLetterNumber?: string;
  courtDocuments: CourtDocumentItem[];
  status: CourtSessionStatus;
  courtCaseNumber?: string;
  filedAt?: string;
  notes?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CourtCooldownCheck {
  allowed: boolean;
  cooldownDays: number;
  lastSessionId?: string;
  lastSessionStatus?: CourtSessionStatus;
  lastSessionCreatedAt?: string;
  nextAllowedAt?: string;
  remainingDays?: number;
}

// ─── Types: PostalDispatch ──────────────────────────────────────────────────
export const POSTAL_CHANNELS = ['TRADITIONAL', 'HYBRID'] as const;
export type PostalChannel = (typeof POSTAL_CHANNELS)[number];

export const POSTAL_CATEGORIES = ['DEBT_WARNING', 'COURT_NOTICE', 'CONTRACT', 'GENERAL'] as const;
export type PostalCategory = (typeof POSTAL_CATEGORIES)[number];

export const POSTAL_STATUSES = ['DRAFT', 'SENT', 'DELIVERED', 'RETURNED', 'FAILED'] as const;
export type PostalStatus = (typeof POSTAL_STATUSES)[number];

export interface PostalDispatchItem {
  _id: string;
  companyId: number;
  abonentId?: number;
  accountNumber?: string;
  recipientName: string;
  recipientAddress: string;
  channel: PostalChannel;
  category: PostalCategory;
  status: PostalStatus;
  letterNumber: string;
  trackingNumber?: string;
  hybridExternalId?: string;
  documentUrl?: string;
  deliveryReceiptUrl?: string;
  sentAt?: string;
  deliveredAt?: string;
  createdBy?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Types: Shared Lookups ──────────────────────────────────────────────────
export interface AbonentLookupItem {
  abonentId: number;
  accountNumber: string;
  fullName: string;
  mahallaId?: number;
  mahallaName?: string;
  address?: string;
  electricityAccountNumber?: string;
  debtAmount?: number;
  assignedInspectorId?: number;
  assignedInspectorName?: string;
}

export interface InspectorAssigneeOption {
  _id: string;
  id: number;
  name: string;
  phone?: string;
}

// ─── Label & Status Metadata ────────────────────────────────────────────────
export const TARGET_VERIFICATION_META: Record<
  TargetVerificationStatus,
  { label: string; color: 'default' | 'warning' | 'success' | 'error' }
> = {
  DRAFT: { label: 'Qoralama (DRAFT)', color: 'default' },
  ASSIGNED: { label: 'Biriktirilgan', color: 'warning' },
  VERIFIED: { label: 'Tasdiqlangan (VERIFIED)', color: 'success' },
  REJECTED: { label: 'Rad etilgan', color: 'error' }
};

export const COURT_STATUS_META: Record<
  CourtSessionStatus,
  { label: string; color: 'default' | 'info' | 'warning' | 'primary' | 'success' | 'error'; stepIndex: number }
> = {
  DRAFT: { label: 'Qoralama (DRAFT)', color: 'default', stepIndex: 0 },
  VERIFICATION: { label: 'Dalolatnoma tekshiruvi', color: 'warning', stepIndex: 1 },
  WARNING_SENT: { label: 'Ogohlantirish yuborilgan', color: 'info', stepIndex: 2 },
  READY: { label: 'Sudga tayyor', color: 'primary', stepIndex: 3 },
  FILED: { label: 'Sudga topshirilgan', color: 'primary', stepIndex: 4 },
  DECISION_RECEIVED: { label: 'Sud qarori olingan', color: 'info', stepIndex: 5 },
  COMPLETED: { label: 'Undirildi / Yopildi', color: 'success', stepIndex: 6 },
  UNRESOLVED: { label: 'Undirilmagan', color: 'warning', stepIndex: -1 },
  REJECTED: { label: 'Sud rad etgan', color: 'error', stepIndex: -1 },
  CANCELLED: { label: 'Bekor qilingan (90 kunga kirmaydi)', color: 'default', stepIndex: -1 }
};

export const COURT_DOCUMENT_TYPE_LABELS: Record<CourtDocumentType, string> = {
  ACT: 'Dalolatnoma (ACT)',
  WARNING_LETTER: 'Ogohlantirish xati',
  RECEIPT: 'Pochta / to‘lov cheki',
  APPLICATION: 'Sud da’vo arizasi',
  DECISION: 'Sud qarori / buyrug‘i',
  OTHER: 'Boshqa asoslovchi hujjat'
};

export const POSTAL_CHANNEL_LABELS: Record<PostalChannel, string> = {
  TRADITIONAL: 'An’anaviy pochta',
  HYBRID: 'Gibrid pochta'
};

export const POSTAL_CATEGORY_LABELS: Record<PostalCategory, string> = {
  DEBT_WARNING: 'Qarzdorlik ogohlantirishi',
  COURT_NOTICE: 'Sud xabarnomasi',
  CONTRACT: 'Shartnoma',
  GENERAL: 'Umumiy xat'
};

export const POSTAL_STATUS_META: Record<PostalStatus, { label: string; color: 'default' | 'info' | 'success' | 'warning' | 'error' }> = {
  DRAFT: { label: 'Qoralama', color: 'default' },
  SENT: { label: 'Yuborilgan', color: 'info' },
  DELIVERED: { label: 'Yetkazilgan', color: 'success' },
  RETURNED: { label: 'Qaytarilgan', color: 'warning' },
  FAILED: { label: 'Xatolik (yetkazilmadi)', color: 'error' }
};

export function formatUzs(amount?: number | null): string {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return '—';
  return `${Math.round(amount).toLocaleString('uz-UZ')} so‘m`;
}

// ─── API: Lookups & File Upload ─────────────────────────────────────────────
export async function lookupAbonents(
  query: string,
  endpoint: '/court-sessions/abonent-lookup' | '/postal-dispatches/abonent-lookup' = '/court-sessions/abonent-lookup'
): Promise<AbonentLookupItem[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  const { data } = await api.get(endpoint, {
    params: { q: trimmed },
    headers: { 'hide-error': 'true' }
  });
  return Array.isArray(data?.data) ? data.data : [];
}

export async function fetchLiveAbonentByAccount(accountNumber: string): Promise<Partial<AbonentLookupItem> | null> {
  const trimmed = accountNumber.trim();
  if (!trimmed) return null;
  try {
    const { data } = await api.get(`/billing/get-abonent-data-by-licshet/${encodeURIComponent(trimmed)}`, {
      headers: { 'hide-error': 'true' }
    });
    const abn = data?.abonentData;
    if (!abn) return null;
    const balanceVal = Number(abn?.balance?.kSaldo ?? abn?.ksaldo ?? abn?.debtAmount);
    return {
      abonentId: Number(abn.id),
      accountNumber: abn.accountNumber || trimmed,
      fullName: abn.fullName || [abn?.citizen?.lastName, abn?.citizen?.firstName, abn?.citizen?.patronymic].filter(Boolean).join(' '),
      mahallaName: abn.mahallaName,
      address: [abn.mahallaName, abn.streetName, abn.homeNumber].filter(Boolean).join(', '),
      electricityAccountNumber: abn.electricityAccountNumber,
      ...(Number.isFinite(balanceVal) && { debtAmount: balanceVal })
    };
  } catch {
    return null;
  }
}

export async function listInspectorsForAssignment(): Promise<InspectorAssigneeOption[]> {
  const { data } = await api.get('/inspectors');
  const rows = Array.isArray(data?.rows) ? data.rows : Array.isArray(data?.data) ? data.data : [];
  return rows
    .filter((r: any) => r && r._id)
    .map((r: any) => ({
      _id: String(r._id),
      id: Number(r.id),
      name: String(r.name || r.fullName || `Nazoratchi #${r.id}`),
      phone: r.phone
    }));
}

export async function uploadEvidenceFile(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('asDocument', 'true');
  const { data } = await api.post('/fetchTelegram/create-document', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  const fileId = data?.fileId || data?.document_id;
  if (!fileId) {
    throw new Error('Fayl identifikatori qaytmadi');
  }
  return `/fetchTelegram/${fileId}`;
}

export async function openStoredDocument(fileUrl: string, fallbackFileName = 'hujjat.pdf'): Promise<void> {
  if (!fileUrl) return;
  if (/^https?:\/\//i.test(fileUrl)) {
    window.open(fileUrl, '_blank', 'noopener,noreferrer');
    return;
  }
  const normalizedPath = fileUrl.startsWith('/api/') ? fileUrl.slice(4) : fileUrl;
  const response = await api.get(normalizedPath, { responseType: 'blob' });
  const mimeType = (response.headers['content-type'] as string) || 'application/pdf';
  const blob = new Blob([response.data], { type: mimeType });
  const blobUrl = URL.createObjectURL(blob);
  const win = window.open(blobUrl, '_blank', 'noopener,noreferrer');
  if (!win) {
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fallbackFileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
}

export async function extractQrFromFile(file: File): Promise<string | null> {
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    const arrayBuffer = await file.arrayBuffer();
    const res = await extractQRCodeFromPDF(new Uint8Array(arrayBuffer), 1);
    return res.ok && res.result ? res.result : null;
  }

  if (file.type.startsWith('image/')) {
    const { default: jsQR } = await import('jsqr');
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(bitmap, 0, 0);
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const decoded = jsQR(imgData.data, canvas.width, canvas.height);
    return decoded?.data || null;
  }

  return null;
}

// ─── API: Target Assignments ────────────────────────────────────────────────
export async function listAdminAssignedTargets(params: Record<string, any>, signal?: AbortSignal): Promise<PaginatedResponse<TargetItem>> {
  const { data } = await api.get('/targets/admin-assigned', { params, signal });
  return data;
}

export async function listInspectorTargets(params: Record<string, any>, signal?: AbortSignal): Promise<PaginatedResponse<TargetItem>> {
  const { data } = await api.get('/targets/inspector', { params, signal });
  return data;
}

export async function createAdminAssignedTargetApi(payload: {
  abonentId: number;
  accountNumber: string;
  fullName?: string;
  mahallaId?: number | string;
  mahallaName?: string;
  debtAmount?: number;
  assignedTo?: string;
  inspectorName?: string;
  taskNote?: string;
}) {
  const { data } = await api.post('/targets/admin-assigned', payload);
  return data;
}

export async function downloadTargetActPdf(targetId: string, accountNumber?: string): Promise<void> {
  const response = await api.get(`/targets/${targetId}/act-pdf`, { responseType: 'blob' });
  const blob = new Blob([response.data], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `dalolatnoma_${accountNumber || targetId.slice(-6)}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export async function verifyTargetActApi(
  targetId: string,
  payload: {
    verificationStatus: 'VERIFIED' | 'REJECTED';
    actDocumentUrl?: string;
    taskNote?: string;
  }
) {
  const { data } = await api.patch(`/targets/${targetId}/verify`, payload);
  return data;
}

export async function verifyTargetByQrApi(payload: {
  qrPayload: string;
  verificationStatus: 'VERIFIED' | 'REJECTED';
  actDocumentUrl?: string;
  taskNote?: string;
}) {
  const { data } = await api.patch('/targets/verify-by-qr', payload);
  return data;
}

// ─── API: CourtSessions ─────────────────────────────────────────────────────
export async function listCourtSessionsApi(
  params: Record<string, any>,
  signal?: AbortSignal
): Promise<PaginatedResponse<CourtSessionItem>> {
  const { data } = await api.get('/court-sessions', { params, signal });
  return data;
}

export async function getCourtSessionByIdApi(id: string): Promise<CourtSessionItem> {
  const { data } = await api.get(`/court-sessions/${id}`);
  return data.data;
}

export async function checkCourtSessionCooldownApi(abonentId: number): Promise<CourtCooldownCheck> {
  const { data } = await api.get(`/court-sessions/cooldown-check/${abonentId}`, {
    headers: { 'hide-error': 'true' }
  });
  return data.data;
}

export async function createCourtSessionApi(payload: {
  abonentId: number;
  accountNumber: string;
  debtAmountAtFiling: number;
  targetId?: string;
  notes?: string;
}) {
  const { data } = await api.post('/court-sessions', payload, {
    headers: { 'hide-error': 'true' }
  });
  return data;
}

export async function updateCourtSessionStatusApi(
  sessionId: string,
  payload: {
    status: CourtSessionStatus;
    courtCaseNumber?: string;
    filedAt?: string;
    notes?: string;
    warningDispatchId?: string;
  }
) {
  const { data } = await api.patch(`/court-sessions/${sessionId}/status`, payload, {
    headers: { 'hide-error': 'true' }
  });
  return data;
}

export async function addCourtSessionDocumentApi(
  sessionId: string,
  payload: {
    type: CourtDocumentType;
    title: string;
    fileUrl: string;
  }
) {
  const { data } = await api.post(`/court-sessions/${sessionId}/documents`, payload);
  return data;
}

// ─── API: PostalDispatches ──────────────────────────────────────────────────
export async function listPostalDispatchesApi(
  params: Record<string, any>,
  signal?: AbortSignal
): Promise<PaginatedResponse<PostalDispatchItem>> {
  const { data } = await api.get('/postal-dispatches', { params, signal });
  return data;
}

export async function createPostalDispatchApi(payload: {
  abonentId?: number;
  accountNumber?: string;
  recipientName: string;
  recipientAddress: string;
  channel: PostalChannel;
  category: PostalCategory;
  letterNumber: string;
  trackingNumber?: string;
  hybridExternalId?: string;
  documentUrl?: string;
}) {
  const { data } = await api.post('/postal-dispatches', payload);
  return data;
}

export async function updatePostalDispatchApi(
  id: string,
  payload: {
    status?: PostalStatus;
    trackingNumber?: string;
    hybridExternalId?: string;
    documentUrl?: string;
    deliveryReceiptUrl?: string;
    sentAt?: string;
    deliveredAt?: string;
  }
) {
  const { data } = await api.patch(`/postal-dispatches/${id}`, payload);
  return data;
}

// ─── API: Majburiy undiruv xatlovi (court_survey) ───────────────────────────
export type CourtSurveyStopReason = 'DECEASED' | 'MOVED_OUT' | 'DUPLICATE_ACCOUNT' | 'NO_SERVICE' | 'NOT_REFUSED';

export const COURT_SURVEY_STOP_LABELS: Record<CourtSurveyStopReason, string> = {
  DECEASED: 'Vafot etgan',
  MOVED_OUT: 'Mahallada yashamaydi / ko‘chib ketgan',
  DUPLICATE_ACCOUNT: 'Ikkilamchi / boshqa hisob raqami bor',
  NO_SERVICE: 'Hududga xizmat ko‘rsatilmaydi',
  NOT_REFUSED: 'Uchrashish imkoni bo‘lmadi'
};

export interface CourtSurveyTaskItem {
  _id: string;
  id: number;
  accountNumber: string;
  fullName: string;
  mahallaId: number;
  nazoratchi_id: number;
  nazoratchiName: string;
  status: 'in-progress' | 'completed' | 'rejected' | 'checking';
  debtAmount?: number;
  purpose?: string;
  courtSurvey?: {
    isAlive?: boolean;
    livesInMahalla?: boolean;
    hasDuplicateAccount?: boolean;
    duplicateAccountNumber?: string;
    serviceProvided?: boolean;
    paymentRefused?: boolean;
    result: 'ELIGIBLE_FOR_COURT' | 'NOT_ELIGIBLE';
    stopReason?: CourtSurveyStopReason;
    comment?: string;
    completedBy?: string;
    completedAt?: string;
    batchActGeneratedAt?: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

export async function listCourtSurveyTasksApi(params: Record<string, any>): Promise<PaginatedResponse<CourtSurveyTaskItem>> {
  const { data } = await api.get('/targets/court-surveys', { params });
  return data;
}

export interface CourtSurveySuggestionItem {
  abonentId: number;
  accountNumber: string;
  fullName: string;
  mahallaId?: number;
  mahallaName?: string;
  address?: string;
  debtAmount: number;
  debtMonths?: number;
  assignedInspectorId?: number;
  assignedInspectorName?: string;
  assignedInspectorMongoId?: string;
}

export async function listCourtSurveySuggestionsApi(params: {
  minDebt?: number;
  limit?: number;
  mahallaId?: number;
}): Promise<{ ok?: boolean; data: CourtSurveySuggestionItem[]; total: number }> {
  const { data } = await api.get('/targets/court-surveys/suggestions', { params });
  return {
    ok: data?.ok,
    data: Array.isArray(data?.data) ? data.data : [],
    total: Number(data?.total || 0)
  };
}

export async function createCourtSurveyTaskApi(payload: {
  abonentId: number;
  accountNumber: string;
  fullName?: string;
  mahallaId?: number;
  debtAmount?: number;
  assignedTo?: string;
  inspectorName?: string;
  taskNote?: string;
}) {
  const { data } = await api.post('/targets/court-surveys', payload);
  return data;
}

export async function downloadBatchCourtSurveyPdfApi(itemIds: string[]): Promise<void> {
  const response = await api.post('/targets/court-surveys/batch-pdf', { itemIds }, { responseType: 'blob' });
  const blob = new Blob([response.data], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `majburiy_undiruv_dalolatnoma_${itemIds.length}ta.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
