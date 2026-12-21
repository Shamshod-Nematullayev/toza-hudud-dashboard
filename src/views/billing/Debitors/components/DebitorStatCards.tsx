import React from 'react';
import { Alert, Box, Chip, IconButton, Skeleton, Stack, Tooltip, Typography } from '@mui/material';
import { RefreshOutlined, SmsOutlined } from '@mui/icons-material';
import { fmt, fmtMoney, SmsBalance, Stat } from '../constants';

export function SmsBanner({ bal, loading, onRefresh }: { bal: SmsBalance | null; loading: boolean; onRefresh: () => void }) {
  if (!bal && loading) return <Skeleton variant="rounded" height={36} />;
  if (!bal) return null;

  const isEmpty = bal.amount <= 10000;
  const isLow = !isEmpty && bal.amount < 200_000;
  const sev = isEmpty ? 'error' : isLow ? 'warning' : 'success';

  return (
    <Alert
      severity={sev}
      icon={<SmsOutlined fontSize="small" />}
      action={
        <Tooltip title="SMS balansini yangilash">
          <IconButton size="small" onClick={onRefresh} disabled={loading} color="inherit" sx={{ mr: 0.5 }}>
            <RefreshOutlined fontSize="small" />
          </IconButton>
        </Tooltip>
      }
      sx={{ py: 0.5, alignItems: 'center' }}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
        <span>
          SMS balans: <strong>{fmtMoney(bal.amount)}</strong>
        </span>
        {bal.amount > 0 && <Chip size="small" label={`~${bal.estimatedMessages} xabar`} color={sev} variant="outlined" sx={{ fontSize: 11 }} />}
        {isEmpty && (
          <Typography variant="caption" color="error.main">
            — Muammolarni aniqlash jarayonini ishga tushirish uchun avval balansingizni to&apos;ldiring.
          </Typography>
        )}
        {isLow && (
          <Typography variant="caption" color="warning.main">
            — Balans kam! To&apos;ldirishni tavsiya etamiz.
          </Typography>
        )}
      </Stack>
    </Alert>
  );
}

type Tone = 'amber' | 'indigo' | 'red' | 'emerald';

const TONE_MAP: Record<Tone, { bgDark: string; bgLight: string; bdDark: string; bdLight: string; textDark: string; textLight: string }> = {
  amber: {
    bgDark: 'rgba(251, 191, 36, 0.12)',
    bgLight: 'rgba(245, 158, 11, 0.12)',
    bdDark: 'rgba(251, 191, 36, 0.35)',
    bdLight: 'rgba(217, 119, 6, 0.4)',
    textDark: '#FBBF24',
    textLight: '#B45309'
  },
  indigo: {
    bgDark: 'rgba(129, 140, 248, 0.12)',
    bgLight: 'rgba(79, 70, 229, 0.08)',
    bdDark: 'rgba(129, 140, 248, 0.35)',
    bdLight: 'rgba(79, 70, 229, 0.3)',
    textDark: '#818CF8',
    textLight: '#4F46E5'
  },
  red: {
    bgDark: 'rgba(248, 113, 113, 0.12)',
    bgLight: 'rgba(239, 68, 68, 0.1)',
    bdDark: 'rgba(248, 113, 113, 0.35)',
    bdLight: 'rgba(220, 38, 38, 0.35)',
    textDark: '#F87171',
    textLight: '#B91C1C'
  },
  emerald: {
    bgDark: 'rgba(52, 211, 153, 0.12)',
    bgLight: 'rgba(16, 185, 129, 0.12)',
    bdDark: 'rgba(52, 211, 153, 0.35)',
    bdLight: 'rgba(5, 150, 105, 0.35)',
    textDark: '#34D399',
    textLight: '#047857'
  }
};

