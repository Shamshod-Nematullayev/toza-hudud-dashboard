import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Grid,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { DataGrid, GridColDef, GridRowSelectionModel } from '@mui/x-data-grid';
import PlayArrowRoundedIcon from '@mui/icons-material/PlayArrowRounded';
import StopRoundedIcon from '@mui/icons-material/StopRounded';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import FileUploadOutlinedIcon from '@mui/icons-material/FileUploadOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import { toast } from 'react-toastify';

import MainCard from 'ui-component/cards/MainCard';
import MahallaSelection from 'ui-component/MahallaSelection';
import StreetSelection from 'ui-component/StreetSelection';
import api from 'utils/api';
import { socket } from 'utils/socket';

interface InhabitantRun {
  _id: string;
  sourceType: 'job' | 'excel_import';
  status: 'queued' | 'running' | 'completed' | 'applying' | 'applied' | 'failed' | 'stopped';
  filters: {
    mahallaId: number;
    mahallaName?: string;
    streetId?: number;
    streetName?: string;
  };
  params: {
    dhjChangedAfterDate?: string;
    skipPaidUntilYearEnd: boolean;
    skipExactCounts: number[];
    skipIfCurrentGreaterThan?: number;
    skipIfCurrentLessThan?: number;
    includeTemporaryPersons: boolean;
  };
  progress: number;
  message: string;
  totalEvaluated: number;
  recommendedCount: number;
  skippedCount: number;
  warningCount: number;
  excludedCount: number;
  appliedCount: number;
  applyFailedCount: number;
  readyToApplyCount?: number;
  fileName?: string | null;
  fileSizeBytes?: number | null;
  diskPath?: string | null;
  diskExpiresAt?: string | null;
  telegramFileId?: string | null;
  telegramSkippedReason?: string | null;
  createdAt: string;
}

interface InhabitantItem {
  _id: string;
  residentId: number;
  accountNumber: string;
  fio: string;
  mahallaName?: string;
  streetName?: string;
  homeNumber?: string;
  flatNumber?: string;
  cadastralNumber: string;
  ksaldo: number;
  currentInhabitantCnt: number;
  permanentCount: number;
  temporaryCount: number;
  mvdCount: number;
  proposedInhabitantCnt: number;
  status: 'recommended' | 'skipped' | 'warning';
  reason: string;
  excludedByAdmin: boolean;
  applyStatus: 'pending' | 'applied' | 'failed' | 'excluded';
  applyError?: string;
}

const STATUS_META: Record<string, { label: string; color: 'default' | 'primary' | 'success' | 'warning' | 'error' | 'info' }> = {
  queued: { label: 'Navbatda', color: 'default' },
  running: { label: 'Tahlil qilinmoqda', color: 'info' },
  completed: { label: 'Hisobot tayyor', color: 'primary' },
  applying: { label: 'Tizimga kiritilmoqda', color: 'warning' },
  applied: { label: 'Kiritildi', color: 'success' },
  failed: { label: 'Xatolik', color: 'error' },
  stopped: { label: "To'xtatildi", color: 'default' },
};

