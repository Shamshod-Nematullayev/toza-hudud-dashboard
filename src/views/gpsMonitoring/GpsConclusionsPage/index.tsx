import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  IconButton,
  InputAdornment,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Tooltip,
  Typography
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import {
  AssessmentOutlined,
  Autorenew,
  CalendarMonth,
  Cancel,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Close,
  FactCheckOutlined,
  HelpOutlineOutlined,
  LocalShippingOutlined,
  MapOutlined,
  PlayArrow,
  Search,
  WarningAmberOutlined
} from '@mui/icons-material';
import dayjs from 'dayjs';
import { toast } from 'react-toastify';
import api from 'utils/api';
import { lotinga } from 'helpers/lotinKiril';
import GpsVerificationDialog from '../AbonentsMap/GpsVerificationDialog';

const WEEKDAY_SHORT: Record<number, string> = {
  1: 'Du',
  2: 'Se',
  3: 'Chor',
  4: 'Pay',
  5: 'Juma',
  6: 'Sha',
  7: 'Yak'
};

interface DailyMahallaRow {
  date: string;
  weekday: number;
  mahallaId: number;
  mahallaName: string;
  calculated: boolean;
  scheduledVehicles: Array<{
    automobileId?: string;
    name: string;
    smartGpsUnitId?: number;
    role: 'PRIMARY' | 'REPLACEMENT' | 'HELPER' | 'RESCHEDULED';
    gpsPointsCount: number;
  }>;
  appliedOverrideNotes: string[];
  timeWindow: { startTime: string; endTime: string };
  totalAbonentsInMahalla: number;
  locatedAbonentsCount: number;
  visitedCount: number;
  notVisitedCount: number;
  uncertainCount: number;
  coveragePercent: number;
  source: string | null;
  warnings: string[];
  calculatedAt: string | null;
}

interface DailyAbonentLogRow {
  residentId: number;
  accountNumber?: string;
  fullName?: string;
  streetName?: string;
  homeNumber?: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  status: 'VISITED' | 'NOT_VISITED' | 'UNCERTAIN';
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  matchedVehicleName?: string;
  matchedSmartGpsUnitId?: number;
  checkedVehicles: string[];
  closestDistanceMeters: number;
  dwellTimeSeconds: number;
  vehicleStopped: boolean;
  visitFrom?: string;
  visitTo?: string;
  explanation: string;
}

interface PeriodReportResponse {
  startDate: string;
  endDate: string;
  kpis: {
    mahallasCount: number;
    scheduledMahallaDays: number;
    calculatedMahallaDays: number;
    totalExpectedChecks: number;
    totalVisitedChecks: number;
    totalNotVisitedChecks: number;
    totalUncertainChecks: number;
    overallServiceRatePercent: number;
  };
  mahallas: Array<{
    mahallaId: number;
    mahallaName: string;
    scheduledDaysCount: number;
    calculatedDaysCount: number;
    daysWithAnyVisit: number;
    locatedAbonentsCount: number;
    totalAbonentsInMahalla: number;
    totalExpectedChecks: number;
    totalVisitedChecks: number;
    totalNotVisitedChecks: number;
    totalUncertainChecks: number;
    serviceRatePercent: number;
    days: Array<{
      date: string;
      weekday: number;
      calculated: boolean;
      isFuture: boolean;
      vehicles: Array<{ name: string; role: string; smartGpsUnitId?: number; gpsPointsCount?: number }>;
      hasOverride: boolean;
      overrideNotes: string[];
      locatedAbonentsCount: number;
      visitedCount: number;
      notVisitedCount: number;
      uncertainCount: number;
      coveragePercent: number;
      warnings: string[];
    }>;
  }>;
}

interface MahallaMatrixResponse {
  mahallaId: number;
  mahallaName: string;
  defaultRadiusMeters: number;
  scheduledDates: Array<{
    date: string;
    weekday: number;
    vehicles: Array<{ name: string; role: string; smartGpsUnitId?: number }>;
    overrideNotes: string[];
  }>;
  abonents: Array<{
    residentId: number;
    accountNumber?: string;
    fullName?: string;
    streetName?: string;
    homeNumber?: string;
    lat: number;
    lng: number;
    radiusMeters: number;
    scheduledCount: number;
    calculatedCount: number;
    visitedCount: number;
    notVisitedCount: number;
    uncertainCount: number;
    serviceRatePercent: number;
    visitsByDate: Array<{
      date: string;
      weekday: number;
      status: 'VISITED' | 'NOT_VISITED' | 'UNCERTAIN' | 'PENDING';
      closestDistanceMeters?: number;
      visitFrom?: string;
      visitTo?: string;
      matchedVehicleName?: string;
      matchedSmartGpsUnitId?: number;
      explanation?: string;
    }>;
  }>;
}

