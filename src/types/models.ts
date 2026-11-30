import { IAct } from './billing';

export const arizaDocumentTypes = ['dvaynik', 'odam_soni', 'viza', 'death', 'gps', 'pul_kuchirish', 'yashovchi_kuchirish', 'cancelContract'] as const;

export interface INeedMoneyTransfer {
  accountNumber: string;
  amount: number;
  residentId: number;
  fullName: string;
}

export interface IAriza {
  _id: string;
  fio: string;
  abonentId: number;
  asosiy_licshet: string;
  ikkilamchi_licshet: string;
  needMonayTransferActs: INeedMoneyTransfer[];
  sana: Date;
  document_type: (typeof arizaDocumentTypes)[number];
  document_number: number;
  licshet: string;
  comment: string;
  gpsReason?: string;
  aktSummasi: number;
  aktSummCounts: {
    total: number;
    withoutQQSTotal: number;
  };
  current_prescribed_cnt: number;
  next_prescribed_cnt: number;
  status: 'yangi' | 'qabul qilindi' | 'tasdiqlangan' | 'bekor qilindi' | 'akt_kiritilgan' | 'qayta_akt_kiritilgan' | 'keyinroq_kiritiladigan';
  // photos: string[];
  recalculationPeriods: any[];
  /** Yashovchi soni ko'chirish (licshet → ikkilamchi_licshet) */
  /** Shartnomani bekor qilish: sabab, asos, ariza paytidagi saldo va yashovchi soni */
  bekorQilish?: { sabab: string; asos?: string; kSaldo?: number; inhabitantCnt?: number };
  kuchirish?: {
    soni: number;
    sabab: string;
    shaxslar?: string;
    oy: string;
    /** Ko'chirishdan tashqari asosiydan chiqarib tashlanganlar (qabul qiluvchiga qo'shilmaydi) */
    kamaytirish?: number;
    kamaytirishSabab?: string;
    fromCurrentCnt: number;
    fromNextCnt: number;
    toAbonentId: number;
    toLicshet: string;
    toFio: string;
    toCurrentCnt: number;
    toNextCnt: number;
    toAktSumma: { total: number; withQQSTotal: number; withoutQQSTotal: number };
  };
  muzlatiladi: boolean;
  is_canceled: boolean;
  acceptedDate: Date;
  akt_date: Date;
  canceling_description: string;
  /** Hudud nazoratchisining e'tirozi (Telegram bot orqali) */
  inspectorReview?: IArizaInspectorReview;
  /** Hudud nazoratchisi arizani to'g'ri deb tasdiqlagan */
  inspectorConfirmation?: IArizaInspectorConfirmation;
  inspectorNotification?: {
    target: 'private' | 'group';
    inspectorName?: string;
    sentAt: string | Date;
  };
  akt_pachka_id: number;
  akt_id: number;
  actStatus: 'NEW' | 'CONFIRMED' | 'WARNED' | 'REJECTED';
  aktInfo: IAct;
  tempPhotos: string[];
  actHistory: any[];
  companyId: number;
  version: number;
  shouldBeMoneyTransfer: boolean;
  transferReason?: 'ortiqcha_tulov' | 'yanglish_tulov';
  applicantInfo?: {
    residentId?: number;
    accountNumber?: string;
    fullName?: string;
    phone?: string;
    mahallaName?: string;
  };
}

export interface IArizaInspectorReview {
  /** bekor_qilindi — ariza bekor qilindi; etiroz — akt kiritib bo'lingan, qaror administratorda */
  status: 'bekor_qilindi' | 'etiroz';
  reason: 'soxta_manzil' | 'yashovchi_notogri' | 'dvaynik_izoh';
  comment?: string;
  actualLocation?: { lat: number; lng: number; distanceMeters?: number; areaCheck?: string };
  actualInhabitantCnt?: number;
  actualInhabitants?: string[];
  inspectorId?: number;
  inspectorName?: string;
  createdAt: string | Date;
}

export interface IArizaInspectorConfirmation {
  inspectorId?: number;
  inspectorName?: string;
  createdAt: string | Date;
}
