import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography
} from '@mui/material';
import {
  Add as AddIcon,
  AutoAwesomeOutlined as SuggestIcon,
  FactCheckOutlined as EmptyIcon,
  GavelOutlined as GavelIcon,
  PictureAsPdfOutlined as PdfIcon,
  RefreshOutlined as RefreshIcon
} from '@mui/icons-material';
import dayjs from 'dayjs';
import { toast } from 'react-toastify';
import AbonentLookupPicker from 'views/yurist/shared/AbonentLookupPicker';
import {
  AbonentLookupItem,
  COURT_SURVEY_STOP_LABELS,
  CourtSurveySuggestionItem,
  CourtSurveyTaskItem,
  InspectorAssigneeOption,
  MONO_FONT,
  createCourtSurveyTaskApi,
  downloadBatchCourtSurveyPdfApi,
  formatUzs,
  listCourtSurveyTasksApi
} from 'services/courtPostalTarget.service';
import CleanDataTable, { CleanColumn } from './CleanDataTable';
import CourtSurveySuggestionsDrawer from './CourtSurveySuggestionsDrawer';
import type { OpenSessionIntent } from './types';

interface CourtSurveysSectionProps {
  inspectors: InspectorAssigneeOption[];
  onOpenCourtSession: (intent: OpenSessionIntent) => void;
}