export default function GpsConclusionsPage() {
  const theme = useTheme();
  const [tab, setTab] = useState<'daily' | 'period'>('daily');

  // Mahallalar lug'ati
  const [mahallaOptions, setMahallaOptions] = useState<Array<{ id: number; name: string }>>([]);

  // ─── 1. KUNLIK REJIM STATE'LARI ───
  const [dailyDate, setDailyDate] = useState<string>(dayjs().subtract(1, 'day').format('YYYY-MM-DD'));
  const [dailyRows, setDailyRows] = useState<DailyMahallaRow[]>([]);
  const [dailyKpis, setDailyKpis] = useState({
    scheduledMahallasCount: 0,
    calculatedMahallasCount: 0,
    locatedAbonentsTotal: 0,
    visitedTotal: 0,
    notVisitedTotal: 0,
    uncertainTotal: 0,
    coveragePercent: 0
  });
  const [dailyLoading, setDailyLoading] = useState(false);
  const [runningCalc, setRunningCalc] = useState(false);
  const [dailySearch, setDailySearch] = useState('');

  // Kunlik mahalla ichidagi abonentlar dialogi
  const [detailMahalla, setDetailMahalla] = useState<{
    mahallaId: number;
    mahallaName: string;
    date: string;
    defaultUnitId?: number;
  } | null>(null);
  const [detailLogs, setDetailLogs] = useState<DailyAbonentLogRow[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailStatusFilter, setDetailStatusFilter] = useState<'ALL' | 'NOT_VISITED' | 'VISITED' | 'UNCERTAIN'>('NOT_VISITED');
  const [detailSearch, setDetailSearch] = useState('');

  // ─── 2. DAVRIY REJIM (4 HAFTA) STATE'LARI ───
  const [periodStart, setPeriodStart] = useState<string>(dayjs().subtract(27, 'day').format('YYYY-MM-DD'));
  const [periodEnd, setPeriodEnd] = useState<string>(dayjs().format('YYYY-MM-DD'));
  const [periodMahallas, setPeriodMahallas] = useState<Array<{ id: number; name: string }>>([]);
  const [autoCalcMissing, setAutoCalcMissing] = useState<boolean>(true);
  const [periodLoading, setPeriodLoading] = useState(false);
  const [periodData, setPeriodData] = useState<PeriodReportResponse | null>(null);

  // Davriy mahalla abonentlar matritsasi dialogi
  const [matrixOpen, setMatrixOpen] = useState(false);
  const [matrixLoading, setMatrixLoading] = useState(false);
  const [matrixData, setMatrixData] = useState<MahallaMatrixResponse | null>(null);
  const [matrixSearch, setMatrixSearch] = useState('');
  const [matrixFilterOnlyMissed, setMatrixFilterOnlyMissed] = useState(false);

  // Xaritada "Ilon izi" tekshiruv dialogi
  const [mapVerifyOpen, setMapVerifyOpen] = useState(false);
  const [mapVerifyTarget, setMapVerifyTarget] = useState<{
    residentId?: number;
    mahallaId?: number;
    serviceRadiusMeters?: number;
    lat: number;
    lng: number;
    fullName?: string;
    accountNumber?: string;
    address?: string;
  } | null>(null);
  const [mapVerifyDate, setMapVerifyDate] = useState<string | undefined>(undefined);
  const [mapVerifyVehicleId, setMapVerifyVehicleId] = useState<number | undefined>(undefined);

  useEffect(() => {
    api
      .get('/mahallas', { params: { page: 1, limit: 1000 } })
      .then(({ data }) => {
        setMahallaOptions((data?.data || []).map((m: any) => ({ id: Number(m.id), name: String(m.name || '') })));
      })
      .catch(() => {});
  }, []);

  const loadDailyConclusions = useCallback(async () => {
    setDailyLoading(true);
    try {
      const { data } = await api.get('/gps/conclusions/daily', {
        params: { date: dailyDate }
      });
      setDailyRows(data.data || []);
      if (data.kpis) setDailyKpis(data.kpis);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Kunlik xulosalarni yuklashda xatolik');
    } finally {
      setDailyLoading(false);
    }
  }, [dailyDate]);

  useEffect(() => {
    if (tab === 'daily') {
      loadDailyConclusions();
    }
  }, [tab, loadDailyConclusions]);

  const handleRunDailyCalculation = async (forceRecalculate: boolean) => {
    setRunningCalc(true);
    try {
      const { data } = await api.post('/gps/conclusions/run', {
        startDate: dailyDate,
        endDate: dailyDate,
        startTime: '00:00',
        endTime: '23:59',
        forceRecalculate
      });
      toast.success(
        `Hisoblandi: ${data.data?.processedSlots || 0} ta mahalla (${data.data?.visitedTotal || 0} ta xizmat ko'rsatilgan, ${data.data?.notVisitedTotal || 0} ta kirmagan)`
      );
      loadDailyConclusions();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'GPS xulosani hisoblashda xatolik');
    } finally {
      setRunningCalc(false);
    }
  };

  const openDailyAbonentDetails = async (
    mahallaId: number,
    mahallaName: string,
    date: string,
    initialStatus: 'ALL' | 'NOT_VISITED' | 'VISITED' | 'UNCERTAIN' = 'NOT_VISITED',
    defaultUnitId?: number
  ) => {
    setDetailMahalla({ mahallaId, mahallaName, date, defaultUnitId });
    setDetailStatusFilter(initialStatus);
    setDetailSearch('');
    setDetailLoading(true);
    try {
      const { data } = await api.get(`/gps/conclusions/daily/${mahallaId}/abonents`, {
        params: { date, status: 'ALL' }
      });
      setDetailLogs(data.data || []);
    } catch {
      toast.error('Abonentlar xulosasini yuklab bo‘lmadi');
      setDetailLogs([]);
    } finally {
      setDetailLoading(false);
    }
  };

  const filteredDetailLogs = useMemo(() => {
    const q = detailSearch.trim().toLowerCase();
    return detailLogs.filter((l) => {
      if (detailStatusFilter !== 'ALL' && l.status !== detailStatusFilter) return false;
      if (!q) return true;
      return (
        (l.fullName || '').toLowerCase().includes(q) ||
        (l.accountNumber || '').toLowerCase().includes(q) ||
        (l.streetName || '').toLowerCase().includes(q) ||
        (l.homeNumber || '').toLowerCase().includes(q)
      );
    });
  }, [detailLogs, detailStatusFilter, detailSearch]);

  const filteredDailyRows = useMemo(() => {
    const q = dailySearch.trim().toLowerCase();
    if (!q) return dailyRows;
    return dailyRows.filter(
      (r) =>
        lotinga(r.mahallaName || '')
          .toLowerCase()
          .includes(q) || r.scheduledVehicles.some((v) => v.name.toLowerCase().includes(q))
    );
  }, [dailyRows, dailySearch]);

  // ─── DAVRIY TAHLIL FUNKSIYALARI ───
  const setQuickRange = (preset: '2w' | '4w' | 'thisMonth' | 'prevMonth') => {
    if (preset === '2w') {
      setPeriodStart(dayjs().subtract(13, 'day').format('YYYY-MM-DD'));
      setPeriodEnd(dayjs().format('YYYY-MM-DD'));
    } else if (preset === '4w') {
      setPeriodStart(dayjs().subtract(27, 'day').format('YYYY-MM-DD'));
      setPeriodEnd(dayjs().format('YYYY-MM-DD'));
    } else if (preset === 'thisMonth') {
      setPeriodStart(dayjs().startOf('month').format('YYYY-MM-DD'));
      setPeriodEnd(dayjs().format('YYYY-MM-DD'));
    } else {
      const prev = dayjs().subtract(1, 'month');
      setPeriodStart(prev.startOf('month').format('YYYY-MM-DD'));
      setPeriodEnd(prev.endOf('month').format('YYYY-MM-DD'));
    }
  };

  const handleLoadPeriodReport = async (forceRecalculate = false) => {
    setPeriodLoading(true);
    try {
      const { data } = await api.post('/gps/conclusions/period-report', {
        startDate: periodStart,
        endDate: periodEnd,
        ...(periodMahallas.length > 0 ? { mahallaIds: periodMahallas.map((m) => m.id) } : {}),
        autoCalculateMissing: autoCalcMissing,
        forceRecalculate
      });
      setPeriodData(data.data || null);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Davriy hisobotni olishda xatolik');
    } finally {
      setPeriodLoading(false);
    }
  };

  const handleOpenMahallaMatrix = async (mahallaId: number) => {
    setMatrixOpen(true);
    setMatrixLoading(true);
    setMatrixData(null);
    setMatrixSearch('');
    setMatrixFilterOnlyMissed(false);
    try {
      const { data } = await api.get(`/gps/conclusions/period-mahalla/${mahallaId}/abonents`, {
        params: {
          startDate: periodStart,
          endDate: periodEnd
        }
      });
      setMatrixData(data.data || null);
    } catch {
      toast.error("Mahalla abonentlar matritsasini yuklab bo'lmadi");
    } finally {
      setMatrixLoading(false);
    }
  };

  const filteredMatrixAbonents = useMemo(() => {
    if (!matrixData) return [];
    const q = matrixSearch.trim().toLowerCase();
    return matrixData.abonents.filter((a) => {
      if (matrixFilterOnlyMissed && a.notVisitedCount === 0) return false;
      if (!q) return true;
      return (
        (a.fullName || '').toLowerCase().includes(q) ||
        (a.accountNumber || '').toLowerCase().includes(q) ||
        (a.streetName || '').toLowerCase().includes(q) ||
        (a.homeNumber || '').toLowerCase().includes(q)
      );
    });
  }, [matrixData, matrixSearch, matrixFilterOnlyMissed]);

  const openTrackModal = (params: {
    residentId?: number;
    mahallaId: number;
    mahallaName: string;
    radiusMeters: number;
    lat: number;
    lng: number;
    fullName?: string;
    accountNumber?: string;
    streetName?: string;
    homeNumber?: string;
    date: string;
    vehicleUnitId?: number;
  }) => {
    setMapVerifyTarget({
      residentId: params.residentId,
      mahallaId: params.mahallaId,
      serviceRadiusMeters: params.radiusMeters,
      lat: params.lat,
      lng: params.lng,
      fullName: params.fullName,
      accountNumber: params.accountNumber,
      address: [lotinga(params.mahallaName), params.streetName, params.homeNumber].filter(Boolean).join(', ')
    });
    setMapVerifyDate(params.date);
    setMapVerifyVehicleId(params.vehicleUnitId);
    setMapVerifyOpen(true);
  };

  return (
    <Stack spacing={2}>
      {/* Yuqori sarlavha va rejim yorliqlari */}
      <Paper
        elevation={0}
        sx={{
          p: 2.5,
          pb: 0,
          borderRadius: 2.5,
          border: '1px solid',
          borderColor: 'divider',
          background:
            theme.palette.mode === 'dark'
              ? 'linear-gradient(135deg, rgba(15,23,42,0.92) 0%, rgba(30,41,59,0.75) 100%)'
              : 'linear-gradient(135deg, #f8fafc 0%, #eef2f6 100%)'
        }}
      >
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 2 }}>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: alpha('#15803d', 0.14),
              color: '#15803d',
              border: '1px solid',
              borderColor: alpha('#15803d', 0.3)
            }}
          >
            <FactCheckOutlined />
          </Box>
          <Box>
            <Typography variant="h3" sx={{ fontWeight: 800, letterSpacing: -0.2 }}>
              GPS xulosalar va davriy tahlil
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Har sutka yakunidagi (00:00–23:59) avtomatik GPS xulosalari hamda ko‘p haftalik (masalan, 4 hafta) grafik bajarilishi tahlili
            </Typography>
          </Box>
        </Stack>

        <Tabs value={tab} onChange={(_, v) => setTab(v)}>
          <Tab
            value="daily"
            icon={<FactCheckOutlined fontSize="small" />}
            iconPosition="start"
            label="Kunlik xulosalar (Mahalla va abonent kesimida)"
            sx={{ textTransform: 'none', fontWeight: 700 }}
          />
          <Tab
            value="period"
            icon={<AssessmentOutlined fontSize="small" />}
            iconPosition="start"
            label="Davriy tahlil (4 hafta / Smena davomati)"
            sx={{ textTransform: 'none', fontWeight: 700 }}
          />
        </Tabs>
      </Paper>

      {/* ════════════════════════════════════════════════════════════════════════
          1-TAB: KUNLIK XULOSALAR
          ════════════════════════════════════════════════════════════════════════ */}
      {tab === 'daily' && (
        <>
          <Paper elevation={0} sx={{ p: 2, borderRadius: 2.5, border: '1px solid', borderColor: 'divider' }}>
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={1.5}
              sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', md: 'center' } }}
            >
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 0.75 }}>
                <IconButton size="small" onClick={() => setDailyDate((d) => dayjs(d).subtract(1, 'day').format('YYYY-MM-DD'))}>
                  <ChevronLeft />
                </IconButton>
                <TextField
                  size="small"
                  type="date"
                  label="Tekshiruv sanasi"
                  value={dailyDate}
                  onChange={(e) => setDailyDate(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                  sx={{ width: 165 }}
                />
                <IconButton size="small" onClick={() => setDailyDate((d) => dayjs(d).add(1, 'day').format('YYYY-MM-DD'))}>
                  <ChevronRight />
                </IconButton>

                <Chip
                  size="small"
                  clickable
                  label="Kecha"
                  color={dailyDate === dayjs().subtract(1, 'day').format('YYYY-MM-DD') ? 'primary' : 'default'}
                  variant={dailyDate === dayjs().subtract(1, 'day').format('YYYY-MM-DD') ? 'filled' : 'outlined'}
                  onClick={() => setDailyDate(dayjs().subtract(1, 'day').format('YYYY-MM-DD'))}
                />
                <Chip
                  size="small"
                  clickable
                  label="Bugun"
                  color={dailyDate === dayjs().format('YYYY-MM-DD') ? 'primary' : 'default'}
                  variant={dailyDate === dayjs().format('YYYY-MM-DD') ? 'filled' : 'outlined'}
                  onClick={() => setDailyDate(dayjs().format('YYYY-MM-DD'))}
                />

                <TextField
                  size="small"
                  placeholder="Mahalla yoki texnika qidirish..."
                  value={dailySearch}
                  onChange={(e) => setDailySearch(e.target.value)}
                  sx={{ minWidth: 220 }}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <Search fontSize="small" />
                        </InputAdornment>
                      )
                    }
                  }}
                />
              </Stack>

              <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
                <Button
                  variant="contained"
                  color="success"
                  disabled={runningCalc}
                  startIcon={runningCalc ? <CircularProgress size={16} color="inherit" /> : <PlayArrow />}
                  onClick={() => handleRunDailyCalculation(false)}
                  sx={{ fontWeight: 700, textTransform: 'none', bgcolor: '#15803d', '&:hover': { bgcolor: '#166534' } }}
                >
                  Xulosani olish (00:00–23:59)
                </Button>
                <Button
                  variant="outlined"
                  disabled={runningCalc}
                  startIcon={<Autorenew />}
                  onClick={() => handleRunDailyCalculation(true)}
                  sx={{ fontWeight: 700, textTransform: 'none' }}
                >
                  Qayta hisoblash
                </Button>
              </Stack>
            </Stack>
          </Paper>

          {/* Kunlik KPI bloklari */}
          <Grid container spacing={1.5}>
            {[
              {
                label: 'Grafikdagi mahallalar',
                value: `${dailyKpis.calculatedMahallasCount} / ${dailyKpis.scheduledMahallasCount}`,
                sub: 'Hisoblangan / Rejada',
                color: theme.palette.text.primary
              },
              {
                label: 'Tekshirilgan abonentlar',
                value: dailyKpis.locatedAbonentsTotal.toLocaleString(),
                sub: 'GPS nuqtasi bor xonadonlar',
                color: '#0284c7'
              },
              {
                label: 'Xizmat ko‘rsatilgan',
                value: dailyKpis.visitedTotal.toLocaleString(),
                sub: 'Radius ichiga kirgan',
                color: '#15803d'
              },
              {
                label: 'Xizmat ko‘rsatilmagan',
                value: dailyKpis.notVisitedTotal.toLocaleString(),
                sub: 'Kirmay ketilgan holatlar',
                color: '#b91c1c'
              },
              {
                label: 'Umumiy qamrov',
                value: `${dailyKpis.coveragePercent}%`,
                sub: dailyKpis.uncertainTotal > 0 ? `Noaniq: ${dailyKpis.uncertainTotal} ta` : '24 soatlik tahlil',
                color: dailyKpis.coveragePercent >= 80 ? '#15803d' : dailyKpis.coveragePercent >= 50 ? '#d97706' : '#b91c1c'
              }
            ].map((item, idx) => (
              <Grid key={idx} size={{ xs: 6, sm: 4, md: 2.4 }}>
                <Paper elevation={0} sx={{ p: 1.75, borderRadius: 2, border: '1px solid', borderColor: 'divider', height: '100%' }}>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    {item.label}
                  </Typography>
                  <Typography
                    variant="h3"
                    sx={{
                      fontWeight: 800,
                      my: 0.25,
                      color: item.color,
                      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace'
                    }}
                  >
                    {item.value}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {item.sub}
                  </Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>

          {/* Mahallalar bo'yicha kunlik jadval */}
          <Paper elevation={0} sx={{ borderRadius: 2.5, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
            {(dailyLoading || runningCalc) && <LinearProgress />}
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Mahalla</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Texnika (Grafik + Tuzatishlar)</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      GPS nuqtali
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      Xizmat ko‘rsatildi
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      Ko‘rsatilmadi
                    </TableCell>
                    <TableCell sx={{ fontWeight: 700, minWidth: 165 }}>Qamrov foizi</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      Tafsilot
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {!dailyLoading && filteredDailyRows.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.5 }}>
                          {dayjs(dailyDate).format('DD.MM.YYYY')} sanasi uchun grafikda xizmat ko‘rsatiladigan mahallalar topilmadi
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Tashriflar grafikida ushbu hafta kuniga biriktirilgan mahallalar borligini tekshiring yoki boshqa sanani tanlang.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}

                  {filteredDailyRows.map((row) => {
                    const firstUnitId = row.scheduledVehicles.find((v) => v.smartGpsUnitId)?.smartGpsUnitId;
                    return (
                      <TableRow key={row.mahallaId} hover>
                        <TableCell>
                          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                            <Typography variant="body2" sx={{ fontWeight: 700 }}>
                              {lotinga(row.mahallaName)}
                            </Typography>
                            {row.warnings.length > 0 && (
                              <Tooltip title={row.warnings.join(' | ')}>
                                <WarningAmberOutlined fontSize="small" color="warning" />
                              </Tooltip>
                            )}
                          </Stack>
                          {row.appliedOverrideNotes.length > 0 && (
                            <Typography variant="caption" color="warning.main" sx={{ display: 'block', fontWeight: 600 }}>
                              ⚡ {row.appliedOverrideNotes.join('; ')}
                            </Typography>
                          )}
                        </TableCell>

                        <TableCell>
                          <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', gap: 0.5 }}>
                            {row.scheduledVehicles.map((v, i) => (
                              <Chip
                                key={i}
                                size="small"
                                icon={<LocalShippingOutlined sx={{ fontSize: '14px !important' }} />}
                                label={`${v.name}${row.calculated ? ` (${v.gpsPointsCount})` : ''}`}
                                color={v.role !== 'PRIMARY' ? 'warning' : 'default'}
                                variant="outlined"
                                sx={{ fontFamily: 'monospace', fontWeight: 700, height: 22 }}
                              />
                            ))}
                          </Stack>
                        </TableCell>

                        <TableCell align="right" sx={{ fontFamily: 'monospace', fontWeight: 700 }}>
                          {row.calculated ? row.locatedAbonentsCount : '—'}
                        </TableCell>

                        <TableCell align="right" sx={{ fontFamily: 'monospace', fontWeight: 800, color: '#15803d' }}>
                          {row.calculated ? row.visitedCount : '—'}
                        </TableCell>

                        <TableCell align="right">
                          {row.calculated ? (
                            <Chip
                              size="small"
                              clickable
                              color={row.notVisitedCount > 0 ? 'error' : 'default'}
                              variant={row.notVisitedCount > 0 ? 'filled' : 'outlined'}
                              label={row.notVisitedCount}
                              onClick={() => openDailyAbonentDetails(row.mahallaId, row.mahallaName, row.date, 'NOT_VISITED', firstUnitId)}
                              sx={{ fontFamily: 'monospace', fontWeight: 800, minWidth: 44, height: 22 }}
                            />
                          ) : (
                            '—'
                          )}
                        </TableCell>

                        <TableCell>
                          {!row.calculated ? (
                            <Chip size="small" variant="outlined" label="Hali hisoblanmagan" sx={{ height: 22 }} />
                          ) : (
                            <Stack spacing={0.5}>
                              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                                <Typography variant="caption" sx={{ fontFamily: 'monospace', fontWeight: 800 }}>
                                  {row.coveragePercent}%
                                </Typography>
                                {row.uncertainCount > 0 && (
                                  <Typography variant="caption" color="warning.main">
                                    {row.uncertainCount} noaniq
                                  </Typography>
                                )}
                              </Stack>
                              <Box sx={{ width: '100%', height: 6, borderRadius: 3, bgcolor: 'action.hover', overflow: 'hidden' }}>
                                <Box
                                  sx={{
                                    width: `${Math.min(100, row.coveragePercent)}%`,
                                    height: '100%',
                                    bgcolor: row.coveragePercent >= 80 ? '#15803d' : row.coveragePercent >= 50 ? '#d97706' : '#b91c1c'
                                  }}
                                />
                              </Box>
                            </Stack>
                          )}
                        </TableCell>

                        <TableCell align="right">
                          <Button
                            size="small"
                            variant="outlined"
                            disabled={!row.calculated || row.locatedAbonentsCount === 0}
                            onClick={() =>
                              openDailyAbonentDetails(
                                row.mahallaId,
                                row.mahallaName,
                                row.date,
                                row.notVisitedCount > 0 ? 'NOT_VISITED' : 'ALL',
                                firstUnitId
                              )
                            }
                            sx={{ textTransform: 'none', fontWeight: 700 }}
                          >
                            Abonentlar
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </>
      )}

      {/* ════════════════════════════════════════════════════════════════════════
          2-TAB: DAVRIY TAHLIL (4 HAFTA / 8 REJA KUNI)
          ════════════════════════════════════════════════════════════════════════ */}
      {tab === 'period' && (
        <>
          <Paper elevation={0} sx={{ p: 2.25, borderRadius: 2.5, border: '1px solid', borderColor: 'divider' }}>
            <Grid container spacing={1.5} sx={{ alignItems: 'center' }}>
              <Grid size={{ xs: 12, sm: 6, md: 2.5 }}>
                <TextField
                  fullWidth
                  size="small"
                  type="date"
                  label="Boshlanish sanasi"
                  value={periodStart}
                  onChange={(e) => setPeriodStart(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6, md: 2.5 }}>
                <TextField
                  fullWidth
                  size="small"
                  type="date"
                  label="Tugash sanasi"
                  value={periodEnd}
                  onChange={(e) => setPeriodEnd(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <Autocomplete
                  multiple
                  size="small"
                  options={mahallaOptions}
                  value={periodMahallas}
                  onChange={(_, v) => setPeriodMahallas(v)}
                  getOptionLabel={(o) => lotinga(o.name)}
                  isOptionEqualToValue={(a, b) => a.id === b.id}
                  renderInput={(params) => (
                    <TextField {...params} label="Mahallalar (bo‘sh qolsa barchasi)" placeholder="Barcha mahallalar" />
                  )}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 3 }} sx={{ display: 'flex', gap: 1 }}>
                <Button
                  fullWidth
                  variant="contained"
                  disabled={periodLoading}
                  startIcon={periodLoading ? <CircularProgress size={16} color="inherit" /> : <CalendarMonth />}
                  onClick={() => handleLoadPeriodReport(false)}
                  sx={{ fontWeight: 700, textTransform: 'none', py: 0.9 }}
                >
                  {periodLoading ? 'Tahlil qilinmoqda...' : 'Davrni tahlil qilish'}
                </Button>
              </Grid>
            </Grid>

            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={1.5}
              sx={{
                mt: 1.5,
                pt: 1.25,
                borderTop: '1px dashed',
                borderColor: 'divider',
                justifyContent: 'space-between',
                alignItems: { xs: 'flex-start', md: 'center' }
              }}
            >
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 0.5 }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                  Tezkor oraliqlar:
                </Typography>
                <Chip size="small" clickable label="Oxirgi 2 hafta" onClick={() => setQuickRange('2w')} />
                <Chip
                  size="small"
                  clickable
                  color="primary"
                  variant="outlined"
                  label="Oxirgi 4 hafta"
                  onClick={() => setQuickRange('4w')}
                />
                <Chip size="small" clickable label="Shu oy" onClick={() => setQuickRange('thisMonth')} />
                <Chip size="small" clickable label="O‘tgan oy" onClick={() => setQuickRange('prevMonth')} />
              </Stack>

              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                <FormControlLabel
                  control={<Checkbox size="small" checked={autoCalcMissing} onChange={(e) => setAutoCalcMissing(e.target.checked)} />}
                  label={
                    <Typography variant="caption" sx={{ fontWeight: 600 }}>
                      Hisoblanmagan o‘tgan kunlarni SmartGPS’dan avtomatik hisoblab to‘ldirish
                    </Typography>
                  }
                />
                {periodData && (
                  <Button
                    size="small"
                    color="warning"
                    variant="outlined"
                    disabled={periodLoading}
                    startIcon={<Autorenew fontSize="small" />}
                    onClick={() => handleLoadPeriodReport(true)}
                    sx={{ textTransform: 'none', fontWeight: 700 }}
                  >
                    Davrni qayta hisoblash
                  </Button>
                )}
              </Stack>
            </Stack>
          </Paper>

          {!periodData && !periodLoading && (
            <Paper elevation={0} sx={{ p: 5, textAlign: 'center', borderRadius: 2.5, border: '1px solid', borderColor: 'divider' }}>
              <Typography variant="h4" sx={{ fontWeight: 800, mb: 1 }}>
                Ko‘p haftalik grafik bajarilishi tahlili
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 560, mx: 'auto', mb: 2.5 }}>
                Sanalar oralig‘ini (masalan, 4 haftani) tanlab «Davrni tahlil qilish» tugmasini bosing. Tizim grafik va kiritilgan
                tuzatishlar asosida har bir mahallaga necha kun kelishi kerak bo‘lganini hamda aynan qaysi sanalarda xizmat ko‘rsatilganini
                aniqlab beradi.
              </Typography>
              <Button
                variant="contained"
                startIcon={<CalendarMonth />}
                onClick={() => handleLoadPeriodReport(false)}
                sx={{ fontWeight: 700, textTransform: 'none' }}
              >
                {dayjs(periodStart).format('DD.MM.YYYY')} — {dayjs(periodEnd).format('DD.MM.YYYY')} davrini tekshirish
              </Button>
            </Paper>
          )}

          {periodLoading && <LinearProgress />}

          {periodData && (
            <>
              <Grid container spacing={1.5}>
                {[
                  { label: 'Mahallalar soni', value: periodData.kpis.mahallasCount, color: theme.palette.text.primary },
                  {
                    label: 'Jami mahalla-reja kunlari',
                    value: `${periodData.kpis.calculatedMahallaDays} / ${periodData.kpis.scheduledMahallaDays}`,
                    color: '#0284c7'
                  },
                  {
                    label: 'Tasdiqlangan xonadon-tashriflar',
                    value: periodData.kpis.totalVisitedChecks.toLocaleString(),
                    color: '#15803d'
                  },
                  {
                    label: 'Qolib ketgan xonadon-tashriflar',
                    value: periodData.kpis.totalNotVisitedChecks.toLocaleString(),
                    color: '#b91c1c'
                  },
                  {
                    label: 'Davriy bajarilish foizi',
                    value: `${periodData.kpis.overallServiceRatePercent}%`,
                    color: periodData.kpis.overallServiceRatePercent >= 80 ? '#15803d' : '#d97706'
                  }
                ].map((k, idx) => (
                  <Grid key={idx} size={{ xs: 6, sm: 4, md: 2.4 }}>
                    <Paper elevation={0} sx={{ p: 1.75, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                        {k.label}
                      </Typography>
                      <Typography variant="h3" sx={{ fontWeight: 800, fontFamily: 'monospace', color: k.color, mt: 0.25 }}>
                        {k.value}
                      </Typography>
                    </Paper>
                  </Grid>
                ))}
              </Grid>

              <Paper elevation={0} sx={{ borderRadius: 2.5, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700 }}>Mahalla</TableCell>
                        <TableCell align="center" sx={{ fontWeight: 700 }}>
                          Reja kunlari
                        </TableCell>
                        <TableCell align="center" sx={{ fontWeight: 700 }}>
                          Texnika borgan kunlar
                        </TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>Reja kunlari davomati (Sana ustiga bosing)</TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>
                          O‘rtacha qamrov
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>
                          Abonentlar matritsasi
                        </TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {periodData.mahallas.map((m) => (
                        <TableRow key={m.mahallaId} hover>
                          <TableCell>
                            <Typography variant="body2" sx={{ fontWeight: 700 }}>
                              {lotinga(m.mahallaName)}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              GPS nuqtali: {m.locatedAbonentsCount} ta xonadon
                            </Typography>
                          </TableCell>

                          <TableCell align="center" sx={{ fontFamily: 'monospace', fontWeight: 800 }}>
                            {m.scheduledDaysCount} kun
                          </TableCell>

                          <TableCell align="center" sx={{ fontFamily: 'monospace', fontWeight: 800 }}>
                            <Chip
                              size="small"
                              color={m.daysWithAnyVisit === m.calculatedDaysCount && m.calculatedDaysCount > 0 ? 'success' : 'warning'}
                              variant="outlined"
                              label={`${m.daysWithAnyVisit} / ${m.calculatedDaysCount}`}
                              sx={{ fontFamily: 'monospace', fontWeight: 800 }}
                            />
                          </TableCell>

                          {/* SIGNATURE ELEMENT: Scheduled-Days Attendance Strip */}
                          <TableCell>
                            <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', gap: 0.5 }}>
                              {m.days.map((d) => {
                                const firstUnit = d.vehicles.find((v) => v.smartGpsUnitId)?.smartGpsUnitId;
                                const chipColor = !d.calculated
                                  ? 'default'
                                  : d.coveragePercent >= 70
                                    ? 'success'
                                    : d.visitedCount > 0
                                      ? 'warning'
                                      : 'error';
                                return (
                                  <Tooltip
                                    key={d.date}
                                    title={
                                      `${dayjs(d.date).format('DD.MM.YYYY')} (${WEEKDAY_SHORT[d.weekday]}) · ` +
                                      `Texnika: ${d.vehicles.map((v) => v.name).join(', ')} · ` +
                                      (d.calculated
                                        ? `Xizmat ko'rsatildi: ${d.visitedCount}/${d.locatedAbonentsCount} (${d.coveragePercent}%)`
                                        : d.isFuture
                                          ? 'Kelajakdagi kun'
                                          : 'Hali hisoblanmagan') +
                                      (d.hasOverride ? ` | ⚡ ${d.overrideNotes.join('; ')}` : '')
                                    }
                                  >
                                    <Chip
                                      size="small"
                                      clickable={d.calculated}
                                      color={chipColor}
                                      variant={d.calculated ? 'filled' : 'outlined'}
                                      onClick={() => {
                                        if (d.calculated) {
                                          openDailyAbonentDetails(m.mahallaId, m.mahallaName, d.date, 'ALL', firstUnit);
                                        }
                                      }}
                                      label={`${dayjs(d.date).format('DD.MM')} ${WEEKDAY_SHORT[d.weekday]}${d.calculated ? ` · ${Math.round(d.coveragePercent)}%` : ''}${d.hasOverride ? ' ⚡' : ''}`}
                                      sx={{
                                        height: 23,
                                        fontSize: '0.7rem',
                                        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                        fontWeight: 700
                                      }}
                                    />
                                  </Tooltip>
                                );
                              })}
                            </Stack>
                          </TableCell>

                          <TableCell align="right" sx={{ fontFamily: 'monospace', fontWeight: 800 }}>
                            {m.serviceRatePercent}%
                          </TableCell>

                          <TableCell align="right">
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={() => handleOpenMahallaMatrix(m.mahallaId)}
                              sx={{ textTransform: 'none', fontWeight: 700, whiteSpace: 'nowrap' }}
                            >
                              Abonentlar kesimida
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>
            </>
          )}
        </>
      )}

      {/* ════════════════════════════════════════════════════════════════════════
          DIALOG 1: KUNLIK MAHALLA ABONENTLARI RO'YXATI
          ════════════════════════════════════════════════════════════════════════ */}
      <Dialog open={Boolean(detailMahalla)} onClose={() => setDetailMahalla(null)} fullWidth maxWidth="lg">
        <DialogTitle sx={{ pr: 6 }}>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>
            {detailMahalla ? `${lotinga(detailMahalla.mahallaName)} — ${dayjs(detailMahalla.date).format('DD.MM.YYYY')} xulosasi` : ''}
          </Typography>
          <IconButton onClick={() => setDetailMahalla(null)} size="small" sx={{ position: 'absolute', right: 12, top: 12 }}>
            <Close />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers>
          <Stack spacing={1.5}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.5}
              sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' } }}
            >
              <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', gap: 0.5 }}>
                {[
                  {
                    key: 'NOT_VISITED',
                    label: `Ko'rsatilmagan (${detailLogs.filter((l) => l.status === 'NOT_VISITED').length})`,
                    color: 'error' as const
                  },
                  {
                    key: 'VISITED',
                    label: `Ko'rsatilgan (${detailLogs.filter((l) => l.status === 'VISITED').length})`,
                    color: 'success' as const
                  },
                  {
                    key: 'UNCERTAIN',
                    label: `Noaniq (${detailLogs.filter((l) => l.status === 'UNCERTAIN').length})`,
                    color: 'warning' as const
                  },
                  { key: 'ALL', label: `Barchasi (${detailLogs.length})`, color: 'primary' as const }
                ].map((f) => (
                  <Chip
                    key={f.key}
                    clickable
                    color={detailStatusFilter === f.key ? f.color : 'default'}
                    variant={detailStatusFilter === f.key ? 'filled' : 'outlined'}
                    label={f.label}
                    onClick={() => setDetailStatusFilter(f.key as any)}
                    sx={{ fontWeight: 700 }}
                  />
                ))}
              </Stack>

              <TextField
                size="small"
                placeholder="F.I.Sh, hisob raqam, ko'cha..."
                value={detailSearch}
                onChange={(e) => setDetailSearch(e.target.value)}
                sx={{ minWidth: 240 }}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search fontSize="small" />
                      </InputAdornment>
                    )
                  }
                }}
              />
            </Stack>

            {detailLoading && <LinearProgress />}

            <TableContainer sx={{ maxHeight: 460 }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Abonent</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Ko‘cha va uy</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Radius</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Holati</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Eng yaqin masofa & Vaqt</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      Xaritada trek
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {!detailLoading && filteredDetailLogs.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                        <Typography variant="body2" color="text.secondary">
                          Tanlangan filtr bo‘yicha abonentlar topilmadi
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}

                  {filteredDetailLogs.map((log) => (
                    <TableRow key={log.residentId} hover>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 700 }}>
                          {log.fullName || '—'}
                        </Typography>
                        <Typography variant="caption" sx={{ fontFamily: 'monospace', color: 'primary.main' }}>
                          {log.accountNumber || `#${log.residentId}`}
                        </Typography>
                      </TableCell>
                      <TableCell>{[log.streetName && lotinga(log.streetName), log.homeNumber].filter(Boolean).join(', ') || '—'}</TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700 }}>{log.radiusMeters} m</TableCell>
                      <TableCell>
                        {log.status === 'VISITED' && <Chip size="small" color="success" label="Ko‘rsatilgan" sx={{ fontWeight: 700 }} />}
                        {log.status === 'NOT_VISITED' && (
                          <Chip size="small" color="error" label="Ko‘rsatilmagan" sx={{ fontWeight: 700 }} />
                        )}
                        {log.status === 'UNCERTAIN' && <Chip size="small" color="warning" label="Noaniq" sx={{ fontWeight: 700 }} />}
                      </TableCell>
                      <TableCell sx={{ fontFamily: 'monospace' }}>
                        <Typography variant="caption" sx={{ fontWeight: 700, display: 'block' }}>
                          {log.closestDistanceMeters >= 0 ? `${log.closestDistanceMeters} metr` : '—'}
                          {log.matchedVehicleName ? ` (${log.matchedVehicleName})` : ''}
                        </Typography>
                        {log.visitFrom && (
                          <Typography variant="caption" color="text.secondary">
                            🕒 {dayjs(log.visitFrom).format('HH:mm:ss')}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell align="right">
                        {detailMahalla && (
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<MapOutlined fontSize="small" />}
                            onClick={() =>
                              openTrackModal({
                                residentId: log.residentId,
                                mahallaId: detailMahalla.mahallaId,
                                mahallaName: detailMahalla.mahallaName,
                                radiusMeters: log.radiusMeters,
                                lat: log.lat,
                                lng: log.lng,
                                fullName: log.fullName,
                                accountNumber: log.accountNumber,
                                streetName: log.streetName,
                                homeNumber: log.homeNumber,
                                date: detailMahalla.date,
                                vehicleUnitId: log.matchedSmartGpsUnitId || detailMahalla.defaultUnitId
                              })
                            }
                            sx={{ textTransform: 'none', fontWeight: 700 }}
                          >
                            Trek
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailMahalla(null)}>Yopish</Button>
        </DialogActions>
      </Dialog>

      {/* ════════════════════════════════════════════════════════════════════════
          DIALOG 2: DAVRIY (4 HAFTA / 8 REJA KUNI) ABONENTLAR DAVOMAT MATRITSASI
          ════════════════════════════════════════════════════════════════════════ */}
      <Dialog open={matrixOpen} onClose={() => setMatrixOpen(false)} fullWidth maxWidth="xl">
        <DialogTitle sx={{ pr: 6 }}>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>
            {matrixData ? `${lotinga(matrixData.mahallaName)} — abonentlar davriy xizmat matritsasi` : 'Abonentlar matritsasi'}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Davr: {dayjs(periodStart).format('DD.MM.YYYY')} — {dayjs(periodEnd).format('DD.MM.YYYY')} · Istalgan katakchani bossangiz o‘sha
            kungi mashina treki xaritada ochiladi
          </Typography>
          <IconButton onClick={() => setMatrixOpen(false)} size="small" sx={{ position: 'absolute', right: 12, top: 12 }}>
            <Close />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers>
          {matrixLoading && <LinearProgress />}
          {matrixData && (
            <Stack spacing={1.5}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1.5}
                sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' } }}
              >
                <FormControlLabel
                  control={
                    <Checkbox size="small" checked={matrixFilterOnlyMissed} onChange={(e) => setMatrixFilterOnlyMissed(e.target.checked)} />
                  }
                  label={
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      Faqat kamida 1 marta xizmat ko‘rsatilmay qolgan abonentlarni ko‘rsatish
                    </Typography>
                  }
                />
                <TextField
                  size="small"
                  placeholder="Abonent, hisob raqam, ko‘cha..."
                  value={matrixSearch}
                  onChange={(e) => setMatrixSearch(e.target.value)}
                  sx={{ minWidth: 250 }}
                />
              </Stack>

              <TableContainer sx={{ maxHeight: 500 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700, minWidth: 190 }}>Abonent & Manzil</TableCell>
                      <TableCell align="center" sx={{ fontWeight: 700 }}>
                        Radius
                      </TableCell>
                      <TableCell align="center" sx={{ fontWeight: 700 }}>
                        Natija
                      </TableCell>
                      {matrixData.scheduledDates.map((sd) => (
                        <TableCell key={sd.date} align="center" sx={{ fontWeight: 700, fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                          {dayjs(sd.date).format('DD.MM')}
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                            {WEEKDAY_SHORT[sd.weekday]}
                          </Typography>
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredMatrixAbonents.map((abn) => (
                      <TableRow key={abn.residentId} hover>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 700 }}>
                            {abn.fullName || '—'}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                            <span style={{ fontFamily: 'monospace', color: theme.palette.primary.main }}>{abn.accountNumber}</span> ·{' '}
                            {[abn.streetName && lotinga(abn.streetName), abn.homeNumber].filter(Boolean).join(', ')}
                          </Typography>
                        </TableCell>

                        <TableCell align="center" sx={{ fontFamily: 'monospace', fontWeight: 700 }}>
                          {abn.radiusMeters}m
                        </TableCell>

                        <TableCell align="center" sx={{ fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                          <Chip
                            size="small"
                            color={abn.serviceRatePercent >= 80 ? 'success' : abn.serviceRatePercent >= 50 ? 'warning' : 'error'}
                            label={`${abn.visitedCount}/${abn.calculatedCount} (${abn.serviceRatePercent}%)`}
                            sx={{ fontFamily: 'monospace', fontWeight: 800, height: 22 }}
                          />
                        </TableCell>

                        {abn.visitsByDate.map((vd, idx) => {
                          const schedSlot = matrixData.scheduledDates[idx];
                          const fallbackUnitId = schedSlot?.vehicles?.find((v) => v.smartGpsUnitId)?.smartGpsUnitId;
                          return (
                            <TableCell key={vd.date} align="center">
                              <Tooltip
                                title={
                                  vd.status === 'PENDING'
                                    ? 'Hali hisoblanmagan'
                                    : `${dayjs(vd.date).format('DD.MM.YYYY')}: ${
                                        vd.status === 'VISITED'
                                          ? "Xizmat ko'rsatilgan"
                                          : vd.status === 'NOT_VISITED'
                                            ? 'Kirmagan'
                                            : 'Noaniq'
                                      }${vd.closestDistanceMeters !== undefined && vd.closestDistanceMeters >= 0 ? ` (${vd.closestDistanceMeters} m)` : ''}${vd.visitFrom ? ` soat ${dayjs(vd.visitFrom).format('HH:mm')}` : ''} — Xaritada ochish uchun bosing`
                                }
                              >
                                <IconButton
                                  size="small"
                                  onClick={() =>
                                    openTrackModal({
                                      residentId: abn.residentId,
                                      mahallaId: matrixData.mahallaId,
                                      mahallaName: matrixData.mahallaName,
                                      radiusMeters: abn.radiusMeters,
                                      lat: abn.lat,
                                      lng: abn.lng,
                                      fullName: abn.fullName,
                                      accountNumber: abn.accountNumber,
                                      streetName: abn.streetName,
                                      homeNumber: abn.homeNumber,
                                      date: vd.date,
                                      vehicleUnitId: vd.matchedSmartGpsUnitId || fallbackUnitId
                                    })
                                  }
                                >
                                  {vd.status === 'VISITED' && <CheckCircle fontSize="small" sx={{ color: '#15803d' }} />}
                                  {vd.status === 'NOT_VISITED' && <Cancel fontSize="small" sx={{ color: '#b91c1c' }} />}
                                  {vd.status === 'UNCERTAIN' && <HelpOutlineOutlined fontSize="small" sx={{ color: '#d97706' }} />}
                                  {vd.status === 'PENDING' && (
                                    <Typography variant="caption" color="text.disabled">
                                      —
                                    </Typography>
                                  )}
                                </IconButton>
                              </Tooltip>
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Stack>
          )}
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setMatrixOpen(false)}>Yopish</Button>
        </DialogActions>
      </Dialog>

      {/* Xaritada "Ilon izi" tekshirish dialogi */}
      <GpsVerificationDialog
        open={mapVerifyOpen}
        onClose={() => setMapVerifyOpen(false)}
        target={mapVerifyTarget}
        initialDate={mapVerifyDate}
        initialVehicleId={mapVerifyVehicleId}
      />
    </Stack>
  );
}
