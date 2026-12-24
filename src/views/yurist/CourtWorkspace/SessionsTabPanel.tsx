import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, Chip, Grid, IconButton, MenuItem, Stack, TextField, Tooltip, Typography } from '@mui/material';
import {
  Add as AddIcon,
  AttachFile as AttachIcon,
  FolderOpenOutlined as DossierIcon,
  GavelOutlined as EmptyCourtIcon,
  RefreshOutlined as RefreshIcon,
  VerifiedUserOutlined as VerifiedIcon,
  WarningAmberOutlined as PendingVerifyIcon
} from '@mui/icons-material';
import dayjs from 'dayjs';
import {
  COURT_SESSION_STATUSES,
  COURT_STATUS_META,
  CourtSessionItem,
  MONO_FONT,
  formatUzs,
  listCourtSessionsApi
} from 'services/courtPostalTarget.service';
import CreateCourtSessionModal from '../CourtSessions/CreateCourtSessionModal';
import CourtSessionDrawer from '../CourtSessions/CourtSessionDrawer';
import CleanDataTable, { CleanColumn } from './CleanDataTable';
import type { OpenSessionIntent } from './types';

interface SessionsTabPanelProps {
  openIntent?: OpenSessionIntent | null;
  onConsumeIntent?: () => void;
  onCountChange?: (count: number) => void;
}