function SubStatRow({ label, count, tone, onClick }: { label: string; count: number; tone: Tone; onClick: () => void }) {
  const c = TONE_MAP[tone];
  return (
    <Box
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        bgcolor: (t) => (t.palette.mode === 'dark' ? c.bgDark : c.bgLight),
        border: '1px solid',
        borderColor: (t) => (t.palette.mode === 'dark' ? c.bdDark : c.bdLight),
        px: 0.8,
        py: 0.28,
        borderRadius: 1,
        cursor: 'pointer',
        transition: 'all 0.15s',
        '&:hover': { opacity: 0.88 }
      }}
    >
      <Typography variant="caption" sx={{ fontSize: 11, fontWeight: 600, color: 'text.primary' }}>
        {label}
      </Typography>
      <Typography variant="caption" sx={{ fontSize: 11, fontWeight: 700, color: (t) => (t.palette.mode === 'dark' ? c.textDark : c.textLight) }}>
        {fmt(count)} ta
      </Typography>
    </Box>
  );
}

export function StatCard({
  label,
  value,
  valueColor,
  onClick
}: {
  label: string;
  value: Stat;
  valueColor?: string | ((theme: any) => string);
  onClick?: () => void;
}) {
  return (
    <Box
      onClick={onClick}
      sx={{
        flex: 1,
        flexShrink: { xs: 0, md: 1 },
        bgcolor: 'background.default',
        borderRadius: 2,
        p: 1.5,
        minWidth: { xs: 155, md: 120 },
        minHeight: 112,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        cursor: onClick ? 'pointer' : 'default',
        border: '1px solid',
        borderColor: 'divider',
        transition: 'all 0.2s',
        '&:hover': onClick
          ? {
              borderColor: 'primary.main',
              bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.02)'),
              transform: 'translateY(-1px)'
            }
          : {}
      }}
    >
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block' }} noWrap>
        {label}
      </Typography>
      <Box>
        <Typography variant="h5" sx={{ fontWeight: 700, color: valueColor || 'text.primary', lineHeight: 1.2 }}>
          {fmt(value.count)} ta
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ fontSize: 11, mt: 0.3, display: 'block' }}>
          {fmtMoney(value.summ)}
        </Typography>
      </Box>
    </Box>
  );
}

export function PhoneStatCard({
  notFound,
  checking,
  newPhones,
  onFilter
}: {
  notFound: Stat;
  checking: Stat;
  newPhones: Stat;
  onFilter: (phoneStatusList?: string[]) => void;
}) {
  const totalCount = (notFound?.count || 0) + (checking?.count || 0) + (newPhones?.count || 0);
  const totalSumm = (notFound?.summ || 0) + (checking?.summ || 0) + (newPhones?.summ || 0);

  return (
    <Box
      sx={{
        flex: 1.35,
        flexShrink: { xs: 0, md: 1 },
        bgcolor: 'background.default',
        borderRadius: 2,
        p: 1.5,
        minWidth: { xs: 235, md: 190 },
        minHeight: 112,
        border: '1px solid',
        borderColor: (t) => (t.palette.mode === 'dark' ? 'rgba(248, 113, 113, 0.4)' : 'rgba(220, 38, 38, 0.35)'),
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        transition: 'all 0.2s'
      }}
    >
      <Box sx={{ cursor: 'pointer' }} onClick={() => onFilter(['not_found', 'checking', 'new'])}>
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block' }} noWrap>
          📞 Telefon topilmadi / kutilmoqda
        </Typography>
        <Stack direction="row" spacing={0.8} sx={{ alignItems: 'baseline', mt: 0.2 }}>
          <Typography variant="h5" sx={{ fontWeight: 700, color: (t) => (t.palette.mode === 'dark' ? '#F87171' : '#B91C1C'), lineHeight: 1.2 }}>
            {fmt(totalCount)} ta
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: 11 }}>
            ({fmtMoney(totalSumm)})
          </Typography>
        </Stack>
      </Box>

      <Stack spacing={0.4} sx={{ mt: 0.8 }}>
        <SubStatRow label="🔍 Tekshirilmoqda (SMS):" count={checking?.count || 0} tone="amber" onClick={() => onFilter(['checking'])} />
        <SubStatRow label="📱 Yangi (tekshirilmagan):" count={newPhones?.count || 0} tone="indigo" onClick={() => onFilter(['new'])} />
        <SubStatRow label="❌ Raqam aniq yo'q:" count={notFound?.count || 0} tone="red" onClick={() => onFilter(['not_found'])} />
      </Stack>
    </Box>
  );
}

