import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Grid,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography
} from '@mui/material';
import {
  Add as AddIcon,
  AssignmentTurnedInOutlined as VerifyIcon,
  FactCheckOutlined as EmptyTargetIcon,
  GavelOutlined as GavelIcon,
  OpenInNewOutlined as OpenDocIcon,
  PictureAsPdfOutlined as PdfIcon,
  QrCodeScanner as QrIcon,
  RefreshOutlined as RefreshIcon
} from '@mui/icons-material';
import dayjs from 'dayjs';
import { toast } from 'react-toastify';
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
import { CreateAdminTargetModal, QuickQrVerifyModal, VerifyTargetRowModal } from '../TargetAssignments/TargetModals';
import CleanDataTable, { CleanColumn } from './CleanDataTable';
import CourtSurveysSection from './CourtSurveysSection';
import type { OpenSessionIntent } from './types';

type TargetsSubView = 'SURVEY' | TargetSource;

interface TargetsTabPanelProps {
  onOpenCourtSession: (intent: OpenSessionIntent) => void;
  onCountChange?: (count: number) => void;
}

export default function TargetsTabPanel({ onOpenCourtSession, onCountChange }: TargetsTabPanelProps) {
  const [subView, setSubView] = useState<TargetsSubView>('SURVEY');
  const sourceTab: TargetSource = subView === 'INSPECTOR' ? 'INSPECTOR' : 'ADMIN_ASSIGNED';
  const [accountNumber, setAccountNumber] = useState('');
  const [verificationStatus, setVerificationStatus] = useState('');
  const [inspectorFilter, setInspectorFilter] = useState('');

  const [rows, setRows] = useState<TargetItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [loading, setLoading] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const [inspectors, setInspectors] = useState<InspectorAssigneeOption[]>([]);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [quickQrOpen, setQuickQrOpen] = useState(false);
  const [verifyRow, setVerifyRow] = useState<TargetItem | null>(null);
  const onCountChangeRef = useRef(onCountChange);
  onCountChangeRef.current = onCountChange;

  useEffect(() => {
    listInspectorsForAssignment()
      .then(setInspectors)
      .catch(() => setInspectors([]));
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const queryParams: Record<string, any> = {
        page: page + 1,
        limit: rowsPerPage,
        ...(accountNumber.trim() && { accountNumber: accountNumber.trim() }),
        ...(verificationStatus && { verificationStatus })
      };

      const res =
        sourceTab === 'ADMIN_ASSIGNED'
          ? await listAdminAssignedTargets({
              ...queryParams,
              ...(inspectorFilter && { assignedTo: inspectorFilter })
            })
          : await listInspectorTargets({
              ...queryParams,
              ...(inspectorFilter && { inspector_id: inspectorFilter })
            });

      setRows(res.data || []);
      const count = res.meta?.total ?? 0;
      setTotal(count);
      if (sourceTab === 'ADMIN_ASSIGNED' && !accountNumber.trim() && !verificationStatus && !inspectorFilter) {
        onCountChangeRef.current?.(count);
      }
    } catch {
      setRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [sourceTab, page, rowsPerPage, accountNumber, verificationStatus, inspectorFilter]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshTick]);

  const handleRefresh = () => setRefreshTick((t) => t + 1);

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

  const columns = useMemo<CleanColumn<TargetItem>[]>(
    () => [
      {
        id: 'abonent',
        label: 'Abonent / Hisob',
        minWidth: 230,
        render: (row) => (
          <Stack spacing={0.25}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {row.fullName || 'Nomi ko‘rsatilmagan'}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontFamily: MONO_FONT }}>
              {row.accountNumber} · ID {row.abonent_id}
            </Typography>
          </Stack>
        )
      },
      {
        id: 'mahalla',
        label: 'Hudud',
        minWidth: 150,
        render: (row) => (
          <Typography variant="body2" color="text.secondary">
            {row.mahallaName || (row.mahalla_id ? `MFY #${row.mahalla_id}` : '—')}
          </Typography>
        )
      },
      {
        id: 'debt',
        label: 'Qarzdorlik',
        align: 'right',
        minWidth: 135,
        render: (row) => (
          <Typography variant="body2" sx={{ fontFamily: MONO_FONT, fontWeight: 600, whiteSpace: 'nowrap' }}>
            {formatUzs(row.kSaldo)}
          </Typography>
        )
      },
      {
        id: 'inspector',
        label: 'Mas’ul nazoratchi',
        minWidth: 165,
        render: (row) => (
          <Typography variant="body2" color={row.inspector_name ? 'text.primary' : 'text.secondary'}>
            {row.inspector_name || (row.inspector_id ? `Nazoratchi #${row.inspector_id}` : 'Biriktirilmagan')}
          </Typography>
        )
      },
      {
        id: 'status',
        label: 'Holati',
        minWidth: 155,
        render: (row) => {
          const statusKey: TargetVerificationStatus = row.verificationStatus || 'DRAFT';
          const meta = TARGET_VERIFICATION_META[statusKey] || TARGET_VERIFICATION_META.DRAFT;
          return <Chip size="small" label={meta.label} color={meta.color} variant={statusKey === 'VERIFIED' ? 'filled' : 'outlined'} />;
        }
      },
      {
        id: 'date',
        label: 'Sana',
        minWidth: 115,
        render: (row) => (
          <Stack spacing={0.2}>
            <Typography variant="caption" sx={{ fontFamily: MONO_FONT, color: 'text.primary' }}>
              {row.createdAt ? dayjs(row.createdAt).format('DD.MM.YYYY') : '—'}
            </Typography>
            {row.verifiedAt && (
              <Typography variant="caption" color="success.main" sx={{ fontFamily: MONO_FONT, fontSize: '0.68rem' }}>
                ✓ {dayjs(row.verifiedAt).format('DD.MM.YYYY')}
              </Typography>
            )}
          </Stack>
        )
      },
      {
        id: 'actions',
        label: 'Amallar',
        align: 'right',
        minWidth: sourceTab === 'ADMIN_ASSIGNED' ? 290 : 150,
        render: (row) => (
          <Stack direction="row" spacing={0.75} sx={{ justifyContent: 'flex-end', alignItems: 'center' }}>
            {sourceTab === 'ADMIN_ASSIGNED' && (
              <Button
                size="small"
                variant="outlined"
                startIcon={<PdfIcon fontSize="small" />}
                disabled={downloadingId === row._id}
                onClick={() => handleDownloadPdf(row)}
                sx={{ textTransform: 'none', fontSize: '0.76rem', px: 1.1, whiteSpace: 'nowrap' }}
              >
                QR PDF
              </Button>
            )}

            <Button
              size="small"
              variant={row.verificationStatus === 'VERIFIED' ? 'outlined' : 'contained'}
              color={row.verificationStatus === 'VERIFIED' ? 'success' : 'primary'}
              startIcon={<VerifyIcon fontSize="small" />}
              onClick={() => setVerifyRow(row)}
              sx={{ textTransform: 'none', fontSize: '0.76rem', px: 1.15, whiteSpace: 'nowrap' }}
            >
              {row.verificationStatus === 'VERIFIED' ? 'Ko‘rish' : 'Tasdiqlash'}
            </Button>

            {row.actDocumentUrl && (
              <Tooltip title="Imzolangan dalolatnomani ochish">
                <IconButton
                  size="small"
                  color="info"
                  onClick={() => openStoredDocument(row.actDocumentUrl!, `dalolatnoma_${row.accountNumber}.pdf`)}
                >
                  <OpenDocIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}

            {sourceTab === 'ADMIN_ASSIGNED' && (
              <Tooltip title="Sud sessiyasi ochishga o‘tkazish">
                <IconButton
                  size="small"
                  color="secondary"
                  onClick={() =>
                    onOpenCourtSession({
                      targetId: row._id,
                      abonentId: String(row.abonent_id),
                      accountNumber: row.accountNumber,
                      debtAmount: row.kSaldo !== undefined ? String(Math.round(row.kSaldo)) : undefined
                    })
                  }
                >
                  <GavelIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
          </Stack>
        )
      }
    ],
    [sourceTab, downloadingId, onOpenCourtSession]
  );

  return (
    <Stack spacing={2.5}>
      {/* Boshqaruv qatori */}
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={1.5}
        sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', md: 'center' } }}
      >
        <ToggleButtonGroup
          exclusive
          size="small"
          value={subView}
          onChange={(_, next: TargetsSubView | null) => {
            if (!next) return;
            setSubView(next);
            setInspectorFilter('');
            setPage(0);
          }}
          sx={{
            '& .MuiToggleButton-root': {
              textTransform: 'none',
              fontWeight: 600,
              px: 2,
              py: 0.75
            }
          }}
        >
          <ToggleButton value="SURVEY">Xatlov so‘rovnomasi (Bot / Mini-App)</ToggleButton>
          <ToggleButton value="ADMIN_ASSIGNED">QR Target topshiriqlari</ToggleButton>
          <ToggleButton value="INSPECTOR">Inspektor kiritganlar</ToggleButton>
        </ToggleButtonGroup>

        {subView !== 'SURVEY' && (
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <Tooltip title="Ro‘yxatni yangilash">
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
              QR orqali tasdiqlash
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => setCreateOpen(true)}
              sx={{ textTransform: 'none', fontWeight: 600 }}
            >
              Topshiriq berish
            </Button>
          </Stack>
        )}
      </Stack>

      {subView === 'SURVEY' ? (
        <CourtSurveysSection inspectors={inspectors} onOpenCourtSession={onOpenCourtSession} />
      ) : (
        <>
          {/* Filtrlar */}
          <Grid container spacing={1.5}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                fullWidth
                size="small"
                label="Shaxsiy hisob raqami"
                placeholder="Masalan: 1144009001"
                value={accountNumber}
                onChange={(e) => {
                  setAccountNumber(e.target.value);
                  setPage(0);
                }}
                slotProps={{ input: { sx: { fontFamily: MONO_FONT } } }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Tekshiruv holati"
                value={verificationStatus}
                onChange={(e) => {
                  setVerificationStatus(e.target.value);
                  setPage(0);
                }}
              >
                <MenuItem value="">Barcha holatlar</MenuItem>
                <MenuItem value="DRAFT">Qoralama</MenuItem>
                <MenuItem value="ASSIGNED">Biriktirilgan</MenuItem>
                <MenuItem value="VERIFIED">Tasdiqlangan</MenuItem>
                <MenuItem value="REJECTED">Rad etilgan</MenuItem>
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                select
                fullWidth
                size="small"
                label="Nazoratchi bo‘yicha"
                value={inspectorFilter}
                onChange={(e) => {
                  setInspectorFilter(e.target.value);
                  setPage(0);
                }}
              >
                <MenuItem value="">Barcha nazoratchilar</MenuItem>
                {inspectors.map((ins) => (
                  <MenuItem key={ins._id} value={sourceTab === 'ADMIN_ASSIGNED' ? ins._id : String(ins.id)}>
                    {ins.name} (#{ins.id})
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
          </Grid>

          {/* Toza jadval */}
          <CleanDataTable
            columns={columns}
            rows={rows}
            loading={loading}
            total={total}
            page={page}
            rowsPerPage={rowsPerPage}
            onPageChange={setPage}
            onRowsPerPageChange={setRowsPerPage}
            emptyIcon={<EmptyTargetIcon />}
            emptyTitle={
              sourceTab === 'ADMIN_ASSIGNED' ? 'Hozircha dalolatnoma topshiriqlari yo‘q' : 'Inspektorlar kiritgan targetlar topilmadi'
            }
            emptyDescription={
              sourceTab === 'ADMIN_ASSIGNED'
                ? 'Qarzdorlikni joyida tekshirtirish uchun birinchi topshiriqni yarating va QR-kodli dalolatnoma blankini nazoratchiga bering.'
                : 'Telegram bot yoki mini-ilova orqali inspektorlar qo‘shgan abonentlar shu yerda ko‘rinadi.'
            }
            emptyActionLabel={sourceTab === 'ADMIN_ASSIGNED' ? '+ Topshiriq berish' : undefined}
            onEmptyAction={sourceTab === 'ADMIN_ASSIGNED' ? () => setCreateOpen(true) : undefined}
          />
        </>
      )}

      <Box sx={{ display: 'none' }} />

      <CreateAdminTargetModal open={createOpen} onClose={() => setCreateOpen(false)} onSuccess={handleRefresh} inspectors={inspectors} />
      <VerifyTargetRowModal target={verifyRow} onClose={() => setVerifyRow(null)} onSuccess={handleRefresh} />
      <QuickQrVerifyModal open={quickQrOpen} onClose={() => setQuickQrOpen(false)} onSuccess={handleRefresh} />
    </Stack>
  );
}