export default function SessionsTabPanel({ openIntent, onConsumeIntent, onCountChange }: SessionsTabPanelProps) {
  const [statusFilter, setStatusFilter] = useState('');
  const [accountNumberFilter, setAccountNumberFilter] = useState('');
  const [abonentIdFilter, setAbonentIdFilter] = useState('');

  const [rows, setRows] = useState<CourtSessionItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [loading, setLoading] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const [createOpen, setCreateOpen] = useState(false);
  const [initialCreateParams, setInitialCreateParams] = useState<OpenSessionIntent>({});
  const [activeSession, setActiveSession] = useState<CourtSessionItem | null>(null);
  const onCountChangeRef = useRef(onCountChange);
  onCountChangeRef.current = onCountChange;

  useEffect(() => {
    if (openIntent?.abonentId || openIntent?.accountNumber || openIntent?.targetId) {
      setInitialCreateParams(openIntent);
      setCreateOpen(true);
      onConsumeIntent?.();
    }
  }, [openIntent, onConsumeIntent]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listCourtSessionsApi({
        page: page + 1,
        limit: rowsPerPage,
        ...(statusFilter && { status: statusFilter }),
        ...(accountNumberFilter.trim() && { accountNumber: accountNumberFilter.trim() }),
        ...(abonentIdFilter.trim() && { abonentId: abonentIdFilter.trim() })
      });
      setRows(res.data || []);
      const count = res.meta?.total ?? 0;
      setTotal(count);
      if (!statusFilter && !accountNumberFilter.trim() && !abonentIdFilter.trim()) {
        onCountChangeRef.current?.(count);
      }
    } catch {
      setRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, rowsPerPage, statusFilter, accountNumberFilter, abonentIdFilter]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshTick]);

  const handleRefresh = () => setRefreshTick((t) => t + 1);

  const columns = useMemo<CleanColumn<CourtSessionItem>[]>(
    () => [
      {
        id: 'abonent',
        label: 'Hisob raqami / ID',
        minWidth: 165,
        render: (row) => (
          <Stack spacing={0.25}>
            <Typography variant="body2" sx={{ fontFamily: MONO_FONT, fontWeight: 700, color: 'primary.main' }}>
              {row.accountNumber}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontFamily: MONO_FONT }}>
              ID: {row.abonentId}
            </Typography>
          </Stack>
        )
      },
      {
        id: 'status',
        label: 'Bosqich',
        minWidth: 215,
        render: (row) => {
          const meta = COURT_STATUS_META[row.status] || COURT_STATUS_META.DRAFT;
          return <Chip size="small" label={meta.label} color={meta.color} variant={row.status === 'COMPLETED' ? 'filled' : 'outlined'} />;
        }
      },
      {
        id: 'debt',
        label: 'Qarzdorlik (sud payti)',
        align: 'right',
        minWidth: 165,
        render: (row) => (
          <Typography variant="body2" sx={{ fontFamily: MONO_FONT, fontWeight: 700, whiteSpace: 'nowrap' }}>
            {formatUzs(row.debtAmountAtFiling)}
          </Typography>
        )
      },
      {
        id: 'verification',
        label: 'Dalolatnoma',
        minWidth: 150,
        render: (row) => {
          const dv = row.debtVerification;
          if (dv?.isVerified) {
            return <Chip size="small" icon={<VerifiedIcon />} label="Tasdiqlangan" color="success" variant="outlined" />;
          }
          if (dv?.isRequired) {
            return <Chip size="small" icon={<PendingVerifyIcon />} label="Talab etiladi" color="warning" variant="outlined" />;
          }
          return (
            <Typography variant="caption" color="text.secondary">
              Ixtiyoriy
            </Typography>
          );
        }
      },
      {
        id: 'warning',
        label: 'Ogohlantirish xati',
        minWidth: 150,
        render: (row) => (
          <Typography variant="caption" sx={{ fontFamily: MONO_FONT }} color={row.warningLetterNumber ? 'text.primary' : 'text.secondary'}>
            {row.warningLetterNumber || '—'}
          </Typography>
        )
      },
      {
        id: 'docs',
        label: 'Hujjatlar',
        minWidth: 105,
        render: (row) => <Chip size="small" icon={<AttachIcon />} label={`${row.courtDocuments?.length || 0} ta`} variant="outlined" />
      },
      {
        id: 'case',
        label: 'Sud ish raqami',
        minWidth: 145,
        render: (row) => (
          <Typography variant="caption" sx={{ fontFamily: MONO_FONT }} color={row.courtCaseNumber ? 'text.primary' : 'text.secondary'}>
            {row.courtCaseNumber || '—'}
          </Typography>
        )
      },
      {
        id: 'createdAt',
        label: 'Sana',
        minWidth: 110,
        render: (row) => (
          <Typography variant="caption" sx={{ fontFamily: MONO_FONT }}>
            {row.createdAt ? dayjs(row.createdAt).format('DD.MM.YYYY') : '—'}
          </Typography>
        )
      },
      {
        id: 'actions',
        label: 'Dosye',
        align: 'right',
        minWidth: 120,
        render: (row) => (
          <Button
            size="small"
            variant="outlined"
            startIcon={<DossierIcon fontSize="small" />}
            onClick={(e) => {
              e.stopPropagation();
              setActiveSession(row);
            }}
            sx={{ textTransform: 'none', fontSize: '0.76rem', px: 1.25, whiteSpace: 'nowrap' }}
          >
            Ochish
          </Button>
        )
      }
    ],
    []
  );

  return (
    <Stack spacing={2.5}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="body2" color="text.secondary">
          90 kunlik rasmiy cheklov nazorati, bosqichma-bosqich sudga tayyorlash va parallel hujjatlar dosyesi
        </Typography>

        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Tooltip title="Ro‘yxatni yangilash">
            <IconButton onClick={handleRefresh} size="small">
              <RefreshIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => {
              setInitialCreateParams({});
              setCreateOpen(true);
            }}
            sx={{ textTransform: 'none', fontWeight: 600, whiteSpace: 'nowrap' }}
          >
            Yangi sessiya ochish
          </Button>
        </Stack>
      </Stack>

      <Grid container spacing={1.5}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <TextField
            select
            fullWidth
            size="small"
            label="Bosqich bo‘yicha filtr"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(0);
            }}
          >
            <MenuItem value="">Barcha bosqichlar</MenuItem>
            {COURT_SESSION_STATUSES.map((st) => (
              <MenuItem key={st} value={st}>
                {COURT_STATUS_META[st].label}
              </MenuItem>
            ))}
          </TextField>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <TextField
            fullWidth
            size="small"
            label="Shaxsiy hisob raqami"
            placeholder="Masalan: 1144005001"
            value={accountNumberFilter}
            onChange={(e) => {
              setAccountNumberFilter(e.target.value);
              setPage(0);
            }}
            slotProps={{ input: { sx: { fontFamily: MONO_FONT } } }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <TextField
            fullWidth
            size="small"
            type="number"
            label="Abonent ID"
            placeholder="Masalan: 5001"
            value={abonentIdFilter}
            onChange={(e) => {
              setAbonentIdFilter(e.target.value);
              setPage(0);
            }}
            slotProps={{ input: { sx: { fontFamily: MONO_FONT } } }}
          />
        </Grid>
      </Grid>

      <CleanDataTable
        columns={columns}
        rows={rows}
        loading={loading}
        total={total}
        page={page}
        rowsPerPage={rowsPerPage}
        onPageChange={setPage}
        onRowsPerPageChange={setRowsPerPage}
        onRowClick={(row) => setActiveSession(row)}
        emptyIcon={<EmptyCourtIcon />}
        emptyTitle="Hozircha sud sessiyalari ochilmagan"
        emptyDescription="Pilot sinovi uchun abonentni qo‘lda tanlab birinchi sud sessiyasini oching. Tizim 90 kunlik cheklovni avtomatik tekshiradi."
        emptyActionLabel="+ Yangi sessiya ochish"
        onEmptyAction={() => {
          setInitialCreateParams({});
          setCreateOpen(true);
        }}
      />

      <CreateCourtSessionModal
        open={createOpen}
        initialParams={initialCreateParams}
        onClose={() => setCreateOpen(false)}
        onCreated={handleRefresh}
      />

      <CourtSessionDrawer
        session={activeSession}
        onClose={() => setActiveSession(null)}
        onUpdated={(updated) => {
          setActiveSession(updated);
          handleRefresh();
        }}
      />
    </Stack>
  );
}
