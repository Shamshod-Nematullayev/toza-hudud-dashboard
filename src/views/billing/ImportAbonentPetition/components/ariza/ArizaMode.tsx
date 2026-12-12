import { Alert, Box, Button, Chip, CircularProgress, IconButton, Stack, Tab, Tabs, TextField, Tooltip, Typography } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import {
  ArrowDownward,
  CheckCircleOutlined,
  Close,
  Delete,
  EditOutlined,
  ExpandLess,
  ExpandMore,
  HighlightOff,
  UploadFileOutlined,
  Visibility,
  VisibilityOff
} from '@mui/icons-material';
import { ReactNode, useMemo, useState } from 'react';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import { t } from 'i18next';
import dayjs from 'dayjs';
import { useTariff } from 'hooks/useTariff';
import { colors } from 'store/constant';
import { davrToMonth, periodMonthRange } from 'views/billing/CreateAbonentPetition.jsx/useStore';
import useCustomizationStore from 'store/customizationStore';
import { getArizaNextInhabitant, IRow, parseAktSumExpression } from '../../hooks/useFindedTableLogic';
import { AdjustmentAlert } from './AdjustmentAlert';

interface ArizaModeProps {
  ariza: any;
  setAriza: any;
  rows: any[];
  aktSumm: string;
  setAktSumm: (val: string) => void;
  aktSumEditing: boolean;
  setAktSumEditing: (val: boolean) => void;
  inhabitantCountEditing: boolean;
  setInhabitantCountEditing: (val: boolean) => void;
  adjustmentData: any;
  tabIndex: number;
  handleTabChange: (e: any, newValue: number) => void;
  showSpoiler: boolean;
  setShowSpoiler: (val: boolean) => void;
  rowAfterAkt: any;
  columns: any[];
  isLoading: boolean;
  handlePrimaryButtonClick: (e: any) => Promise<any>;
  handleDeleteButtonClick: () => Promise<any>;
  onCancelAriza: () => void;
  rowsDublicate?: any[];
  allPaymentsSumOnDublicate?: number;
  onToggleAdjustmentApplied?: (applied: boolean) => void;
  isDhjReady?: boolean;
  arizaLoading?: boolean;
  tariffsLoading?: boolean;
}

/** Ariza kiritishda DHJ jadvalidan faqat oxirgi oylar ko'rsatiladi — sahifa cho'zilmasligi uchun */
const DHJ_VISIBLE_MONTHS = 5;

const INSPECTOR_REVIEW_REASON_LABELS: Record<string, string> = {
  soxta_manzil: 'Soxta manzil',
  yashovchi_notogri: "Yashovchi soni noto'g'ri",
  dvaynik_izoh: "Dvaynik / izoh noto'g'ri"
};

function getStatusBadgeColor(status?: string): string {
  if (status === 'bekor qilindi') return 'error.main';
  if (status === 'akt_kiritilgan' || status === 'kiritildi' || status === 'tasdiqlangan') return 'success.main';
  if (status === 'keyinroq_kiritiladigan') return 'warning.main';
  return 'primary.main';
}

function getSubmitDisabledReason(params: {
  ariza: any;
  isLoading: boolean;
  isDhjReady: boolean;
  arizaLoading: boolean;
  tariffsLoading: boolean;
}): { reason: string | null; isTransient: boolean } {
  const { ariza, isLoading, isDhjReady, arizaLoading, tariffsLoading } = params;
  if (arizaLoading) return { reason: t('DHJ yuklanmoqda...'), isTransient: true };
  if (tariffsLoading) return { reason: 'Tariflar yuklanmoqda...', isTransient: true };
  if (isLoading) return { reason: 'Jarayon bajarilmoqda...', isTransient: true };
  if (!isDhjReady) return { reason: "DHJ ma'lumotlari yuklanmagan", isTransient: false };

  const status = ariza?.status;
  if (status === 'yangi' || status === 'qabul qilindi') {
    return { reason: null, isTransient: false };
  }

  if (status === 'bekor qilindi') {
    const rev = ariza?.inspectorReview;
    if (rev) {
      const reasonLabel = INSPECTOR_REVIEW_REASON_LABELS[rev.reason] || rev.reason || '';
      const extra = rev.comment ? ` (${rev.comment})` : '';
      const who = rev.inspectorName ? `Nazoratchi (${rev.inspectorName})` : 'Nazoratchi';
      return {
        reason: `${who} tomonidan bekor qilingan${reasonLabel ? `: ${reasonLabel}${extra}` : ''}`,
        isTransient: false
      };
    }
    if (ariza?.bekorQilishSababi) {
      return { reason: `Ariza bekor qilingan: ${ariza.bekorQilishSababi}`, isTransient: false };
    }
    return { reason: 'Ariza bekor qilingan', isTransient: false };
  }

  if (status === 'akt_kiritilgan' || status === 'kiritildi') {
    return { reason: 'Akt allaqachon kiritilgan', isTransient: false };
  }

  if (status === 'keyinroq_kiritiladigan') {
    return { reason: "Keyinroq kiritish uchun navbatga qo'yilgan", isTransient: false };
  }

  if (status) {
    return { reason: `Ariza holati «${status}» — kiritib bo'lmaydi`, isTransient: false };
  }

  return { reason: 'Ariza holati aniqlanmadi', isTransient: false };
}