export function HetSyncStatCard({
  total,
  confirmed,
  unconfirmed,
  onFilter
}: {
  total: Stat;
  confirmed: Stat;
  unconfirmed: Stat;
  onFilter: (hetAccountStatus?: string[]) => void;
}) {
  return (
    <Box
      sx={{
        flex: 1.35,
        flexShrink: { xs: 0, md: 1 },
        bgcolor: 'background.default',
        borderRadius: 2,
        p: 1.5,
        minWidth: { xs: 235, md: 190 },
        minHeight: 112,
        border: '1px solid',
        borderColor: (t) => (t.palette.mode === 'dark' ? 'rgba(251, 191, 36, 0.4)' : 'rgba(217, 119, 6, 0.35)'),
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        transition: 'all 0.2s'
      }}
    >
      <Box sx={{ cursor: 'pointer' }} onClick={() => onFilter()}>
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block' }} noWrap>
          🔄 HET sinxronlash kerak
        </Typography>
        <Stack direction="row" spacing={0.8} sx={{ alignItems: 'baseline', mt: 0.2 }}>
          <Typography variant="h5" sx={{ fontWeight: 700, color: (t) => (t.palette.mode === 'dark' ? '#FBBF24' : '#B45309'), lineHeight: 1.2 }}>
            {fmt(total.count)} ta
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: 11 }}>
            ({fmtMoney(total.summ)})
          </Typography>
        </Stack>
      </Box>

      <Stack spacing={0.5} sx={{ mt: 0.8 }}>
        <SubStatRow label="✅ ETK tasdiqlangan:" count={confirmed.count} tone="emerald" onClick={() => onFilter(['confirmed'])} />
        <SubStatRow label="⚠️ ETK noma'lum / yo'q:" count={unconfirmed.count} tone="red" onClick={() => onFilter(['not_found', 'new'])} />
      </Stack>
    </Box>
  );
}

export function ReadyToBlockStatCard({
  total,
  fullyConfirmed,
  needsHetSync,
  onFilter
}: {
  total: Stat;
  fullyConfirmed: Stat;
  needsHetSync: Stat;
  onFilter: (params?: { status?: string[]; phoneStatus?: string[]; hetAccountStatus?: string[] }) => void;
}) {
  return (
    <Box
      sx={{
        flex: 1.35,
        flexShrink: { xs: 0, md: 1 },
        bgcolor: 'background.default',
        borderRadius: 2,
        p: 1.5,
        minWidth: { xs: 235, md: 190 },
        minHeight: 112,
        border: '1px solid',
        borderColor: (t) => (t.palette.mode === 'dark' ? 'rgba(52, 211, 153, 0.4)' : 'rgba(5, 150, 105, 0.35)'),
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        transition: 'all 0.2s'
      }}
    >
      <Box sx={{ cursor: 'pointer' }} onClick={() => onFilter({ status: ['ready_to_block'] })}>
        <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block' }} noWrap>
          🔒 Bloklashga tayyor
        </Typography>
        <Stack direction="row" spacing={0.8} sx={{ alignItems: 'baseline', mt: 0.2 }}>
          <Typography variant="h5" sx={{ fontWeight: 700, color: (t) => (t.palette.mode === 'dark' ? '#34D399' : '#047857'), lineHeight: 1.2 }}>
            {fmt(total.count)} ta
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: 11 }}>
            ({fmtMoney(total.summ)})
          </Typography>
        </Stack>
      </Box>

      <Stack spacing={0.5} sx={{ mt: 0.8 }}>
        <SubStatRow
          label="⚡ 100% tasdiqlangan:"
          count={fullyConfirmed.count}
          tone="emerald"
          onClick={() => onFilter({ status: ['ready_to_block'], phoneStatus: ['confirmed'] })}
        />
        <SubStatRow
          label="🔄 HET tel sinxron:"
          count={needsHetSync.count}
          tone="amber"
          onClick={() => onFilter({ status: ['ready_to_block'], phoneStatus: ['needs_het_sync'] })}
        />
      </Stack>
    </Box>
  );
}
