import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Box, Button, Chip, Grid, IconButton, MenuItem, Stack, TextField, Tooltip, Typography, alpha, useTheme } from '@mui/material';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import {
  Add as AddIcon,
  AttachFile as AttachIcon,
  FolderOpenOutlined as DossierIcon,
  RefreshOutlined as RefreshIcon,
  VerifiedUserOutlined as VerifiedIcon,
  WarningAmberOutlined as PendingVerifyIcon
} from '@mui/icons-material';
import dayjs from 'dayjs';
import { useSearchParams } from 'react-router-dom';
import MainCard from 'ui-component/cards/MainCard';
import { FetchParams, useServerDataGrid } from 'hooks/useServerDataGrid';
import {
  COURT_SESSION_STATUSES,
  COURT_STATUS_META,
  CourtSessionItem,
  MONO_FONT,
  formatUzs,
  listCourtSessionsApi
} from 'services/courtPostalTarget.service';
import CreateCourtSessionModal from './CreateCourtSessionModal';
import CourtSessionDrawer from './CourtSessionDrawer';

export default function CourtSessionsPage() {
  const theme = useTheme();
  const [searchParams, setSearchParams] = useSearchParams();

  const [statusFilter, setStatusFilter] = useState<string>('');
  const [accountNumberFilter, setAccountNumberFilter] = useState<string>('');
  const [abonentIdFilter, setAbonentIdFilter] = useState<string>('');
  const [refreshTick, setRefreshTick] = useState(0);

  const [createOpen, setCreateOpen] = useState(false);
  const [initialCreateParams, setInitialCreateParams] = useState<{
    abonentId?: string;
    accountNumber?: string;
    debtAmount?: string;
    targetId?: string;
  }>({});
  const [activeSession, setActiveSession] = useState<CourtSessionItem | null>(null);

  useEffect(() => {
    if (searchParams.get('create') === '1') {
      setInitialCreateParams({
        abonentId: searchParams.get('abonentId') || undefined,
        accountNumber: searchParams.get('accountNumber') || undefined,
        debtAmount: searchParams.get('debtAmount') || undefined,
        targetId: searchParams.get('targetId') || undefined
      });
      setCreateOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('create');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const filters = useMemo(
    () => ({
      status: statusFilter || undefined,
      accountNumber: accountNumberFilter.trim() || undefined,
      abonentId: abonentIdFilter.trim() || undefined,
      refreshTick
    }),
    [statusFilter, accountNumberFilter, abonentIdFilter, refreshTick]
  );

  const fetchSessions = useCallback(async ({ page, limit, filters: f, signal }: FetchParams) => {
    return listCourtSessionsApi(
      {
        page,
        limit,
        ...(f?.status && { status: f.status }),
        ...(f?.accountNumber && { accountNumber: f.accountNumber }),
        ...(f?.abonentId && { abonentId: f.abonentId })
      },
      signal
    );
  }, []);

  const { dataGridProps } = useServerDataGrid<CourtSessionItem>(fetchSessions, [], 20, filters);

  const handleRefresh = () => setRefreshTick((t) => t + 1);

  const columns = useMemo<GridColDef<CourtSessionItem>[]>(
    () => [
      {
        field: 'accountNumber',
        headerName: 'Hisob raqami / ID',
        width: 155,
        renderCell: ({ row }) => (
          <Stack sx={{ justifyContent: 'center', height: '100%' }}>
            <Typography variant="body2" sx={{ fontFamily: MONO_FONT, fontWeight: 700, color: 'primary.main' }}>
              {row.accountNumber}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontFamily: MONO_FONT, lineHeight: 1.1 }}>
              Abonent ID: {row.abonentId}
            </Typography>
          </Stack>
        )
      },
      {
        field: 'status',
        headerName: 'Bosqich (Status)',
        width: 225,
        renderCell: ({ row }) => {
          const meta = COURT_STATUS_META[row.status] || COURT_STATUS_META.DRAFT;
          return <Chip size="small" label={meta.label} color={meta.color} variant={row.status === 'COMPLETED' ? 'filled' : 'outlined'} />;
        }
      },
      {
        field: 'debtAmountAtFiling',
        headerName: 'Qarzdorlik snapshot’i',
        width: 170,
        renderCell: ({ row }) => (
          <Typography variant="body2" sx={{ fontFamily: MONO_FONT, fontWeight: 700 }}>
            {formatUzs(row.debtAmountAtFiling)}
          </Typography>
        )
      },
      {
        field: 'debtVerification',
        headerName: 'Dalolatnoma',
        width: 165,
        sortable: false,
        renderCell: ({ row }) => {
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
        field: 'warningLetterNumber',
        headerName: 'Ogohlantirish xati',
        width: 155,
        renderCell: ({ row }) => (
          <Typography variant="caption" sx={{ fontFamily: MONO_FONT }} color={row.warningLetterNumber ? 'text.primary' : 'text.secondary'}>
            {row.warningLetterNumber || '—'}
          </Typography>
        )
      },
      {
        field: 'courtDocuments',
        headerName: 'Hujjatlar',
        width: 120,
        sortable: false,
        renderCell: ({ row }) => (
          <Chip size="small" icon={<AttachIcon />} label={`${row.courtDocuments?.length || 0} ta`} variant="outlined" />
        )
      },
      {
        field: 'courtCaseNumber',
        headerName: 'Sud ish raqami',
        flex: 1,
        minWidth: 145,
        renderCell: ({ row }) => (
          <Typography variant="caption" sx={{ fontFamily: MONO_FONT }}>
            {row.courtCaseNumber || '—'}
          </Typography>
        )
      },
      {
        field: 'createdAt',
        headerName: 'Ochilgan sana',
        width: 130,
        renderCell: ({ row }) => (
          <Typography variant="caption" sx={{ fontFamily: MONO_FONT }}>
            {row.createdAt ? dayjs(row.createdAt).format('DD.MM.YYYY') : '—'}
          </Typography>
        )
      },
      {
        field: 'actions',
        headerName: 'Dosye',
        width: 135,
        sortable: false,
        filterable: false,
        renderCell: ({ row }) => (
          <Button
            size="small"
            variant="outlined"
            startIcon={<DossierIcon fontSize="small" />}
            onClick={() => setActiveSession(row)}
            sx={{ textTransform: 'none', fontSize: '0.78rem' }}
          >
            Tafsilotlar
          </Button>
        )
      }
    ],
    []
  );

  return (
    <MainCard
      border
      title={
        <Box>
          <Typography variant="h3" sx={{ fontWeight: 700, letterSpacing: '-0.015em' }}>
            Sudga chiqarish sessiyalari (CourtSessions)
          </Typography>
          <Typography variant="caption" color="text.secondary">
            90 kunlik rasmiy cheklov nazorati, bosqichma-bosqich sudga tayyorlash va parallel hujjatlar zahirasi
          </Typography>
        </Box>
      }
      secondary={
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Tooltip title="Yangilash">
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
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            Yangi sessiya ochish
          </Button>
        </Stack>
      }
    >
      <Stack spacing={2}>
        {/* Filtrlar */}
        <Grid container spacing={1.5} sx={{ alignItems: 'center' }}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Sud sessiyasi statusi"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <MenuItem value="">Barcha statuslar</MenuItem>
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
              label="Hisob raqami bo‘yicha"
              placeholder="Masalan: 1144005001"
              value={accountNumberFilter}
              onChange={(e) => setAccountNumberFilter(e.target.value)}
              slotProps={{ input: { sx: { fontFamily: MONO_FONT } } }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              fullWidth
              size="small"
              type="number"
              label="Abonent ID bo‘yicha"
              placeholder="Masalan: 5001"
              value={abonentIdFilter}
              onChange={(e) => setAbonentIdFilter(e.target.value)}
              slotProps={{ input: { sx: { fontFamily: MONO_FONT } } }}
            />
          </Grid>
        </Grid>

        {/* Ro'yxat jadvali */}
        <Box sx={{ width: '100%', minHeight: 470 }}>
          <DataGrid
            {...dataGridProps}
            columns={columns}
            rowHeight={58}
            disableRowSelectionOnClick
            onRowDoubleClick={(params) => setActiveSession(params.row)}
            pageSizeOptions={[10, 20, 50]}
            sx={{
              borderRadius: 2,
              borderColor: 'divider',
              '& .MuiDataGrid-row': { cursor: 'pointer' },
              '& .MuiDataGrid-columnHeaders': {
                bgcolor: theme.palette.mode === 'dark' ? alpha(theme.palette.common.white, 0.03) : alpha(theme.palette.primary.main, 0.03),
                fontWeight: 700
              }
            }}
          />
        </Box>
      </Stack>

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
    </MainCard>
  );
}