function InfoCell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.2 }}>
        {label}
      </Typography>
      <Box sx={{ fontWeight: 700, fontSize: '0.875rem', display: 'flex', alignItems: 'center', minHeight: 26, minWidth: 0 }}>{children}</Box>
    </Box>
  );
}

function DvaynikMergePanel({ ariza, rowsDublicate, transferAmount }: { ariza: any; rowsDublicate: any[]; transferAmount: number }) {
  const theme = useTheme();
  const shouldTransfer = Boolean(ariza?.shouldBeMoneyTransfer);
  const dublicateSaldo = rowsDublicate[0]?.saldo_k;

  const accountBox = (kind: 'remove' | 'keep') => {
    const isRemove = kind === 'remove';
    const color = isRemove ? theme.palette.error.main : theme.palette.success.main;
    return (
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          px: 1.25,
          py: 0.75,
          borderRadius: 2,
          border: '1px solid',
          borderColor: alpha(color, 0.5),
          bgcolor: alpha(color, theme.palette.mode === 'dark' ? 0.2 : 0.06)
        }}
      >
        {isRemove ? <HighlightOff sx={{ color }} /> : <CheckCircleOutlined sx={{ color }} />}
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography
            variant="subtitle2"
            sx={{ fontWeight: 800, color, textDecoration: isRemove ? 'line-through' : 'none', textDecorationThickness: '2px' }}
          >
            {isRemove ? ariza?.ikkilamchi_licshet || '—' : ariza?.licshet || '—'}
          </Typography>
          <Typography variant="caption" noWrap sx={{ display: 'block', color: 'text.secondary', textDecoration: isRemove ? 'line-through' : 'none' }}>
            {isRemove ? ariza?.ikkilamchiFullName || 'Ikkilamchi abonent' : ariza?.fio || 'Asosiy abonent'}
            {isRemove && dublicateSaldo !== undefined ? ` · saldo: ${Number(dublicateSaldo).toLocaleString()}` : ''}
          </Typography>
        </Box>
        <Chip
          size="small"
          label={isRemove ? "O'chiriladi" : 'Qoladi'}
          color={isRemove ? 'error' : 'success'}
          variant={isRemove ? 'outlined' : 'filled'}
          sx={{ fontWeight: 700 }}
        />
      </Box>
    );
  };

  const willTransfer = shouldTransfer && transferAmount > 0;

  return (
    <Box sx={{ px: 1 }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.75 }}>
        Ikkilamchi kodni birlashtirish
      </Typography>
      {accountBox('remove')}
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, py: 0.5, pl: 2 }}>
        <ArrowDownward fontSize="small" sx={{ color: willTransfer ? 'primary.main' : 'text.disabled' }} />
        <Typography variant="body2" sx={{ fontWeight: willTransfer ? 700 : 500, color: willTransfer ? 'primary.main' : 'text.secondary' }}>
          {transferAmount <= 0
            ? "Ikkilamchi hisobda to'lov yo'q — pul ko'chirilmaydi"
            : willTransfer
              ? `${transferAmount.toLocaleString()} so'm haqiqiy hisob raqamga ko'chib o'tadi`
              : `${transferAmount.toLocaleString()} so'm to'lov bor — arizada ko'chirish so'ralmagan`}
        </Typography>
      </Stack>
      {accountBox('keep')}
    </Box>
  );
}

/** Yashovchi ko'chirish: qaysi xonadondan qaysi xonadonga necha kishi o'tadi va ikkala akt summasi */
function KuchirishPanel({ ariza }: { ariza: any }) {
  const theme = useTheme();
  const k = ariza?.kuchirish;
  if (!k) return null;
  const side = (kind: 'from' | 'to') => {
    const isFrom = kind === 'from';
    const color = isFrom ? theme.palette.warning.main : theme.palette.primary.main;
    const total = Number(isFrom ? ariza.aktSummasi : k.toAktSumma?.total) || 0;
    return (
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          px: 1.25,
          py: 0.75,
          borderRadius: 2,
          border: '1px solid',
          borderColor: alpha(color, 0.5),
          bgcolor: alpha(color, theme.palette.mode === 'dark' ? 0.2 : 0.06)
        }}
      >
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
            {isFrom ? ariza.licshet : k.toLicshet}
          </Typography>
          <Typography variant="caption" noWrap sx={{ display: 'block', color: 'text.secondary' }}>
            {isFrom ? ariza.fio : k.toFio}
            {total ? ` · qayta hisob: ${total > 0 ? '+' : ''}${total.toLocaleString()}` : ''}
          </Typography>
        </Box>
        <Chip
          size="small"
          label={`${isFrom ? k.fromCurrentCnt : k.toCurrentCnt} → ${isFrom ? k.fromNextCnt : k.toNextCnt} kishi`}
          color={isFrom ? 'warning' : 'primary'}
          sx={{ fontWeight: 700 }}
        />
      </Box>
    );
  };
  return (
    <Box sx={{ px: 1 }}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.75 }}>
        Yashovchi ko'chirish · {k.oy} oyidan
      </Typography>
      {side('from')}
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, py: 0.5, pl: 2 }}>
        <ArrowDownward fontSize="small" sx={{ color: 'primary.main' }} />
        <Typography variant="body2" sx={{ fontWeight: 700, color: 'primary.main' }}>
          {k.shaxslar ? `${k.shaxslar} · ` : ''}
          {k.soni} kishi o'tadi ({String(k.sabab || '').toLowerCase()})
        </Typography>
      </Stack>
      {!!k.kamaytirish && (
        <Typography variant="body2" color="error.main" sx={{ fontWeight: 600, pl: 2, pb: 0.5 }}>
          + {k.kamaytirish} kishi chiqariladi ({String(k.kamaytirishSabab || '').toLowerCase()})
        </Typography>
      )}
      {side('to')}
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
        Ikkala akt bitta fayl bilan kiritiladi. Kishi soni kiritish paytidagi TozaMakon sonidan hisoblanadi, joriy oy farqi summaga
        avtomatik qo'shiladi.
      </Typography>
    </Box>
  );
}