export default function InhabitantIncreasePage() {
  // ── Filter & Param State ────────────────────────────────────────────
  const [mahallaId, setMahallaId] = useState<number | string>('');
  const [mahallaList, setMahallaList] = useState<{ id: number; name: string }[]>([]);
  const [streetId, setStreetId] = useState<number | string>('');
  const [streetName, setStreetName] = useState<string>('');
  const [ksaldoMin, setKsaldoMin] = useState<string>('');
  const [ksaldoMax, setKsaldoMax] = useState<string>('');
  const [inhabitantCntMin, setInhabitantCntMin] = useState<string>('');
  const [inhabitantCntMax, setInhabitantCntMax] = useState<string>('');
  const [excludeFrozen, setExcludeFrozen] = useState<boolean>(true);

  const [dhjChangedAfterDate, setDhjChangedAfterDate] = useState<string>('');
  const [skipPaidUntilYearEnd, setSkipPaidUntilYearEnd] = useState<boolean>(true);
  const [skipExactInput, setSkipExactInput] = useState<string>('0');
  const [skipIfCurrentGreaterThan, setSkipIfCurrentGreaterThan] = useState<string>('10');
  const [skipIfCurrentLessThan, setSkipIfCurrentLessThan] = useState<string>('');
  const [includeTemporaryPersons, setIncludeTemporaryPersons] = useState<boolean>(false);
  const [startingJob, setStartingJob] = useState<boolean>(false);

  // ── Runs & Active Run State ─────────────────────────────────────────
  const [runs, setRuns] = useState<InhabitantRun[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<string>('');
  const [selectedRun, setSelectedRun] = useState<InhabitantRun | null>(null);
  const [downloading, setDownloading] = useState<boolean>(false);
  const [applying, setApplying] = useState<boolean>(false);

  // ── Items Table State ───────────────────────────────────────────────
  const [statusFilter, setStatusFilter] = useState<'all' | 'recommended' | 'warning' | 'skipped'>('recommended');
  const [search, setSearch] = useState<string>('');
  const [items, setItems] = useState<InhabitantItem[]>([]);
  const [itemsTotal, setItemsTotal] = useState<number>(0);
  const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 50 });
  const [loadingItems, setLoadingItems] = useState<boolean>(false);
  const [selectionModel, setSelectionModel] = useState<GridRowSelectionModel>({ type: 'include', ids: new Set() });

  // ── Excel Import Dialog State ───────────────────────────────────────
  const [importOpen, setImportOpen] = useState<boolean>(false);
  const [importLoading, setImportLoading] = useState<boolean>(false);
  const [importIncludeTemp, setImportIncludeTemp] = useState<boolean>(false);
  const [importPreview, setImportPreview] = useState<{
    totalRows: number;
    validCount: number;
    invalidCount: number;
    rows: any[];
  } | null>(null);

  const selectedMahallaName = useMemo(() => {
    const found = mahallaList.find((m) => String(m.id) === String(mahallaId));
    return found?.name || '';
  }, [mahallaList, mahallaId]);

  const fetchRuns = useCallback(async () => {
    try {
      const { data } = await api.get('/inhabitant-increase/runs');
      const list: InhabitantRun[] = data?.data || [];
      setRuns(list);
      if (!selectedRunId && list.length > 0) {
        setSelectedRunId(list[0]._id);
      }
    } catch (err: any) {
      console.error('fetchRuns error:', err);
    }
  }, [selectedRunId]);

  const fetchSelectedRun = useCallback(async (runId: string) => {
    if (!runId) return;
    try {
      const { data } = await api.get(`/inhabitant-increase/runs/${runId}`);
      setSelectedRun(data?.data || null);
    } catch (err: any) {
      console.error('fetchSelectedRun error:', err);
    }
  }, []);

  const fetchItems = useCallback(async () => {
    if (!selectedRunId) return;
    setLoadingItems(true);
    try {
      const { data } = await api.get(`/inhabitant-increase/runs/${selectedRunId}/items`, {
        params: {
          page: paginationModel.page + 1,
          limit: paginationModel.pageSize,
          status: statusFilter,
          search: search.trim() || undefined,
        },
      });
      setItems(data?.data?.items || []);
      setItemsTotal(data?.data?.total || 0);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Ro'yxatni yuklashda xatolik");
    } finally {
      setLoadingItems(false);
    }
  }, [selectedRunId, paginationModel.page, paginationModel.pageSize, statusFilter, search]);

  useEffect(() => {
    fetchRuns();
  }, [fetchRuns]);

  useEffect(() => {
    if (selectedRunId) {
      fetchSelectedRun(selectedRunId);
      fetchItems();
    }
  }, [selectedRunId, fetchSelectedRun, fetchItems]);

  useEffect(() => {
    const handleUpdate = (payload: any) => {
      if (payload?.runId) {
        fetchRuns();
        if (payload.runId === selectedRunId) {
          fetchSelectedRun(selectedRunId);
          if (payload.status === 'completed' || payload.status === 'applied') {
            fetchItems();
          }
        }
      }
    };
    socket.on('inhabitantIncreaseUpdate', handleUpdate);
    return () => {
      socket.off('inhabitantIncreaseUpdate', handleUpdate);
    };
  }, [selectedRunId, fetchRuns, fetchSelectedRun, fetchItems]);

  // Polling fallback while a run is active
  useEffect(() => {
    if (!selectedRun || !['queued', 'running', 'applying'].includes(selectedRun.status)) return;
    const timer = setInterval(() => {
      fetchSelectedRun(selectedRun._id);
      fetchRuns();
    }, 3500);
    return () => clearInterval(timer);
  }, [selectedRun, fetchSelectedRun, fetchRuns]);

  const handleStartAnalysis = async () => {
    if (!mahallaId) {
      toast.warning('Mahalla tanlanishi shart!');
      return;
    }

    const skipExactCounts = skipExactInput
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s !== '' && !Number.isNaN(Number(s)))
      .map(Number);

    setStartingJob(true);
    try {
      const payload = {
        filters: {
          mahallaId: Number(mahallaId),
          mahallaName: selectedMahallaName,
          streetId: streetId ? Number(streetId) : undefined,
          streetName: streetName || undefined,
          ksaldoMin: ksaldoMin !== '' ? Number(ksaldoMin) : undefined,
          ksaldoMax: ksaldoMax !== '' ? Number(ksaldoMax) : undefined,
          inhabitantCntMin: inhabitantCntMin !== '' ? Number(inhabitantCntMin) : undefined,
          inhabitantCntMax: inhabitantCntMax !== '' ? Number(inhabitantCntMax) : undefined,
          excludeFrozen,
        },
        params: {
          dhjChangedAfterDate: dhjChangedAfterDate || undefined,
          skipPaidUntilYearEnd,
          skipExactCounts,
          skipIfCurrentGreaterThan: skipIfCurrentGreaterThan !== '' ? Number(skipIfCurrentGreaterThan) : undefined,
          skipIfCurrentLessThan: skipIfCurrentLessThan !== '' ? Number(skipIfCurrentLessThan) : undefined,
          includeTemporaryPersons,
        },
      };

      const { data } = await api.post('/inhabitant-increase/start', payload);
      const createdRun: InhabitantRun = data?.data;
      toast.success('Tahlil jobi navbatga qo‘shildi');
      await fetchRuns();
      if (createdRun?._id) {
        setSelectedRunId(createdRun._id);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Jobni boshlashda xatolik');
    } finally {
      setStartingJob(false);
    }
  };

  const handleStopJob = async () => {
    if (!selectedRun) return;
    try {
      await api.post(`/inhabitant-increase/runs/${selectedRun._id}/stop`);
      toast.info("To'xtatish so'rovi yuborildi");
      fetchSelectedRun(selectedRun._id);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "To'xtatishda xatolik");
    }
  };

  const handleDownloadExcel = async () => {
    if (!selectedRun) return;
    setDownloading(true);
    try {
      const response = await api.get(`/inhabitant-increase/runs/${selectedRun._id}/download`, {
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', selectedRun.fileName || `yashovchi_soni_${selectedRun._id}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Excel faylni yuklab olishda xatolik');
    } finally {
      setDownloading(false);
    }
  };

  const handleExcludeToggle = async (itemIds: string[], excludedByAdmin: boolean) => {
    if (!selectedRun || itemIds.length === 0) return;
    try {
      await api.patch(`/inhabitant-increase/runs/${selectedRun._id}/items/exclude`, {
        itemIds,
        excludedByAdmin,
      });
      toast.success(excludedByAdmin ? "Qo'shilmaydiganlar ro'yxatiga belgilandi" : 'Cheklov olib tashlandi');
      fetchSelectedRun(selectedRun._id);
      fetchItems();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Yangilashda xatolik');
    }
  };

  const handleBulkExclude = (excludedByAdmin: boolean) => {
    const ids = Array.from(selectionModel.ids || []).map(String);
    if (ids.length === 0) {
      toast.warning('Avval jadvaldan qatorlarni tanlang');
      return;
    }
    handleExcludeToggle(ids, excludedByAdmin);
  };

  const handleApplyRun = async () => {
    if (!selectedRun) return;
    const readyCount = selectedRun.readyToApplyCount ?? Math.max(0, selectedRun.recommendedCount - selectedRun.excludedCount);
    if (readyCount <= 0) {
      toast.warning('Kiritish uchun tasdiqlangan abonentlar mavjud emas');
      return;
    }
    if (!window.confirm(`${readyCount} ta abonent uchun MVD kesh asosida PDF yaratilib, yashovchi soni oshirilsinmi?`)) {
      return;
    }

    setApplying(true);
    try {
      await api.post(`/inhabitant-increase/runs/${selectedRun._id}/apply`);
      toast.success('Tasdiqlangan abonentlarni tizimga kiritish boshlandi');
      fetchSelectedRun(selectedRun._id);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Tizimga kiritishda xatolik');
    } finally {
      setApplying(false);
    }
  };

  const handleExcelFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.post('/inhabitant-increase/parse-import-excel', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setImportPreview(data?.data || null);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Excel faylni o‘qishda xatolik');
    } finally {
      setImportLoading(false);
      e.target.value = '';
    }
  };

  const handleConfirmExcelImport = async () => {
    if (!importPreview) return;
    const validItems = importPreview.rows
      .filter((r) => r.valid && r.residentId)
      .map((r) => ({ residentId: r.residentId, proposedInhabitantCnt: r.proposedInhabitantCnt }));
    if (validItems.length === 0) {
      toast.warning('Kiritish uchun yaroqli qatorlar topilmadi');
      return;
    }

    setImportLoading(true);
    try {
      const { data } = await api.post('/inhabitant-increase/apply-imported', {
        items: validItems,
        includeTemporaryPersons: importIncludeTemp,
      });
      toast.success(`${validItems.length} ta abonent uchun PDF yaratish va kiritish boshlandi`);
      setImportOpen(false);
      setImportPreview(null);
      await fetchRuns();
      if (data?.data?._id) {
        setSelectedRunId(data.data._id);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Importni qo‘llashda xatolik');
    } finally {
      setImportLoading(false);
    }
  };

  const columns: GridColDef<InhabitantItem>[] = [
    { field: 'accountNumber', headerName: 'Hisob raqami', width: 130 },
    { field: 'fio', headerName: 'F.I.Sh', minWidth: 200, flex: 1 },
    { field: 'streetName', headerName: "Ko'cha", width: 160 },
    { field: 'cadastralNumber', headerName: 'Kadastr', width: 170 },
    {
      field: 'ksaldo',
      headerName: 'Saldo',
      width: 110,
      valueFormatter: (val) => `${Number(val || 0).toLocaleString()}`,
    },
    { field: 'currentInhabitantCnt', headerName: 'Joriy', width: 80, type: 'number' },
    { field: 'mvdCount', headerName: 'MVD', width: 80, type: 'number' },
    {
      field: 'proposedInhabitantCnt',
      headerName: 'Yangi',
      width: 85,
      renderCell: (params) =>
        params.row.status === 'recommended' ? (
          <Chip
            size="small"
            color={params.row.excludedByAdmin ? 'default' : 'success'}
            label={`${params.value} (+${params.value - params.row.currentInhabitantCnt})`}
          />
        ) : (
          <span>{params.row.currentInhabitantCnt}</span>
        ),
    },
    {
      field: 'status',
      headerName: 'Holat',
      width: 140,
      renderCell: (params) => {
        if (params.row.applyStatus === 'applied') {
          return <Chip size="small" color="success" label="Tizimga kiritildi" />;
        }
        if (params.row.applyStatus === 'failed') {
          return (
            <Tooltip title={params.row.applyError || ''}>
              <Chip size="small" color="error" label="Kiritishda xato" />
            </Tooltip>
          );
        }
        if (params.row.excludedByAdmin) {
          return <Chip size="small" color="default" label="Qo'shilmasin" />;
        }
        if (params.value === 'recommended') return <Chip size="small" color="primary" label="Tavsiya etiladi" />;
        if (params.value === 'warning') return <Chip size="small" color="warning" label="Ogohlantirish" />;
        return <Chip size="small" variant="outlined" label="Kiritilmadi" />;
      },
    },
    { field: 'reason', headerName: 'Sabab / Izoh', minWidth: 280, flex: 1.4 },
    {
      field: 'actions',
      headerName: 'Amal',
      width: 110,
      sortable: false,
      renderCell: (params) => {
        if (params.row.status !== 'recommended' || params.row.applyStatus === 'applied') return null;
        return params.row.excludedByAdmin ? (
          <Tooltip title="Qayta qo'shish">
            <IconButton size="small" color="primary" onClick={() => handleExcludeToggle([params.row._id], false)}>
              <CheckCircleOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        ) : (
          <Tooltip title="Qo'shilmasin deb belgilash">
            <IconButton size="small" color="error" onClick={() => handleExcludeToggle([params.row._id], true)}>
              <BlockOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        );
      },
    },
  ];

  const isRunBusy = Boolean(selectedRun && ['queued', 'running', 'applying'].includes(selectedRun.status));

  return (
    <MainCard
      title="Yashovchi sonini ko'paytirish (MVD kesh + Hisobot + PDF)"
      secondary={
        <Stack direction="row" spacing={1}>
          <Button
            variant="outlined"
            startIcon={<FileUploadOutlinedIcon />}
            onClick={() => setImportOpen(true)}
          >
            Hisobot Excelini import qilish
          </Button>
          <IconButton onClick={fetchRuns} title="Yangilash">
            <RefreshIcon />
          </IconButton>
        </Stack>
      }
    >
      <Grid container spacing={2.5}>
        {/* ── 1. Filtrlar va Parametrlar ─────────────────────────────── */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="h4" gutterBottom>
                1. Job filtrlari va shartlari
              </Typography>
              <Divider sx={{ mb: 2 }} />

              <Stack spacing={2}>
                <MahallaSelection
                  label="Mahalla (Majburiy) *"
                  selectedMahallaId={mahallaId}
                  setSelectedMahallaId={(val) => {
                    setMahallaId(val);
                    setStreetId('');
                    setStreetName('');
                  }}
                  setMahallalar={setMahallaList}
                  defaultValueDisabled
                  defaultValueLabel="Mahallani tanlang..."
                  error={!mahallaId}
                  size="small"
                />

                <StreetSelection
                  mahallaId={mahallaId ? Number(mahallaId) : undefined}
                  value={streetId}
                  onChange={(e) => setStreetId(e.target.value)}
                  onStreetChange={(st) => setStreetName(st?.name || '')}
                />

                <Grid container spacing={1.5}>
                  <Grid size={{ xs: 6 }}>
                    <TextField
                      label="Qarzdorlik dan (kSaldo)"
                      type="number"
                      size="small"
                      fullWidth
                      value={ksaldoMin}
                      onChange={(e) => setKsaldoMin(e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <TextField
                      label="Qarzdorlik gacha (kSaldo)"
                      type="number"
                      size="small"
                      fullWidth
                      value={ksaldoMax}
                      onChange={(e) => setKsaldoMax(e.target.value)}
                    />
                  </Grid>
                </Grid>

                <Grid container spacing={1.5}>
                  <Grid size={{ xs: 6 }}>
                    <TextField
                      label="Joriy odam soni (dan)"
                      type="number"
                      size="small"
                      fullWidth
                      value={inhabitantCntMin}
                      onChange={(e) => setInhabitantCntMin(e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <TextField
                      label="Joriy odam soni (gacha)"
                      type="number"
                      size="small"
                      fullWidth
                      value={inhabitantCntMax}
                      onChange={(e) => setInhabitantCntMax(e.target.value)}
                    />
                  </Grid>
                </Grid>

                <TextField
                  label="DHJ o'zgarish chegarasi (oy/yil)"
                  type="month"
                  size="small"
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                  value={dhjChangedAfterDate}
                  onChange={(e) => setDhjChangedAfterDate(e.target.value)}
                  helperText="Shu oydan keyin DHJ da odam soni o'zgargan bo'lsa tegilmaydi"
                />

                <TextField
                  label="Tegilmasin: aniq yashovchi sonlari"
                  size="small"
                  fullWidth
                  placeholder="Masalan: 0, 1"
                  value={skipExactInput}
                  onChange={(e) => setSkipExactInput(e.target.value)}
                  helperText="Vergul bilan ajrating (masalan: 0, 1)"
                />

                <Grid container spacing={1.5}>
                  <Grid size={{ xs: 6 }}>
                    <TextField
                      label="Bundan ko'p bo'lsa tegma"
                      type="number"
                      size="small"
                      fullWidth
                      value={skipIfCurrentGreaterThan}
                      onChange={(e) => setSkipIfCurrentGreaterThan(e.target.value)}
                    />
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <TextField
                      label="Bundan kam bo'lsa tegma"
                      type="number"
                      size="small"
                      fullWidth
                      value={skipIfCurrentLessThan}
                      onChange={(e) => setSkipIfCurrentLessThan(e.target.value)}
                    />
                  </Grid>
                </Grid>

                <FormControlLabel
                  control={
                    <Switch
                      checked={skipPaidUntilYearEnd}
                      onChange={(e) => setSkipPaidUntilYearEnd(e.target.checked)}
                    />
                  }
                  label="Yil oxirigacha to'lov qilganlarga tegmaslik"
                />

                <FormControlLabel
                  control={
                    <Switch
                      checked={includeTemporaryPersons}
                      onChange={(e) => setIncludeTemporaryPersons(e.target.checked)}
                    />
                  }
                  label="Vaqtincha ro'yxatdagilarni ham hisoblash"
                />

                <FormControlLabel
                  control={
                    <Switch
                      checked={excludeFrozen}
                      onChange={(e) => setExcludeFrozen(e.target.checked)}
                    />
                  }
                  label="Muzlatilgan abonentlarni chiqarib tashlash"
                />

                <Button
                  variant="contained"
                  size="large"
                  startIcon={startingJob ? <CircularProgress size={18} color="inherit" /> : <PlayArrowRoundedIcon />}
                  disabled={startingJob || !mahallaId}
                  onClick={handleStartAnalysis}
                >
                  Tahlil jobini ishga tushirish
                </Button>
              </Stack>
            </CardContent>
          </Card>

          {/* ── Oxirgi joblar ro'yxati ──────────────────────────────── */}
          <Card variant="outlined" sx={{ mt: 2 }}>
            <CardContent>
              <Typography variant="h5" gutterBottom>
                Oxirgi joblar
              </Typography>
              <Stack spacing={1} sx={{ maxHeight: 300, overflowY: 'auto' }}>
                {runs.map((r) => {
                  const meta = STATUS_META[r.status] || { label: r.status, color: 'default' };
                  const isSelected = r._id === selectedRunId;
                  return (
                    <Paper
                      key={r._id}
                      variant="outlined"
                      onClick={() => {
                        setSelectedRunId(r._id);
                        setPaginationModel((p) => ({ ...p, page: 0 }));
                      }}
                      sx={{
                        p: 1.25,
                        cursor: 'pointer',
                        borderColor: isSelected ? 'primary.main' : undefined,
                        bgcolor: isSelected ? 'action.selected' : undefined,
                      }}
                    >
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Typography variant="subtitle2" noWrap sx={{ maxWidth: 180 }}>
                          {r.filters?.mahallaName || `Mahalla #${r.filters?.mahallaId}`}
                        </Typography>
                        <Chip size="small" color={meta.color} label={meta.label} />
                      </Stack>
                      <Typography variant="caption" color="text.secondary" display="block">
                        {new Date(r.createdAt).toLocaleString()} • Tavsiya: {r.recommendedCount} / Jami: {r.totalEvaluated}
                      </Typography>
                    </Paper>
                  );
                })}
                {runs.length === 0 && (
                  <Typography variant="body2" color="text.secondary">
                    Hali joblar ishga tushirilmagan
                  </Typography>
                )}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* ── 2. Tanlangan Job Hisoboti va Tasdiqlash ─────────────────── */}
        <Grid size={{ xs: 12, lg: 8 }}>
          {selectedRun ? (
            <Stack spacing={2}>
              <Card variant="outlined">
                <CardContent>
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    justifyContent="space-between"
                    alignItems={{ sm: 'center' }}
                    spacing={1.5}
                  >
                    <Box>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Typography variant="h4">
                          {selectedRun.filters?.mahallaName || `Mahalla #${selectedRun.filters?.mahallaId}`}
                        </Typography>
                        <Chip
                          size="small"
                          color={(STATUS_META[selectedRun.status] || { color: 'default' }).color}
                          label={(STATUS_META[selectedRun.status] || { label: selectedRun.status }).label}
                        />
                      </Stack>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        {selectedRun.message}
                      </Typography>
                    </Box>

                    <Stack direction="row" spacing={1} flexWrap="wrap">
                      {isRunBusy && (
                        <Button
                          variant="outlined"
                          color="error"
                          startIcon={<StopRoundedIcon />}
                          onClick={handleStopJob}
                        >
                          To'xtatish
                        </Button>
                      )}
                      {(selectedRun.diskPath || selectedRun.telegramFileId) && (
                        <Button
                          variant="outlined"
                          startIcon={downloading ? <CircularProgress size={16} /> : <FileDownloadOutlinedIcon />}
                          disabled={downloading}
                          onClick={handleDownloadExcel}
                        >
                          Excelni yuklab olish
                        </Button>
                      )}
                      {selectedRun.status !== 'running' &&
                        selectedRun.status !== 'queued' &&
                        selectedRun.status !== 'applying' && (
                          <Button
                            variant="contained"
                            color="success"
                            startIcon={applying ? <CircularProgress size={16} color="inherit" /> : <PictureAsPdfOutlinedIcon />}
                            disabled={applying}
                            onClick={handleApplyRun}
                          >
                            Tasdiqlab tizimga kiritish
                          </Button>
                        )}
                    </Stack>
                  </Stack>

                  {isRunBusy && (
                    <Box sx={{ mt: 2 }}>
                      <LinearProgress variant="determinate" value={selectedRun.progress || 0} />
                    </Box>
                  )}

                  <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ mt: 2 }}>
                    <Chip label={`Jami ko'rildi: ${selectedRun.totalEvaluated}`} />
                    <Chip color="primary" label={`Tavsiya etiladi: ${selectedRun.recommendedCount}`} />
                    <Chip color="warning" label={`Ogohlantirish (Dublikat): ${selectedRun.warningCount}`} />
                    <Chip variant="outlined" label={`O'tkazib yuborildi: ${selectedRun.skippedCount}`} />
                    <Chip color="default" label={`Admin bekor qilgan: ${selectedRun.excludedCount}`} />
                    {selectedRun.appliedCount > 0 && (
                      <Chip color="success" label={`Kiritildi: ${selectedRun.appliedCount}`} />
                    )}
                    {selectedRun.applyFailedCount > 0 && (
                      <Chip color="error" label={`Xato: ${selectedRun.applyFailedCount}`} />
                    )}
                  </Stack>

                  {selectedRun.telegramSkippedReason && (
                    <Alert severity="info" sx={{ mt: 1.5 }}>
                      {selectedRun.telegramSkippedReason}
                    </Alert>
                  )}
                </CardContent>
              </Card>

              <Card variant="outlined">
                <CardContent>
                  <Stack
                    direction={{ xs: 'column', md: 'row' }}
                    justifyContent="space-between"
                    alignItems={{ md: 'center' }}
                    spacing={1.5}
                    sx={{ mb: 1.5 }}
                  >
                    <Tabs
                      value={statusFilter}
                      onChange={(_, val) => {
                        setStatusFilter(val);
                        setPaginationModel((p) => ({ ...p, page: 0 }));
                      }}
                    >
                      <Tab value="recommended" label={`Tavsiya (${selectedRun.recommendedCount})`} />
                      <Tab value="warning" label={`Ogohlantirish (${selectedRun.warningCount})`} />
                      <Tab value="skipped" label={`Kiritilmadi (${selectedRun.skippedCount})`} />
                      <Tab value="all" label={`Barchasi (${selectedRun.totalEvaluated})`} />
                    </Tabs>

                    <Stack direction="row" spacing={1}>
                      <TextField
                        size="small"
                        placeholder="F.I.Sh, hisob raqami, kadastr..."
                        value={search}
                        onChange={(e) => {
                          setSearch(e.target.value);
                          setPaginationModel((p) => ({ ...p, page: 0 }));
                        }}
                      />
                      <Button
                        size="small"
                        variant="outlined"
                        color="error"
                        onClick={() => handleBulkExclude(true)}
                      >
                        Qo'shilmasin
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        color="primary"
                        onClick={() => handleBulkExclude(false)}
                      >
                        Qayta qo'shish
                      </Button>
                    </Stack>
                  </Stack>

                  <Box sx={{ height: 540, width: '100%' }}>
                    <DataGrid
                      rows={items}
                      getRowId={(r) => r._id}
                      columns={columns}
                      rowCount={itemsTotal}
                      loading={loadingItems}
                      paginationMode="server"
                      paginationModel={paginationModel}
                      onPaginationModelChange={setPaginationModel}
                      pageSizeOptions={[25, 50, 100]}
                      checkboxSelection
                      disableRowSelectionOnClick
                      rowSelectionModel={selectionModel}
                      onRowSelectionModelChange={(m) => setSelectionModel(m)}
                      density="compact"
                    />
                  </Box>
                </CardContent>
              </Card>
            </Stack>
          ) : (
            <Alert severity="info">
              Chap tomondan mahallani tanlab jobni ishga tushiring yoki oxirgi joblardan birini tanlang.
            </Alert>
          )}
        </Grid>
      </Grid>

      {/* ── Tahrirlangan Excelni Import Qilish Modali ─────────────────── */}
      <Dialog open={importOpen} onClose={() => setImportOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Hisobot Excelini import qilish (PDF yaratib tizimga kiritish)</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Alert severity="info">
              Yuklab olingan hisobot Excelidan keraksiz qatorlarni olib tashlab, faqat yashovchi soni ko'payishi kerak
              bo'lgan abonentlarni qoldirib yuklang. Tizim MVD keshidagi ma'lumot asosida PDF yaratib TozaMakonga kiritadi.
            </Alert>

            <Stack direction="row" spacing={2} alignItems="center">
              <Button variant="contained" component="label" disabled={importLoading}>
                Excel faylni tanlash
                <input type="file" hidden accept=".xlsx,.xls" onChange={handleExcelFileSelected} />
              </Button>
              <FormControlLabel
                control={
                  <Switch
                    checked={importIncludeTemp}
                    onChange={(e) => setImportIncludeTemp(e.target.checked)}
                  />
                }
                label="PDF ga vaqtincha ro'yxatdagilarni ham qo'shish"
              />
              {importLoading && <CircularProgress size={24} />}
            </Stack>

            {importPreview && (
              <Box>
                <Stack direction="row" spacing={1} sx={{ mb: 1.5 }}>
                  <Chip label={`Jami qator: ${importPreview.totalRows}`} />
                  <Chip color="success" label={`Yaroqli: ${importPreview.validCount}`} />
                  <Chip color="error" label={`Xato / o'tkaziladi: ${importPreview.invalidCount}`} />
                </Stack>

                <Box sx={{ maxHeight: 340, overflowY: 'auto' }}>
                  {importPreview.rows.map((r) => (
                    <Paper
                      key={r.rowIndex}
                      variant="outlined"
                      sx={{
                        p: 1,
                        mb: 0.75,
                        borderColor: r.valid ? 'success.light' : 'error.light',
                      }}
                    >
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Typography variant="body2" fontWeight={600}>
                          #{r.rowIndex} • {r.accountNumber} — {r.fio || 'Noma`lum'}
                        </Typography>
                        {r.valid ? (
                          <Stack direction="row" spacing={1} alignItems="center">
                            {!r.hasMvdCache && (
                              <Tooltip title="Keshda topilmadi, kiritish paytida MVD dan tortiladi">
                                <WarningAmberRoundedIcon color="warning" fontSize="small" />
                              </Tooltip>
                            )}
                            <Chip
                              size="small"
                              color="success"
                              label={`${r.currentInhabitantCnt} → ${r.proposedInhabitantCnt}`}
                            />
                          </Stack>
                        ) : (
                          <Chip size="small" color="error" label={r.error} />
                        )}
                      </Stack>
                    </Paper>
                  ))}
                </Box>
              </Box>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setImportOpen(false)}>Bekor qilish</Button>
          <Button
            variant="contained"
            color="success"
            disabled={importLoading || !importPreview || importPreview.validCount === 0}
            onClick={handleConfirmExcelImport}
          >
            Tasdiqlab kiritish ({importPreview?.validCount || 0} ta)
          </Button>
        </DialogActions>
      </Dialog>
    </MainCard>
  );
}