export default function CourtSurveysSection({ inspectors, onOpenCourtSession }: CourtSurveysSectionProps) {
  const [statusFilter, setStatusFilter] = useState('');
  const [resultFilter, setResultFilter] = useState('');
  const [inspectorFilter, setInspectorFilter] = useState('');
  const [accountNumberFilter, setAccountNumberFilter] = useState('');

  const [rows, setRows] = useState<CourtSurveyTaskItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [loading, setLoading] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [downloadingBatch, setDownloadingBatch] = useState(false);

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [pickedAbonent, setPickedAbonent] = useState<AbonentLookupItem | null>(null);
  const [assignedTo, setAssignedTo] = useState('');
  const [purpose, setPurpose] = useState("Majburiy undiruvga qaratish oldidan xatlov so'rovnomasi");
  const [creating, setCreating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listCourtSurveyTasksApi({
        page: page + 1,
        limit: rowsPerPage,
        ...(statusFilter && { status: statusFilter }),
        ...(resultFilter && { result: resultFilter }),
        ...(inspectorFilter && { inspector_id: inspectorFilter }),
        ...(accountNumberFilter.trim() && { accountNumber: accountNumberFilter.trim() })
      });
      setRows(res.data || []);
      setTotal(res.meta?.total ?? 0);
    } catch {
      setRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, rowsPerPage, statusFilter, resultFilter, inspectorFilter, accountNumberFilter]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshTick]);

  const eligibleRowIds = useMemo(() => rows.filter((r) => r.courtSurvey?.result === 'ELIGIBLE_FOR_COURT').map((r) => r._id), [rows]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const toggleSelectAllEligible = () => {
    if (eligibleRowIds.length === 0) return;
    const allSelected = eligibleRowIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !eligibleRowIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...eligibleRowIds])));
    }
  };

  const handleDownloadBatchPdf = async () => {
    if (selectedIds.length === 0) {
      toast.warn('Kamida bitta sudga tayyor (yashil) abonentni tanlang');
      return;
    }
    setDownloadingBatch(true);
    try {
      await downloadBatchCourtSurveyPdfApi(selectedIds);
      toast.success(`${selectedIds.length} ta abonent uchun bitta umumiy dalolatnoma yuklab olindi`);
      setSelectedIds([]);
      setRefreshTick((t) => t + 1);
    } catch {
      toast.error('Umumiy PDF dalolatnomani yaratishda xatolik');
    } finally {
      setDownloadingBatch(false);
    }
  };

  const handleCreateSurveyTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pickedAbonent) {
      toast.warn('Avval abonentni qidirib tanlang');
      return;
    }
    if (!assignedTo) {
      toast.warn('Mas’ul nazoratchini tanlang');
      return;
    }

    setCreating(true);
    try {
      const ins = inspectors.find((i) => i._id === assignedTo);
      await createCourtSurveyTaskApi({
        abonentId: pickedAbonent.abonentId,
        accountNumber: pickedAbonent.accountNumber,
        fullName: pickedAbonent.fullName,
        mahallaId: pickedAbonent.mahallaId,
        debtAmount: pickedAbonent.debtAmount,
        assignedTo,
        inspectorName: ins?.name,
        taskNote: purpose.trim() || undefined
      });
      toast.success('Xatlov topshirig‘i bot va mini-appga yuborish uchun yaratildi');
      setCreateOpen(false);
      setPickedAbonent(null);
      setAssignedTo('');
      setRefreshTick((t) => t + 1);
    } catch {
      // interceptor shows error
    } finally {
      setCreating(false);
    }
  };

  const columns = useMemo<CleanColumn<CourtSurveyTaskItem>[]>(
    () => [
      {
        id: 'select',
        label: '✓',
        align: 'center',
        width: 48,
        render: (row) => {
          const isEligible = row.courtSurvey?.result === 'ELIGIBLE_FOR_COURT';
          return (
            <Tooltip title={isEligible ? 'Umumiy dalolatnomaga qo‘shish' : 'Faqat barchasi yashil (sudga tayyor) abonentlar tanlanadi'}>
              <span>
                <Checkbox
                  size="small"
                  disabled={!isEligible}
                  checked={selectedIds.includes(row._id)}
                  onChange={() => toggleSelect(row._id)}
                />
              </span>
            </Tooltip>
          );
        }
      },
      {
        id: 'abonent',
        label: 'Abonent / Hisob',
        minWidth: 220,
        render: (row) => (
          <Stack spacing={0.25}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {row.fullName}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontFamily: MONO_FONT }}>
              {row.accountNumber} · ID {row.id}
            </Typography>
          </Stack>
        )
      },
      {
        id: 'debt',
        label: 'Qarzdorlik',
        align: 'right',
        minWidth: 130,
        render: (row) => (
          <Typography variant="body2" sx={{ fontFamily: MONO_FONT, fontWeight: 600, whiteSpace: 'nowrap' }}>
            {formatUzs(row.debtAmount)}
          </Typography>
        )
      },
      {
        id: 'inspector',
        label: 'Nazoratchi',
        minWidth: 165,
        render: (row) => <Typography variant="body2">{row.nazoratchiName || `#${row.nazoratchi_id}`}</Typography>
      },
      {
        id: 'result',
        label: 'So‘rovnoma natijasi',
        minWidth: 225,
        render: (row) => {
          if (row.status === 'in-progress') {
            return <Chip size="small" label="Kutilmoqda (bot / mini-app)" color="warning" variant="outlined" />;
          }
          if (row.courtSurvey?.result === 'ELIGIBLE_FOR_COURT') {
            return (
              <Stack spacing={0.3} sx={{ alignItems: 'flex-start' }}>
                <Chip size="small" label="Sudga tayyor (barchasi yashil)" color="success" />
                {row.courtSurvey.batchActGeneratedAt && (
                  <Typography variant="caption" color="success.main" sx={{ fontFamily: MONO_FONT, fontSize: '0.68rem' }}>
                    PDF chiqarilgan: {dayjs(row.courtSurvey.batchActGeneratedAt).format('DD.MM.YYYY')}
                  </Typography>
                )}
              </Stack>
            );
          }
          const reason = row.courtSurvey?.stopReason
            ? COURT_SURVEY_STOP_LABELS[row.courtSurvey.stopReason]
            : row.rejectedReason || 'Rad etilgan';
          return (
            <Stack spacing={0.25} sx={{ alignItems: 'flex-start' }}>
              <Chip size="small" label="Rad etilgan" color="error" variant="outlined" />
              <Typography variant="caption" color="error.main" sx={{ lineHeight: 1.25 }}>
                {reason}
                {row.courtSurvey?.duplicateAccountNumber ? ` (${row.courtSurvey.duplicateAccountNumber})` : ''}
              </Typography>
            </Stack>
          );
        }
      },
      {
        id: 'comment',
        label: 'Izoh',
        minWidth: 140,
        render: (row) => (
          <Typography variant="caption" color="text.secondary">
            {row.courtSurvey?.comment || '—'}
          </Typography>
        )
      },
      {
        id: 'actions',
        label: 'Amal',
        align: 'right',
        width: 90,
        render: (row) =>
          row.courtSurvey?.result === 'ELIGIBLE_FOR_COURT' ? (
            <Tooltip title="Sud sessiyasi ochish">
              <IconButton
                size="small"
                color="primary"
                onClick={() =>
                  onOpenCourtSession({
                    abonentId: String(row.id),
                    accountNumber: row.accountNumber,
                    debtAmount: row.debtAmount !== undefined ? String(Math.round(row.debtAmount)) : undefined
                  })
                }
              >
                <GavelIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          ) : (
            <Box sx={{ width: 28 }} />
          )
      }
    ],
    [selectedIds, onOpenCourtSession]
  );

  return (
    <Stack spacing={2.25}>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={1.5}
        sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', md: 'center' } }}
      >
        <Typography variant="body2" color="text.secondary">
          Inspektorlar Telegram bot yoki Mini-App orqali 5 ta savolni to‘ldiradi. Barchasi yashil bo‘lganlarni belgilab bitta umumiy
          dalolatnoma PDF chiqarib oling.
        </Typography>

        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          {eligibleRowIds.length > 0 && (
            <Button size="small" variant="text" onClick={toggleSelectAllEligible} sx={{ textTransform: 'none' }}>
              {eligibleRowIds.every((id) => selectedIds.includes(id))
                ? 'Tanlovni bekor qilish'
                : `Barcha tayyorlarni tanlash (${eligibleRowIds.length})`}
            </Button>
          )}
          <Button
            variant="outlined"
            color="success"
            startIcon={<PdfIcon />}
            disabled={selectedIds.length === 0 || downloadingBatch}
            onClick={handleDownloadBatchPdf}
            sx={{ textTransform: 'none', fontWeight: 600, whiteSpace: 'nowrap' }}
          >
            {downloadingBatch ? 'Yaratilmoqda...' : `Umumiy PDF dalolatnoma (${selectedIds.length})`}
          </Button>
          <Tooltip title="Yangilash">
            <IconButton onClick={() => setRefreshTick((t) => t + 1)} size="small">
              <RefreshIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Button
            variant="outlined"
            color="primary"
            startIcon={
              <SuggestIcon
                sx={{
                  '@keyframes gzSparkleWiggle': {
                    '0%, 100%': { transform: 'rotate(0deg) scale(1)' },
                    '20%': { transform: 'rotate(-14deg) scale(1.18)' },
                    '40%': { transform: 'rotate(12deg) scale(1.12)' },
                    '60%': { transform: 'rotate(-6deg) scale(1.06)' },
                    '80%': { transform: 'rotate(0deg) scale(1)' }
                  },
                  animation: 'gzSparkleWiggle 2.8s ease-in-out infinite',
                  '@media (prefers-reduced-motion: reduce)': {
                    animation: 'none'
                  }
                }}
              />
            }
            onClick={() => setSuggestionsOpen(true)}
            sx={{
              textTransform: 'none',
              fontWeight: 600,
              whiteSpace: 'nowrap',
              position: 'relative',
              borderWidth: '1.5px',
              bgcolor: (theme) => theme.palette.mode === 'dark' ? 'rgba(33,150,243,0.12)' : 'rgba(33,150,243,0.06)',
              '@keyframes gzSuggestPulse': {
                '0%': {
                  boxShadow: '0 0 0 0 rgba(33, 150, 243, 0.42)'
                },
                '70%': {
                  boxShadow: '0 0 0 9px rgba(33, 150, 243, 0)'
                },
                '100%': {
                  boxShadow: '0 0 0 0 rgba(33, 150, 243, 0)'
                }
              },
              animation: 'gzSuggestPulse 2.4s ease-out infinite',
              transition: 'transform 160ms ease, border-width 160ms ease',
              '&:hover': {
                animationPlayState: 'paused',
                transform: 'translateY(-1px)',
                borderWidth: '1.5px'
              },
              '@media (prefers-reduced-motion: reduce)': {
                animation: 'none'
              }
            }}
          >
            Takliflar
          </Button>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setCreateOpen(true)}
            sx={{ textTransform: 'none', fontWeight: 600, whiteSpace: 'nowrap' }}
          >
            Xatlov topshirig‘i
          </Button>
        </Stack>
      </Stack>

      <Grid container spacing={1.5}>
        <Grid size={{ xs: 12, sm: 3 }}>
          <TextField
            fullWidth
            size="small"
            label="Shaxsiy hisob raqami"
            value={accountNumberFilter}
            onChange={(e) => {
              setAccountNumberFilter(e.target.value);
              setPage(0);
            }}
            slotProps={{ input: { sx: { fontFamily: MONO_FONT } } }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 3 }}>
          <TextField
            select
            fullWidth
            size="small"
            label="Topshiriq holati"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(0);
            }}
          >
            <MenuItem value="">Barcha holatlar</MenuItem>
            <MenuItem value="in-progress">Kutilmoqda</MenuItem>
            <MenuItem value="completed">Sudga tayyor (yashil)</MenuItem>
            <MenuItem value="rejected">Rad etilgan (qizil)</MenuItem>
          </TextField>
        </Grid>
        <Grid size={{ xs: 12, sm: 3 }}>
          <TextField
            select
            fullWidth
            size="small"
            label="Natija"
            value={resultFilter}
            onChange={(e) => {
              setResultFilter(e.target.value);
              setPage(0);
            }}
          >
            <MenuItem value="">Hammasi</MenuItem>
            <MenuItem value="ELIGIBLE_FOR_COURT">Sudga tayyor</MenuItem>
            <MenuItem value="NOT_ELIGIBLE">Rad etilgan</MenuItem>
          </TextField>
        </Grid>
        <Grid size={{ xs: 12, sm: 3 }}>
          <TextField
            select
            fullWidth
            size="small"
            label="Nazoratchi"
            value={inspectorFilter}
            onChange={(e) => {
              setInspectorFilter(e.target.value);
              setPage(0);
            }}
          >
            <MenuItem value="">Barcha nazoratchilar</MenuItem>
            {inspectors.map((ins) => (
              <MenuItem key={ins._id} value={String(ins.id)}>
                {ins.name} (#{ins.id})
              </MenuItem>
            ))}
          </TextField>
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
        emptyIcon={<EmptyIcon />}
        emptyTitle="Hozircha xatlov so‘rovnomalari yo‘q"
        emptyDescription="Qarzdor abonentni maxsus topshiriq sifatida nazoratchiga biriktiring. U Telegram bot yoki Mini-App orqali 5 ta savolga javob beradi."
        emptyActionLabel="+ Xatlov topshirig‘i berish"
        onEmptyAction={() => setCreateOpen(true)}
      />

      <Dialog open={createOpen} onClose={creating ? undefined : () => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={handleCreateSurveyTask}>
          <DialogTitle sx={{ fontWeight: 700 }}>Majburiy undiruv xatlovi topshirig‘ini yaratish</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2}>
              <AbonentLookupPicker
                value={pickedAbonent}
                onSelect={(abonent) => {
                  setPickedAbonent(abonent);
                  if (abonent?.assignedInspectorId) {
                    const matched = inspectors.find((ins) => ins.id === abonent.assignedInspectorId);
                    setAssignedTo(matched ? matched._id : '');
                  } else {
                    setAssignedTo('');
                  }
                }}
              />
              <TextField
                select
                required
                fullWidth
                size="small"
                label="Mas’ul aholi nazoratchisi"
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                helperText="Topshiriq darhol shu nazoratchining Telegram bot va Mini-App maxsus topshiriqlar bo‘limida paydo bo‘ladi"
              >
                <MenuItem value="">— Nazoratchini tanlang —</MenuItem>
                {inspectors.map((ins) => (
                  <MenuItem key={ins._id} value={ins._id}>
                    {ins.name} (#{ins.id})
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                fullWidth
                multiline
                minRows={2}
                size="small"
                label="Topshiriq izohi"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={() => setCreateOpen(false)} disabled={creating} color="inherit">
              Bekor qilish
            </Button>
            <Button type="submit" variant="contained" disabled={creating}>
              {creating ? 'Yaratilmoqda...' : 'Topshiriq yaratish'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
      <CourtSurveySuggestionsDrawer
        open={suggestionsOpen}
        onClose={() => setSuggestionsOpen(false)}
        onTaskCreated={() => setRefreshTick((t) => t + 1)}
        onAssignManually={(item: CourtSurveySuggestionItem) => {
          setPickedAbonent({
            abonentId: item.abonentId,
            accountNumber: item.accountNumber,
            fullName: item.fullName,
            mahallaId: item.mahallaId,
            mahallaName: item.mahallaName,
            address: item.address,
            debtAmount: item.debtAmount,
            assignedInspectorId: item.assignedInspectorId,
            assignedInspectorName: item.assignedInspectorName
          });
          setAssignedTo('');
          setSuggestionsOpen(false);
          setCreateOpen(true);
        }}
      />
    </Stack>
  );
}