export function ArizaMode({
  ariza,
  setAriza,
  rows,
  aktSumm,
  setAktSumm,
  aktSumEditing,
  setAktSumEditing,
  inhabitantCountEditing,
  setInhabitantCountEditing,
  adjustmentData,
  tabIndex,
  handleTabChange,
  showSpoiler,
  setShowSpoiler,
  rowAfterAkt,
  columns,
  isLoading,
  handlePrimaryButtonClick,
  handleDeleteButtonClick,
  onCancelAriza,
  rowsDublicate = [],
  allPaymentsSumOnDublicate = 0,
  onToggleAdjustmentApplied,
  isDhjReady = true,
  arizaLoading = false,
  tariffsLoading = false
}: ArizaModeProps) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const { reason: submitDisabledReason, isTransient: isSubmitDisabledTransient } = getSubmitDisabledReason({
    ariza,
    isLoading,
    isDhjReady,
    arizaLoading,
    tariffsLoading
  });
  const isSubmitDisabled = Boolean(submitDisabledReason);

  if (ariza?.document_type === 'pul_kuchirish') {
    const creditors = ariza.needMonayTransferActs || [];
    const isYanglish = ariza.transferReason === 'yanglish_tulov';

    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {/* 1. Yuqori Ma'lumotlar Qismi */}
        <Box sx={{ p: 1 }}>
          <Stack sx={{ justifyContent: 'space-between', mb: 0.8 }} direction="row">
            <Typography variant="body2" color="text.secondary">
              Hujjat turi:
            </Typography>
            <Chip
              label="Pul ko'chirish"
              color="secondary"
              size="small"
              sx={{ fontWeight: 700 }}
            />
          </Stack>

          <Stack sx={{ justifyContent: 'space-between', mb: 0.8 }} direction="row">
            <Typography variant="body2" color="text.secondary">
              Ariza sababi:
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700, color: isYanglish ? 'warning.dark' : 'text.primary' }}>
              {isYanglish ? "⚠️ Yanglishib to'langan to'lov" : "Ortiqcha to'lov"}
            </Typography>
          </Stack>

          <Stack sx={{ justifyContent: 'space-between', mb: 0.8 }} direction="row">
            <Typography variant="body2" color="text.secondary">
              Debitor hisob raqami:
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              {ariza?.licshet || '—'}
            </Typography>
          </Stack>

          <Stack sx={{ justifyContent: 'space-between', mb: 0.8 }} direction="row">
            <Typography variant="body2" color="text.secondary">
              Debitor F.I.Sh:
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              {ariza?.fio || '—'}
            </Typography>
          </Stack>

          {isYanglish && ariza?.applicantInfo?.fullName && (
            <Stack sx={{ justifyContent: 'space-between', mb: 0.8 }} direction="row">
              <Typography variant="body2" color="text.secondary">
                Ariza beruvchi:
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                {ariza.applicantInfo.accountNumber ? `${ariza.applicantInfo.accountNumber} - ` : ''}
                {ariza.applicantInfo.fullName}
              </Typography>
            </Stack>
          )}

          <Stack direction="row" sx={{ mb: 0.8, alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="body2" color="text.secondary">
              Holat:
            </Typography>
            <Box
              sx={{
                px: 1.5,
                py: 0.2,
                borderRadius: 5,
                fontSize: '0.75rem',
                fontWeight: 600,
                bgcolor: ariza?.status === 'akt_kiritilgan' ? 'success.main' : 'primary.main',
                color: '#fff'
              }}
            >
              {ariza?.status || 'yangi'}
            </Box>
          </Stack>

          <Stack direction="row" sx={{ mb: 0.8, alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="body2" color="text.secondary">
              Yaratilgan sana:
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              {ariza?.sana ? new Date(ariza.sana).toLocaleDateString() : '—'}
            </Typography>
          </Stack>

          <Stack direction="row" sx={{ mt: 1, justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Jami ko'chiriladigan summa:
            </Typography>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, color: 'primary.main' }}>
              {(ariza?.aktSummasi || 0).toLocaleString()} so'm
            </Typography>
          </Stack>
        </Box>

        {/* 2. Pul ko'chiriladigan kreditorlar jadvali */}
        <Box sx={{ height: '45vh', width: '100%', overflowY: 'auto' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1, color: 'text.secondary' }}>
            Mablag' tushadigan abonentlar ({creditors.length} ta):
          </Typography>
          <Stack spacing={1}>
            {creditors.map((cred: any, idx: number) => (
              <Box
                key={cred.accountNumber || idx}
                sx={{
                  p: 1.25,
                  borderRadius: 2,
                  border: '1px solid',
                  borderColor: 'divider',
                  bgcolor: theme.palette.mode === 'dark' ? 'background.default' : 'success.50',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <Box>
                  <Typography variant="caption" sx={{ fontWeight: 700, display: 'block', color: 'text.primary' }}>
                    {idx + 1}. {cred.accountNumber} - {cred.fullName}
                  </Typography>
                </Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'success.dark' }}>
                  +{Number(cred.amount || 0).toLocaleString()} so'm
                </Typography>
              </Box>
            ))}
          </Stack>
        </Box>

        {/* 3. Pastki Tugmalar */}
        {submitDisabledReason && !isSubmitDisabledTransient && (
          <Alert severity={ariza?.status === 'bekor qilindi' ? 'error' : 'warning'} sx={{ py: 0.25, px: 1.25, fontSize: '0.8rem' }}>
            {submitDisabledReason}
          </Alert>
        )}
        <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
          <Tooltip title={submitDisabledReason || ''} arrow>
            <span style={{ flex: 1, display: 'flex' }}>
              <Button
                id="tour-import-confirm-action"
                startIcon={arizaLoading ? <CircularProgress size={16} color="inherit" /> : <UploadFileOutlined />}
                sx={{ flex: 1, py: 1.2 }}
                variant="contained"
                color="primary"
                onClick={handlePrimaryButtonClick}
                disabled={isSubmitDisabled}
              >
                {arizaLoading ? t("DHJ yuklanmoqda...") : t('buttons.submitEntry')}
              </Button>
            </span>
          </Tooltip>
          <Button
            startIcon={<Close />}
            sx={{ flex: 0.5, py: 1.2 }}
            variant="contained"
            color="error"
            disabled={isLoading}
            onClick={onCancelAriza}
          >
            {t('buttons.cancel')}
          </Button>
          <Button
            sx={{ flex: 0.2, py: 1.2 }}
            variant="contained"
            color="secondary"
            disabled={isLoading}
            onClick={handleDeleteButtonClick}
          >
            <Delete />
          </Button>
        </Stack>
      </Box>
    );
  }
  const isKuchirish = ariza?.document_type === 'yashovchi_kuchirish';
  // Ikkinchi abonent yorlig'i: dvaynikda o'chiriladigan, ko'chirishda qabul qiluvchi hisob raqam DHJ si
  const isDvaynik = ariza?.document_type === 'dvaynik' || isKuchirish;
  const isViza = ariza?.document_type === 'viza';
  const currentInhabitant = ariza?.current_prescribed_cnt ?? rows[0]?.yashovchilar_soni;
  const nextInhabitant = getArizaNextInhabitant(ariza, rows[0]?.yashovchilar_soni);
  // "Ikkilamchi" yorlig'i faqat dvaynik arizada bor: unda o'chiriladigan hisob raqamining DHJ si ko'rinadi
  const showDublicateTab = isDvaynik && tabIndex === 1;

  const { tariffs } = useTariff();
  const [isTableExpanded, setIsTableExpanded] = useState(false);

  // Recalculation periods from ariza
  const periods: any[] = useMemo(() => {
    if (Array.isArray(ariza?.recalculationPeriods) && ariza.recalculationPeriods.length > 0) {
      return ariza.recalculationPeriods;
    }
    if (Array.isArray(ariza?.bosqichlar) && ariza.bosqichlar.length > 0) {
      return ariza.bosqichlar.map((b: any, i: number) => {
        const [fm, fy] = b.from.split('.').map(Number);
        const [tm, ty] = b.to.split('.').map(Number);
        return {
          startDate: dayjs(new Date(fy, fm - 1, 1)),
          endDate: dayjs(new Date(ty, tm - 1, 1)),
          yashovchilar_soni: b.count,
          color: colors[i % colors.length]
        };
      });
    }
    return [];
  }, [ariza]);

  const verifiedNextInhabitant = useMemo(() => {
    if (ariza?.next_prescribed_cnt !== undefined && ariza?.next_prescribed_cnt !== null) {
      return Number(ariza.next_prescribed_cnt);
    }
    return undefined;
  }, [ariza?.next_prescribed_cnt]);

  const isAutoAdjustActive = useMemo(() => {
    if (!adjustmentData || !adjustmentData.adjustment) return false;
    return parseAktSumExpression(aktSumm) === Number(adjustmentData.recommendedSum);
  }, [adjustmentData, aktSumm]);

  const marksByMonth = useMemo(() => {
    const map = new Map<string, { color: string; count?: number; delta?: number; periodIndex: number; isAutoAdjust?: boolean }[]>();
    periods.forEach((period, index) => {
      const range = periodMonthRange(period);
      if (!range) return;
      for (let m = range.from; !m.isAfter(range.to, 'month'); m = m.add(1, 'month')) {
        const key = m.format('M.YYYY');
        const periodDelta =
          period.yashovchiDelta !== undefined
            ? Number(period.yashovchiDelta)
            : period.periodType === 'kreditor'
            ? -1
            : period.periodType === 'debitor'
            ? 1
            : -1;

        map.set(key, [
          ...(map.get(key) || []),
          {
            color: period.color || colors[index % colors.length] || '2196f3',
            count: period.yashovchilar_soni,
            delta: periodDelta,
            periodIndex: index + 1
          }
        ]);
      }
    });

    // Kechikkan oylar (auto-adjust) uchun DHJ jadvalida vizual ko'rsatish
    if (isAutoAdjustActive && adjustmentData) {
      const adjList: { period: string; newCount?: number; oldCount?: number }[] =
        Array.isArray(adjustmentData.adjustedPeriods) && adjustmentData.adjustedPeriods.length > 0
          ? adjustmentData.adjustedPeriods
          : ariza?.sana && Number(adjustmentData.monthsDiff) > 0
            ? Array.from({ length: Number(adjustmentData.monthsDiff) }, (_, i) => ({
                period: dayjs(ariza.sana).startOf('month').add(i, 'month').format('MM.YYYY'),
                newCount: adjustmentData.nextInhabitantCount,
                oldCount: adjustmentData.currentInhabitantCount
              }))
            : [];

      adjList.forEach((ap) => {
        const [pm, py] = String(ap.period || '').split('.').map(Number);
        if (!pm || !py) return;
        const key = `${pm}.${py}`;
        if (map.has(key)) return;
        const newCnt = ap.newCount ?? verifiedNextInhabitant;
        const oldCnt = ap.oldCount ?? adjustmentData.currentInhabitantCount;
        map.set(key, [
          {
            color: 'f59e0b',
            count: newCnt !== undefined ? Number(newCnt) : undefined,
            delta: newCnt !== undefined && oldCnt !== undefined ? Number(newCnt) - Number(oldCnt) : -Number(adjustmentData.inhabitantDiff || 0),
            periodIndex: 0,
            isAutoAdjust: true
          }
        ]);
      });
    }

    return map;
  }, [periods, isAutoAdjustActive, adjustmentData, ariza?.sana, verifiedNextInhabitant]);

  const monthMarks = (davr: string) => {
    const d = davrToMonth(davr);
    return (d && marksByMonth.get(d.format('M.YYYY'))) || [];
  };

  const previewFor = (row: any) => {
    if (!showSpoiler || showDublicateTab || row?.isAfterAktRow || row?.id === 'after-akt') return null;
    const marks = monthMarks(row.davr);
    const d = davrToMonth(row.davr);
    if (!marks.length || !d) return null;
    const oldCount = Number(row.yashovchilar_soni) || 0;

    if (ariza?.document_type === 'gps') {
      return {
        count: oldCount,
        oldCount,
        newNachis: 0,
        diff: Number(row.nachis) || 0,
        periodIndex: marks[0]?.periodIndex || 1,
        color: marks[0]?.color || '2196f3'
      };
    }

    const y = d.year();
    const m = d.month() + 1;
    const foundTariff = tariffs.find((t) => t.year === y && t.month === m);
    let rate = 4000;
    if (foundTariff) rate = foundTariff.hisoblandi || 4000;
    else if (y < 2021) rate = 2000;
    else if (y < 2023) rate = 2600;
    else if (y === 2023) rate = 3500;

    let count = oldCount;
    const absolute = marks.find((mark) => mark.count !== undefined && mark.count !== null);
    if (absolute) {
      count = Number(absolute.count);
    } else if (verifiedNextInhabitant !== undefined && ariza?.document_type === 'odam_soni') {
      count = verifiedNextInhabitant;
    } else {
      const delta = marks.reduce((acc, mark) => acc + (Number(mark.delta) || 0), 0);
      count = Math.max(0, oldCount + delta);
    }

    const newNachis = count * rate;
    const diff = (oldCount - count) * rate;

    return {
      count,
      oldCount,
      newNachis,
      diff,
      periodIndex: marks[0]?.periodIndex || 1,
      color: marks[0]?.color || '2196f3'
    };
  };

  const allActiveRows = useMemo(() => {
    if (showDublicateTab) {
      return rowsDublicate || [];
    }
    if (showSpoiler && rowAfterAkt) {
      return [{ ...rowAfterAkt, id: 'after-akt', isAfterAktRow: true }, ...rows.slice(1)];
    }
    return rows || [];
  }, [rows, rowAfterAkt, showSpoiler, showDublicateTab, rowsDublicate]);

  const visibleRows = useMemo(() => {
    if (isTableExpanded) {
      return allActiveRows;
    }
    return allActiveRows.slice(0, DHJ_VISIBLE_MONTHS);
  }, [allActiveRows, isTableExpanded]);

  const enhancedColumns: GridColDef[] = useMemo(() => {
    return [
      {
        field: 'id',
        headerName: '№',
        width: 34,
        sortable: false,
        renderCell: (params) => (params.row.isAfterAktRow || params.row.id === 'after-akt' ? '★' : params.value)
      },
      {
        field: 'davr',
        headerName: t('tableHeaders.period'),
        width: 82,
        sortable: false,
        renderCell: (params) => {
          const marks = monthMarks(params.row.davr);
          const hasRecalc = showSpoiler && !showDublicateTab && marks.length > 0;
          return (
            <Box sx={{ display: 'flex', alignItems: 'center', height: '100%', gap: 0.6 }}>
              {hasRecalc && (
                <Box
                  sx={{
                    width: 4,
                    height: '70%',
                    borderRadius: 1,
                    bgcolor: '#' + (marks[0]?.color || '2196f3')
                  }}
                />
              )}
              <Typography
                variant="body2"
                sx={{
                  fontWeight: hasRecalc || params.row.isAfterAktRow ? 800 : 500,
                  fontSize: '0.8rem',
                  color: hasRecalc ? '#' + (marks[0]?.color || '2196f3') : 'inherit'
                }}
              >
                {params.row.davr}
              </Typography>
            </Box>
          );
        }
      },
      {
        field: 'nachis',
        headerName: t('tableHeaders.nachis'),
        type: 'number',
        flex: 1,
        minWidth: 85,
        sortable: false,
        renderCell: (params) => {
          const preview = previewFor(params.row);
          if (!preview) {
            return (
              <Typography
                variant="body2"
                sx={{
                  fontWeight: params.row.isAfterAktRow ? 800 : 500,
                  fontSize: '0.8rem',
                  color: params.row.isAfterAktRow ? (isDark ? 'warning.light' : 'warning.dark') : 'inherit'
                }}
              >
                {Number(params.row.nachis || 0).toLocaleString()}
              </Typography>
            );
          }
          return (
            <Tooltip
              arrow
              title={`${preview.oldCount} kishi o‘rniga ${preview.count} kishi · Farq: ${preview.diff > 0 ? '+' : ''}${Number(preview.diff).toLocaleString()} so'm`}
            >
              <Box sx={{ lineHeight: 1.15, textAlign: 'right' }}>
                <Box
                  component="span"
                  sx={{
                    fontWeight: 800,
                    fontSize: '0.8rem',
                    color: preview.diff > 0 ? 'success.main' : preview.diff < 0 ? 'error.main' : 'text.primary'
                  }}
                >
                  {Number(preview.newNachis).toLocaleString()}
                </Box>
                <Box component="span" sx={{ display: 'block', fontSize: '9px', color: 'text.disabled', textDecoration: 'line-through' }}>
                  {Number(params.row.nachis || 0).toLocaleString()}
                </Box>
              </Box>
            </Tooltip>
          );
        }
      },
      {
        field: 'allPaymentsSum',
        headerName: t('tableHeaders.allPaymentsSum'),
        type: 'number',
        flex: 1,
        minWidth: 80,
        sortable: false,
        renderCell: (params) => (
          <Typography variant="body2" sx={{ fontSize: '0.8rem' }}>
            {Number(params.row.allPaymentsSum || 0).toLocaleString()}
          </Typography>
        )
      },
      {
        field: 'saldo_k',
        headerName: t('tableHeaders.kSaldo'),
        type: 'number',
        flex: 1.3,
        minWidth: 95,
        sortable: false,
        cellClassName: 'saldo-k-cell',
        headerClassName: 'saldo-k-cell',
        renderCell: (params) => (
          <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
            {Number(params.row.saldo_k || 0).toLocaleString()}
          </Typography>
        )
      },
      {
        field: 'akt',
        headerName: t('tableHeaders.act'),
        type: 'number',
        width: 80,
        sortable: false,
        renderCell: (params) => (
          <Typography
            variant="body2"
            sx={{
              fontWeight: params.row.akt !== 0 ? 700 : 500,
              fontSize: '0.8rem',
              color: params.row.akt < 0 ? 'error.main' : params.row.akt > 0 ? 'success.main' : 'inherit'
            }}
          >
            {Number(params.row.akt || 0).toLocaleString()}
          </Typography>
        )
      },
      {
        field: 'yashovchilar_soni',
        headerName: '👥',
        description: t('tableHeaders.inhabitantCount'),
        type: 'number',
        width: 55,
        align: 'center',
        headerAlign: 'center',
        sortable: false,
        renderCell: (params) => {
          const preview = previewFor(params.row);
          if (!preview || preview.count === preview.oldCount) {
            return (
              <Typography
                variant="body2"
                sx={{
                  fontWeight: params.row.isAfterAktRow ? 800 : 600,
                  fontSize: '0.8rem',
                  color: params.row.isAfterAktRow ? (isDark ? 'warning.light' : 'warning.dark') : 'inherit'
                }}
              >
                {params.row.yashovchilar_soni}
              </Typography>
            );
          }
          return (
            <Tooltip title={`${preview.oldCount} → ${preview.count} kishi`} arrow>
              <Box component="span" sx={{ whiteSpace: 'nowrap', fontWeight: 700, fontSize: '0.8rem' }}>
                <Box component="span" sx={{ color: 'text.disabled', textDecoration: 'line-through', mr: 0.25 }}>
                  {preview.oldCount}
                </Box>
                <Box component="b" sx={{ color: preview.count < preview.oldCount ? 'success.main' : 'error.main' }}>
                  {preview.count}
                </Box>
              </Box>
            </Tooltip>
          );
        }
      }
    ];
  }, [showSpoiler, showDublicateTab, tariffs, marksByMonth, verifiedNextInhabitant, ariza, isDark]);

  const handleApplyAdjustment = (sum: string) => {
    setAktSumm(sum);
    // Yangi summa DHJ da darhol ko'rinishi uchun "akt kiritilgandan keyingi holat" yoqiladi
    setShowSpoiler(true);
  };

  const unchangedText = (
    <Typography component="span" variant="body2" sx={{ fontWeight: 600, color: 'text.secondary' }}>
      Yashovchi soni o'zgarmaydi
    </Typography>
  );

  const inhabitantValue = isKuchirish ? (
    `${ariza.kuchirish?.fromCurrentCnt ?? currentInhabitant} → ${ariza.kuchirish?.fromNextCnt ?? nextInhabitant}`
  ) : isViza ? (
    unchangedText
  ) : inhabitantCountEditing ? (
    <TextField
      size="small"
      type="number"
      autoFocus
      disabled={isLoading}
      value={ariza.next_prescribed_cnt ?? currentInhabitant ?? ''}
      onChange={(e) => setAriza({ ...ariza, next_prescribed_cnt: e.target.value === '' ? null : Number(e.target.value) })}
      onBlur={() => {
        setInhabitantCountEditing(false);
        setShowSpoiler(true);
      }}
      sx={{ width: 90, '& input': { py: 0.5 } }}
    />
  ) : (
    <>
      <IconButton size="small" disabled={isLoading} sx={{ color: 'primary.main', p: 0.25, mr: 0.5 }} onClick={() => setInhabitantCountEditing(true)}>
        <EditOutlined fontSize="small" />
      </IconButton>
      {nextInhabitant === undefined
        ? unchangedText
        : currentInhabitant !== undefined && currentInhabitant !== null && Number(currentInhabitant) !== nextInhabitant
          ? `${currentInhabitant} → ${nextInhabitant}`
          : nextInhabitant}
    </>
  );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, height: '100%', minHeight: 0, overflow: 'hidden' }}>
      {/* 1. Yuqori Ma'lumotlar Qismi — ixcham 2 ustunli */}
      <Box sx={{ flexShrink: 0, px: 1, pt: 0.5, display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 2, rowGap: 0.75 }}>
        <InfoCell label="Hisob raqami">{ariza?.licshet || '—'}</InfoCell>
        <InfoCell label="Holat">
          <Box
            sx={{
              px: 1.25,
              py: 0.1,
              borderRadius: 5,
              fontSize: '0.75rem',
              fontWeight: 600,
              bgcolor: getStatusBadgeColor(ariza?.status),
              color: '#fff'
            }}
          >
            {ariza?.status || 'yangi'}
          </Box>
        </InfoCell>
        <Box sx={{ gridColumn: '1 / -1' }}>
          <InfoCell label="F.I.Sh">
            <Typography variant="body2" noWrap sx={{ fontWeight: 700 }}>
              {ariza?.fio || '—'}
            </Typography>
          </InfoCell>
        </Box>
        <InfoCell label="Yashovchilar soni">{inhabitantValue}</InfoCell>
        <InfoCell label="Yaratilgan sana">{ariza?.sana ? new Date(ariza.sana).toLocaleDateString() : '—'}</InfoCell>
        <InfoCell label="Akt summa">
          {isKuchirish ? (
            Number(ariza.aktSummasi || 0).toLocaleString()
          ) : aktSumEditing ? (
            <TextField
              size="small"
              autoFocus
              disabled={isLoading}
              value={aktSumm}
              onChange={(e) => setAktSumm(e.target.value)}
              onBlur={() => setAktSumEditing(false)}
              sx={{ width: 140, '& input': { py: 0.5 } }}
            />
          ) : (
            <>
              <IconButton size="small" disabled={isLoading} sx={{ color: 'primary.main', p: 0.25, mr: 0.5 }} onClick={() => setAktSumEditing(true)}>
                <EditOutlined fontSize="small" />
              </IconButton>
              {Number(aktSumm).toLocaleString()}
            </>
          )}
        </InfoCell>
      </Box>

      {isKuchirish && (
        <Box sx={{ flexShrink: 0 }}>
          <KuchirishPanel ariza={ariza} />
        </Box>
      )}
      {isDvaynik && !isKuchirish && (
        <Box sx={{ flexShrink: 0 }}>
          <DvaynikMergePanel ariza={ariza} rowsDublicate={rowsDublicate} transferAmount={Number(allPaymentsSumOnDublicate) || 0} />
        </Box>
      )}

      {!isKuchirish && (
        <Box sx={{ flexShrink: 0 }}>
          <AdjustmentAlert
            adjustmentData={adjustmentData}
            aktSumm={aktSumm}
            onApplyRecommendedSum={handleApplyAdjustment}
            onToggleApplied={onToggleAdjustmentApplied}
          />
        </Box>
      )}

      {/* 3. Jadval */}
      <Box
        sx={{
          flex: isTableExpanded ? 1 : 'none',
          minHeight: isTableExpanded ? 0 : 'auto',
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          overflow: 'hidden'
        }}
      >
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'center', flexShrink: 0, mb: 0.5 }}>
          <Tabs
            value={isDvaynik ? tabIndex : 0}
            onChange={!isLoading ? handleTabChange : undefined}
            sx={{ minHeight: 34, '& .MuiTab-root': { minHeight: 34, py: 0 } }}
          >
            <Tab
              label={isKuchirish ? `Chiqib ketadi · ${ariza.licshet}` : isDvaynik ? `Asosiy · ${ariza.licshet}` : 'DHJ'}
              sx={{ textTransform: 'none' }}
              disabled={isLoading}
            />
            {isDvaynik && (
              <Tab
                label={`${isKuchirish ? 'Qabul qiladi' : 'Ikkilamchi'} · ${ariza.ikkilamchi_licshet || ''}`}
                sx={{ textTransform: 'none', '&.Mui-selected': { color: 'error.main' } }}
                disabled={isLoading}
              />
            )}
          </Tabs>
          <IconButton
            size="small"
            disabled={isLoading || showDublicateTab}
            onClick={() => setShowSpoiler(!showSpoiler)}
            title="Akt kiritilgandan keyingi holat va qayta hisob auditi"
            color={showSpoiler ? 'primary' : 'default'}
            sx={{ bgcolor: showSpoiler ? 'action.selected' : 'transparent' }}
          >
            {showSpoiler ? <Visibility fontSize="small" /> : <VisibilityOff fontSize="small" />}
          </IconButton>
        </Stack>
        <Box sx={{ height: isTableExpanded ? '100%' : 205, width: '100%', minHeight: 0 }}>
          <DataGrid
            rows={visibleRows}
            columns={enhancedColumns}
            hideFooter
            density="compact"
            disableColumnMenu
            getRowId={(row) => row.id}
            localeText={{ noRowsLabel: showDublicateTab ? "Ikkilamchi hisob raqamining DHJ si topilmadi" : "Ma'lumot yo'q" }}
            sx={{
              height: '100%',
              width: '100%',
              '.first-row': {
                bgcolor: (theme) => alpha(theme.palette.warning.main, isDark ? 0.2 : 0.25),
                '&:hover': {
                  bgcolor: (theme) => alpha(theme.palette.warning.main, isDark ? 0.28 : 0.32)
                }
              },
              '.recalc-row': {
                bgcolor: (theme) => alpha(theme.palette.primary.main, isDark ? 0.12 : 0.05),
                '&:hover': {
                  bgcolor: (theme) => alpha(theme.palette.primary.main, isDark ? 0.18 : 0.09)
                }
              },
              '.saldo-k-cell': { fontWeight: 700, fontSize: '0.85rem' }
            }}
            getRowClassName={(params) => {
              if (params.row.isAfterAktRow || (params.indexRelativeToCurrentPage === 0 && !showDublicateTab && showSpoiler)) {
                return 'first-row';
              }
              if (previewFor(params.row)) {
                return 'recalc-row';
              }
              return '';
            }}
          />
        </Box>

        {/* DHJ jadvalidan keyin ochish/yopish tugmasi */}
        {allActiveRows.length > DHJ_VISIBLE_MONTHS && (
          <Button
            size="small"
            variant="outlined"
            color="primary"
            onClick={() => setIsTableExpanded(!isTableExpanded)}
            startIcon={isTableExpanded ? <ExpandLess sx={{ fontSize: 18 }} /> : <ExpandMore sx={{ fontSize: 18 }} />}
            sx={{
              mt: 0.75,
              py: 0.35,
              minHeight: 28,
              fontSize: '0.75rem',
              fontWeight: 700,
              textTransform: 'none',
              flexShrink: 0,
              borderRadius: 1.5,
              borderColor: 'divider',
              bgcolor: isDark ? 'background.paper' : 'grey.50',
              '&:hover': {
                bgcolor: 'action.hover',
                borderColor: 'primary.main'
              }
            }}
          >
            {isTableExpanded
              ? `Jadvalni qisqartirish (5 ta oy)`
              : `To‘liq DHJ jadvalini ko‘rish (${allActiveRows.length} ta oy)`}
          </Button>
        )}
      </Box>

      {/* 4. Pastki Tugmalar */}
      {submitDisabledReason && !isSubmitDisabledTransient && (
        <Alert
          severity={ariza?.status === 'bekor qilindi' ? 'error' : 'warning'}
          sx={{ flexShrink: 0, py: 0.25, px: 1.25, fontSize: '0.8rem', '& .MuiAlert-message': { py: 0.25 } }}
        >
          {submitDisabledReason}
        </Alert>
      )}
      <Stack direction="row" spacing={1} sx={{ flexShrink: 0, pt: 0.5 }}>
        <Tooltip title={submitDisabledReason || ''} arrow>
          <span style={{ flex: 1, display: 'flex' }}>
            <Button
              id="tour-import-confirm-action"
              startIcon={arizaLoading ? <CircularProgress size={16} color="inherit" /> : <UploadFileOutlined />}
              sx={{ flex: 1, py: 1 }}
              variant="contained"
              color="primary"
              onClick={handlePrimaryButtonClick}
              disabled={isSubmitDisabled}
            >
              {arizaLoading ? t("DHJ yuklanmoqda...") : t('buttons.submitEntry')}
            </Button>
          </span>
        </Tooltip>
        <Button startIcon={<Close />} sx={{ flex: 0.5, py: 1 }} variant="contained" color="error" disabled={isLoading} onClick={onCancelAriza}>
          {t('buttons.cancel')}
        </Button>
        <Button sx={{ flex: 0.2, py: 1 }} variant="contained" color="secondary" disabled={isLoading} onClick={handleDeleteButtonClick}>
          <Delete />
        </Button>
      </Stack>
    </Box>
  );
}
