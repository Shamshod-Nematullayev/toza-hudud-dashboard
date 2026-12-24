import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Grid,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
  alpha,
  useTheme
} from '@mui/material';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import {
  Add as AddIcon,
  AssignmentTurnedInOutlined as VerifyIcon,
  GavelOutlined as GavelIcon,
  OpenInNewOutlined as OpenDocIcon,
  PictureAsPdfOutlined as PdfIcon,
  QrCodeScanner as QrIcon,
  RefreshOutlined as RefreshIcon
} from '@mui/icons-material';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import MainCard from 'ui-component/cards/MainCard';
import { FetchParams, useServerDataGrid } from 'hooks/useServerDataGrid';
import {
  InspectorAssigneeOption,
  MONO_FONT,
  TARGET_VERIFICATION_META,
  TargetItem,
  TargetSource,
  TargetVerificationStatus,
  downloadTargetActPdf,
  formatUzs,
  listAdminAssignedTargets,
  listInspectorTargets,
  listInspectorsForAssignment,
  openStoredDocument
} from 'services/courtPostalTarget.service';
import { CreateAdminTargetModal, QuickQrVerifyModal, VerifyTargetRowModal } from './TargetModals';

export default function TargetAssignmentsPage() {
  const theme = useTheme();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<TargetSource>('ADMIN_ASSIGNED');
  const [accountNumber, setAccountNumber] = useState('');
  const [verificationStatus, setVerificationStatus] = useState<string>('');
  const [inspectorFilter, setInspectorFilter] = useState<string>('');
  const [refreshTick, setRefreshTick] = useState(0);

  const [inspectors, setInspectors] = useState<InspectorAssigneeOption[]>([]);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [quickQrOpen, setQuickQrOpen] = useState(false);
  const [verifyRow, setVerifyRow] = useState<TargetItem | null>(null);

  useEffect(() => {
    listInspectorsForAssignment()
      .then(setInspectors)
      .catch(() => setInspectors([]));
  }, []);

  const filters = useMemo(
    () => ({
      tab: activeTab,
      accountNumber: accountNumber.trim() || undefined,
      verificationStatus: verificationStatus || undefined,
      inspectorFilter: inspectorFilter || undefined,
      refreshTick
    }),
    [activeTab, accountNumber, verificationStatus, inspectorFilter, refreshTick]
  );

  const fetchTargets = useCallback(async ({ page, limit, filters: f, signal }: FetchParams) => {
    const queryParams: Record<string, any> = {
      page,
      limit,
      ...(f?.accountNumber && { accountNumber: f.accountNumber }),
      ...(f?.verificationStatus && { verificationStatus: f.verificationStatus })
    };

    if (f?.tab === 'ADMIN_ASSIGNED') {
      if (f?.inspectorFilter) queryParams.assignedTo = f.inspectorFilter;
      return listAdminAssignedTargets(queryParams, signal);
    }

    if (f?.inspectorFilter) queryParams.inspector_id = f.inspectorFilter;
    return listInspectorTargets(queryParams, signal);
  }, []);

  const { dataGridProps } = useServerDataGrid<TargetItem>(fetchTargets, [], 20, filters);

  const handleDownloadPdf = async (row: TargetItem) => {
    setDownloadingId(row._id);
    try {
      await downloadTargetActPdf(row._id, row.accountNumber);
      toast.success('QR-kodli dalolatnoma blanki yuklab olindi');
    } catch {
      toast.error('PDF blankni yuklab olishda xatolik yuz berdi');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleRefresh = () => setRefreshTick((t) => t + 1);

  const columns = useMemo<GridColDef<TargetItem>[]>(() => {
    const baseCols: GridColDef<TargetItem>[] = [
      {
        field: 'accountNumber',
        headerName: 'Hisob raqami',
        width: 145,
        renderCell: ({ row }) => (
          <Stack sx={{ justifyContent: 'center', height: '100%' }}>
            <Typography variant="body2" sx={{ fontFamily: MONO_FONT, fontWeight: 700, color: 'primary.main' }}>
              {row.accountNumber}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontFamily: MONO_FONT, lineHeight: 1.1 }}>
              ID: {row.abonent_id}
            </Typography>
          </Stack>
        )
      },
      {
        field: 'fullName',
        headerName: 'Abonent va hudud',
        flex: 1,
        minWidth: 210,
        renderCell: ({ row }) => (
          <Stack sx={{ justifyContent: 'center', height: '100%' }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
              {row.fullName || '—'}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              {row.mahallaName || (row.mahalla_id ? `MFY #${row.mahalla_id}` : 'Mahalla ko‘rsatilmagan')}
            </Typography>
          </Stack>
        )
      },
      {
        field: 'kSaldo',
        headerName: 'Qarzdorlik',
        width: 145,
        renderCell: ({ row }) => (
          <Typography variant="body2" sx={{ fontFamily: MONO_FONT, fontWeight: 600 }}>
            {formatUzs(row.kSaldo)}
          </Typography>
        )
      },
      {
        field: 'inspector_name',
        headerName: 'Nazoratchi',
        width: 175,
        renderCell: ({ row }) => (
          <Typography variant="body2" noWrap>
            {row.inspector_name || (row.inspector_id ? `#${row.inspector_id}` : 'Biriktirilmagan')}
          </Typography>
        )
      },
      {
        field: 'verificationStatus',
        headerName: 'Tekshiruv holati',
        width: 175,
        renderCell: ({ row }) => {
          const statusKey: TargetVerificationStatus = row.verificationStatus || 'DRAFT';
          const meta = TARGET_VERIFICATION_META[statusKey] || TARGET_VERIFICATION_META.DRAFT;
          return <Chip size="small" label={meta.label} color={meta.color} variant={statusKey === 'VERIFIED' ? 'filled' : 'outlined'} />;
        }
      },
      {
        field: 'taskNote',
        headerName: 'Topshiriq / Izoh',
        flex: 0.9,
        minWidth: 180,
        renderCell: ({ row }) => (
          <Tooltip title={row.taskNote || ''}>
            <Typography variant="caption" color="text.secondary" noWrap>
              {row.taskNote || '—'}
            </Typography>
          </Tooltip>
        )
      },
      {
        field: 'createdAt',
        headerName: 'Sana',
        width: 125,
        renderCell: ({ row }) => (
          <Stack sx={{ justifyContent: 'center', height: '100%' }}>
            <Typography variant="caption" sx={{ fontFamily: MONO_FONT }}>
              {row.createdAt ? dayjs(row.createdAt).format('DD.MM.YYYY') : '—'}
            </Typography>
            {row.verifiedAt && (
              <Typography variant="caption" color="success.main" sx={{ fontFamily: MONO_FONT, fontSize: '0.68rem' }}>
                ✓ {dayjs(row.verifiedAt).format('DD.MM.YYYY')}
              </Typography>
            )}
          </Stack>
        )
      }
    ];

    if (activeTab === 'ADMIN_ASSIGNED') {
      baseCols.push({
        field: 'actions',
        headerName: 'Amallar',
        width: 310,
        sortable: false,
        filterable: false,
        renderCell: ({ row }) => (
          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
            <Button
              size="small"
              variant="outlined"
              startIcon={<PdfIcon fontSize="small" />}
              disabled={downloadingId === row._id}
              onClick={() => handleDownloadPdf(row)}
              sx={{ textTransform: 'none', fontSize: '0.76rem', px: 1 }}
            >
              QR PDF
            </Button>

            <Button
              size="small"
              variant={row.verificationStatus === 'VERIFIED' ? 'outlined' : 'contained'}
              color={row.verificationStatus === 'VERIFIED' ? 'success' : 'primary'}
              startIcon={<VerifyIcon fontSize="small" />}
              onClick={() => setVerifyRow(row)}
              sx={{ textTransform: 'none', fontSize: '0.76rem', px: 1.1 }}
            >
              {row.verificationStatus === 'VERIFIED' ? 'Qayta ko‘rish' : 'Tasdiqlash'}
            </Button>

            {row.actDocumentUrl && (
              <Tooltip title="Imzolangan dalolatnoma faylini ochish">
                <IconButton
                  size="small"
                  color="info"
                  onClick={() => openStoredDocument(row.actDocumentUrl!, `signed_act_${row.accountNumber}.pdf`)}
                >
                  <OpenDocIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}

            <Tooltip title="Ushbu abonent bo‘yicha Sud sessiyasi ochish">
              <IconButton
                size="small"
                color="secondary"
                onClick={() =>
                  navigate(
                    `/yurist/court-sessions?create=1&targetId=${row._id}&abonentId=${row.abonent_id}&accountNumber=${encodeURIComponent(
                      row.accountNumber
                    )}&debtAmount=${row.kSaldo || ''}`
                  )
                }
              >
                <GavelIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        )
      });
    } else {
      baseCols.push({
        field: 'actions',
        headerName: 'Amallar',
        width: 175,
        sortable: false,
        filterable: false,
        renderCell: ({ row }) => (
          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
            <Button
              size="small"
              variant="outlined"
              startIcon={<VerifyIcon fontSize="small" />}
              onClick={() => setVerifyRow(row)}
              sx={{ textTransform: 'none', fontSize: '0.76rem' }}
            >
              Tasdiqlash
            </Button>
            {row.actDocumentUrl && (
              <Tooltip title="Yuklangan dalolatnomani ochish">
                <IconButton size="small" color="info" onClick={() => openStoredDocument(row.actDocumentUrl!)}>
                  <OpenDocIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
          </Stack>
        )
      });
    }

    return baseCols;
  }, [activeTab, downloadingId, navigate]);

  return (
    <MainCard
      border
      title={
        <Box>
          <Typography variant="h3" sx={{ fontWeight: 700, letterSpacing: '-0.015em' }}>
            Dalolatnoma topshiriqlari (Target)
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Qarzdorlik haqqoniyligini joyida o‘rganish topshiriqlari va QR-kodli dalolatnoma tasdig‘i
          </Typography>
        </Box>
      }
      secondary={
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <Tooltip title="Yangilash">
            <IconButton onClick={handleRefresh} size="small">
              <RefreshIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Button
            variant="outlined"
            color="success"
            startIcon={<QrIcon />}
            onClick={() => setQuickQrOpen(true)}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            QR orqali tezkor tasdiqlash
          </Button>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setCreateOpen(true)}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            Admin topshirig‘i yaratish
          </Button>
        </Stack>
      }
    >
      <Stack spacing={2}>
        {/* 2 ta alohida tab: Admin topshiriqlari vs Inspektor targetlari */}
        <Paper
          variant="outlined"
          sx={{
            px: 1.5,
            borderRadius: 2,
            bgcolor: alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.06 : 0.02)
          }}
        >
          <Tabs
            value={activeTab}
            onChange={(_, nextVal: TargetSource) => {
              setActiveTab(nextVal);
              setInspectorFilter('');
            }}
            sx={{
              minHeight: 46,
              '& .MuiTab-root': { minHeight: 46, textTransform: 'none', fontWeight: 600 }
            }}
          >
            <Tab value="ADMIN_ASSIGNED" label="Admin topshiriqlari (ADMIN_ASSIGNED)" />
            <Tab value="INSPECTOR" label="Inspektor targetlari (INSPECTOR)" />
          </Tabs>
        </Paper>

        {/* Filtrlar paneli */}
        <Grid container spacing={1.5} sx={{ alignItems: 'center' }}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              fullWidth
              size="small"
              label="Shaxsiy hisob raqami bo‘yicha qidirish"
              placeholder="Masalan: 1144009001"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              slotProps={{ input: { sx: { fontFamily: MONO_FONT } } }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Tekshiruv holati (verificationStatus)"
              value={verificationStatus}
              onChange={(e) => setVerificationStatus(e.target.value)}
            >
              <MenuItem value="">Barcha holatlar</MenuItem>
              <MenuItem value="DRAFT">Qoralama (DRAFT)</MenuItem>
              <MenuItem value="ASSIGNED">Biriktirilgan (ASSIGNED)</MenuItem>
              <MenuItem value="VERIFIED">Tasdiqlangan (VERIFIED)</MenuItem>
              <MenuItem value="REJECTED">Rad etilgan (REJECTED)</MenuItem>
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Nazoratchi bo‘yicha"
              value={inspectorFilter}
              onChange={(e) => setInspectorFilter(e.target.value)}
            >
              <MenuItem value="">Barcha nazoratchilar</MenuItem>
              {inspectors.map((ins) => (
                <MenuItem key={ins._id} value={activeTab === 'ADMIN_ASSIGNED' ? ins._id : String(ins.id)}>
                  {ins.name} (#{ins.id})
                </MenuItem>
              ))}
            </TextField>
          </Grid>
        </Grid>

        {/* Jadval */}
        <Box sx={{ width: '100%', minHeight: 460 }}>
          <DataGrid
            {...dataGridProps}
            columns={columns}
            rowHeight={58}
            disableRowSelectionOnClick
            pageSizeOptions={[10, 20, 50]}
            sx={{
              borderRadius: 2,
              borderColor: 'divider',
              '& .MuiDataGrid-columnHeaders': {
                bgcolor: theme.palette.mode === 'dark' ? alpha(theme.palette.common.white, 0.03) : alpha(theme.palette.primary.main, 0.03),
                fontWeight: 700
              }
            }}
          />
        </Box>
      </Stack>

      <CreateAdminTargetModal open={createOpen} onClose={() => setCreateOpen(false)} onSuccess={handleRefresh} inspectors={inspectors} />

      <VerifyTargetRowModal target={verifyRow} onClose={() => setVerifyRow(null)} onSuccess={handleRefresh} />

      <QuickQrVerifyModal open={quickQrOpen} onClose={() => setQuickQrOpen(false)} onSuccess={handleRefresh} />
    </MainCard>
  );
}
