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
  Divider,
  FormControlLabel,
  Grid,
  IconButton,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import {
  Add,
  ArrowForward,
  Autorenew,
  BuildCircleOutlined,
  Close,
  DeleteOutlineOutlined,
  EditOutlined,
  EventRepeat,
  GroupAddOutlined,
  LocalShippingOutlined,
  Refresh,
  Save,
  SwapHoriz
} from '@mui/icons-material';
import dayjs from 'dayjs';
import { toast } from 'react-toastify';
import api from 'utils/api';
import { lotinga } from 'helpers/lotinKiril';
import { confirmDialog } from 'ui-component/ConfirmDialog';

type OverrideType = 'REPLACE' | 'ADD_HELPER' | 'RESCHEDULE';

interface OverrideMahalla {
  mahallaId: number;
  mahallaName: string;
}

interface OverrideVehicle {
  automobileId?: string;
  name: string;
  wialonId?: number;
}

interface ScheduleOverrideRow {
  _id: string;
  type: OverrideType;
  startDate: string;
  endDate: string;
  originalDate?: string;
  rescheduledToDate?: string;
  mahallas: OverrideMahalla[];
  originalAutomobileId?: string;
  originalAutomobileName?: string;
  targetAutomobiles: OverrideVehicle[];
  includeUnscheduledDays?: boolean;
  reason: string;
  active: boolean;
  createdByName?: string;
  createdAt?: string;
}

interface GrafikAutoOption {
  _id: string;
  name: string;
  wialonId?: number;
  status?: 'soz' | 'nosoz';
  mahallalar?: Array<{ mahallaId: number; name: string }>;
}

interface VehicleChoice {
  key: string;
  automobileId?: string;
  name: string;
  wialonId?: number;
  source: 'grafik' | 'smartgps';
}

interface MahallaChoice {
  id: number;
  name: string;
}

const OVERRIDE_TYPE_META: Record<
  OverrideType,
  {
    label: string;
    shortLabel: string;
    description: string;
    color: 'warning' | 'info' | 'secondary';
    accent: string;
  }
> = {
  REPLACE: {
    label: "Texnika almashdi (O'rniga boshqasi chiqdi)",
    shortLabel: 'Texnika almashdi',
    description: 'Asosiy texnika nosozligi yoki boshqa sabab bilan belgilangan mahallalarga boshqa texnika xizmat ko‘rsatganda',
    color: 'warning',
    accent: '#d97706'
  },
  ADD_HELPER: {
    label: "Qo'shimcha (yordamchi) texnika yo'naltirildi",
    shortLabel: 'Yordamchi texnika',
    description: 'Bitta texnika ulgurmagani uchun asosiy texnika bilan birgalikda 2-chi (yoki 3-chi) texnika kiritilganda',
    color: 'info',
    accent: '#0284c7'
  },
  RESCHEDULE: {
    label: "Xizmat kuni boshqa kunga ko'chirildi",
    shortLabel: 'Kun ko‘chirildi',
    description: 'Masalan, Dushanba kungi rejali ish bajarilmay qolib, Seshanba kuni amalga oshirilganda',
    color: 'secondary',
    accent: '#7c3aed'
  }
};

export default function ScheduleOverridesPage() {
  const theme = useTheme();

  const [rows, setRows] = useState<ScheduleOverrideRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [recalcId, setRecalcId] = useState<string | null>(null);

  // Lug'atlar
  const [grafikAutos, setGrafikAutos] = useState<GrafikAutoOption[]>([]);
  const [smartGpsCars, setSmartGpsCars] = useState<Array<{ id: number; name: string }>>([]);
  const [mahallasList, setMahallasList] = useState<MahallaChoice[]>([]);

  // Filtrlar
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [filterMahalla, setFilterMahalla] = useState<MahallaChoice | null>(null);

  // Modal state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<ScheduleOverrideRow | null>(null);
  const [saving, setSaving] = useState(false);

  // Forma state
  const [formType, setFormType] = useState<OverrideType>('REPLACE');
  const [startDate, setStartDate] = useState<string>(dayjs().format('YYYY-MM-DD'));
  const [endDate, setEndDate] = useState<string>(dayjs().format('YYYY-MM-DD'));
  const [originalDate, setOriginalDate] = useState<string>(dayjs().subtract(1, 'day').format('YYYY-MM-DD'));
  const [rescheduledToDate, setRescheduledToDate] = useState<string>(dayjs().format('YYYY-MM-DD'));
  const [selectedOrigAuto, setSelectedOrigAuto] = useState<GrafikAutoOption | null>(null);
  const [selectedTargets, setSelectedTargets] = useState<VehicleChoice[]>([]);
  const [selectedMahallas, setSelectedMahallas] = useState<MahallaChoice[]>([]);
  const [includeUnscheduledDays, setIncludeUnscheduledDays] = useState<boolean>(false);
  const [reason, setReason] = useState<string>('');
  const [recalculateNow, setRecalculateNow] = useState<boolean>(true);

  const loadLookups = useCallback(async () => {
    const [autosRes, smartRes, mahallasRes] = await Promise.allSettled([
      api.get('/automobiles'),
      api.get('/gps/smartgps-cars'),
      api.get('/mahallas', { params: { page: 1, limit: 1000 } })
    ]);

    if (autosRes.status === 'fulfilled') {
      setGrafikAutos(Array.isArray(autosRes.value.data) ? autosRes.value.data : []);
    }
    if (smartRes.status === 'fulfilled') {
      const list = (smartRes.value.data?.data || []).map((c: any) => ({
        id: Number(c.id),
        name: String(c.name || `Texnika #${c.id}`)
      }));
      setSmartGpsCars(list);
    }
    if (mahallasRes.status === 'fulfilled') {
      const list = (mahallasRes.value.data?.data || []).map((m: any) => ({
        id: Number(m.id),
        name: String(m.name || '')
      }));
      setMahallasList(list);
    }
  }, []);

  const loadOverrides = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/gps/schedule-overrides', {
        params: {
          ...(typeFilter !== 'ALL' ? { type: typeFilter } : {}),
          ...(filterMahalla ? { mahallaId: filterMahalla.id } : {})
        }
      });
      setRows(data.data || []);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Grafik o'zgarishlarini yuklashda xatolik");
    } finally {
      setLoading(false);
    }
  }, [typeFilter, filterMahalla]);

  useEffect(() => {
    loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    loadOverrides();
  }, [loadOverrides]);

  // Grafik avtomobillari + SmartGPS mashinalarini bitta qulay tanlov ro'yxatiga birlashtiramiz
  const allVehicleChoices = useMemo<VehicleChoice[]>(() => {
    const choices: VehicleChoice[] = [];
    const usedWialonIds = new Set<number>();

    for (const a of grafikAutos) {
      if (a.wialonId) usedWialonIds.add(a.wialonId);
      choices.push({
        key: `grafik_${a._id}`,
        automobileId: a._id,
        name: a.name,
        wialonId: a.wialonId,
        source: 'grafik'
      });
    }

    for (const sc of smartGpsCars) {
      if (usedWialonIds.has(sc.id)) continue;
      // Agar nom jihatidan grafikda aynan bir xili bo'lmasa, qo'shimcha zaxira mashina sifatida ko'rsatamiz
      const sameName = grafikAutos.some((a) => a.name.trim().toLowerCase() === sc.name.trim().toLowerCase());
      if (!sameName) {
        choices.push({
          key: `smart_${sc.id}`,
          name: sc.name,
          wialonId: sc.id,
          source: 'smartgps'
        });
      }
    }

    return choices;
  }, [grafikAutos, smartGpsCars]);

  const openCreateDialog = (presetType: OverrideType = 'REPLACE') => {
    setEditingRow(null);
    setFormType(presetType);
    setStartDate(dayjs().format('YYYY-MM-DD'));
    setEndDate(dayjs().format('YYYY-MM-DD'));
    setOriginalDate(dayjs().subtract(1, 'day').format('YYYY-MM-DD'));
    setRescheduledToDate(dayjs().format('YYYY-MM-DD'));
    setSelectedOrigAuto(null);
    setSelectedTargets([]);
    setSelectedMahallas([]);
    setIncludeUnscheduledDays(false);
    setReason('');
    setRecalculateNow(true);
    setDialogOpen(true);
  };

  const openEditDialog = (row: ScheduleOverrideRow) => {
    setEditingRow(row);
    setFormType(row.type);
    setStartDate(row.startDate);
    setEndDate(row.endDate);
    setOriginalDate(row.originalDate || row.startDate);
    setRescheduledToDate(row.rescheduledToDate || row.endDate);

    const orig =
      grafikAutos.find((a) => a._id === row.originalAutomobileId) || grafikAutos.find((a) => a.name === row.originalAutomobileName) || null;
    setSelectedOrigAuto(orig);

    const targets: VehicleChoice[] = (row.targetAutomobiles || []).map((t, idx) => {
      const found = allVehicleChoices.find(
        (c) => (t.automobileId && c.automobileId === t.automobileId) || (t.wialonId && c.wialonId === t.wialonId) || c.name === t.name
      );
      return (
        found || {
          key: `saved_${idx}_${t.name}`,
          automobileId: t.automobileId,
          name: t.name,
          wialonId: t.wialonId,
          source: 'grafik'
        }
      );
    });
    setSelectedTargets(targets);

    setSelectedMahallas(
      (row.mahallas || []).map((m) => ({
        id: m.mahallaId,
        name: m.mahallaName
      }))
    );
    setIncludeUnscheduledDays(!!row.includeUnscheduledDays);
    setReason(row.reason || '');
    setRecalculateNow(false);
    setDialogOpen(true);
  };

  // Asl texnika tanlanganda uning barcha mahallalarini 1 tugmada to'ldirish
  const fillMahallasFromOrigAuto = () => {
    if (!selectedOrigAuto?.mahallalar?.length) {
      toast.info('Ushbu texnikaga grafikda mahallalar biriktirilmagan');
      return;
    }
    const existingIds = new Set(selectedMahallas.map((m) => m.id));
    const additions: MahallaChoice[] = [];
    for (const m of selectedOrigAuto.mahallalar) {
      if (!existingIds.has(m.mahallaId)) {
        additions.push({ id: m.mahallaId, name: m.name });
      }
    }
    setSelectedMahallas((prev) => [...prev, ...additions]);
  };

  const handleSave = async () => {
    if (selectedMahallas.length === 0) {
      toast.warning('Kamida bitta mahallani tanlang');
      return;
    }
    if (formType !== 'RESCHEDULE' && selectedTargets.length === 0) {
      toast.warning("Xizmat ko'rsatgan texnikani tanlang");
      return;
    }
    if (formType === 'RESCHEDULE' && originalDate === rescheduledToDate) {
      toast.warning("Asl sana va ko'chirilgan sana farqli bo'lishi kerak");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        type: formType,
        startDate: formType === 'RESCHEDULE' ? originalDate : startDate,
        endDate: formType === 'RESCHEDULE' ? rescheduledToDate : endDate,
        originalDate: formType === 'RESCHEDULE' ? originalDate : undefined,
        rescheduledToDate: formType === 'RESCHEDULE' ? rescheduledToDate : undefined,
        mahallas: selectedMahallas.map((m) => ({
          mahallaId: m.id,
          mahallaName: m.name
        })),
        originalAutomobileId: selectedOrigAuto?._id || null,
        originalAutomobileName: selectedOrigAuto?.name || null,
        targetAutomobiles: selectedTargets.map((t) => ({
          automobileId: t.automobileId,
          name: t.name,
          wialonId: t.wialonId
        })),
        includeUnscheduledDays,
        reason: reason.trim(),
        recalculateNow: !editingRow && recalculateNow
      };

      if (editingRow) {
        await api.put(`/gps/schedule-overrides/${editingRow._id}`, payload);
        toast.success("Grafik o'zgarishi yangilandi");
      } else {
        const { data } = await api.post('/gps/schedule-overrides', payload);
        if (data.recalculation?.processedSlots > 0) {
          toast.success(`Tuzatish saqlandi va ${data.recalculation.processedSlots} ta mahalla-kun GPS xulosasi qayta hisoblandi`);
        } else {
          toast.success("Favqulodda grafik o'zgarishi saqlandi");
        }
      }

      setDialogOpen(false);
      loadOverrides();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Saqlashda xatolik yuz berdi');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (row: ScheduleOverrideRow) => {
    try {
      await api.put(`/gps/schedule-overrides/${row._id}`, { active: !row.active });
      toast.success(!row.active ? 'Tuzatish faollashtirildi' : "Tuzatish vaqtincha o'chirildi");
      loadOverrides();
    } catch {
      toast.error("Holatni o'zgartirib bo'lmadi");
    }
  };

  const handleDelete = async (row: ScheduleOverrideRow) => {
    const ok = await confirmDialog({
      title: "Tuzatishni o'chirish",
      message: "Ushbu grafik o'zgarishini butunlay o'chirmoqchimisiz?",
      confirmText: "O'chirish",
      confirmColor: 'error'
    });
    if (!ok) return;

    try {
      await api.delete(`/gps/schedule-overrides/${row._id}`);
      toast.success("Tuzatish o'chirildi");
      loadOverrides();
    } catch {
      toast.error("O'chirishda xatolik");
    }
  };

  const handleRecalculateForRow = async (row: ScheduleOverrideRow) => {
    const today = dayjs().format('YYYY-MM-DD');
    const calcStart = row.type === 'RESCHEDULE' ? row.rescheduledToDate || row.startDate : row.startDate;
    const rawEnd = row.type === 'RESCHEDULE' ? row.rescheduledToDate || row.endDate : row.endDate;
    const calcEnd = rawEnd > today ? today : rawEnd;

    if (calcStart > today) {
      toast.info('Ushbu tuzatish kelajakdagi sanalar uchun — o‘sha kunlar kelganda avtomatik qo‘llanadi');
      return;
    }

    const spanDays = dayjs(calcEnd).diff(dayjs(calcStart), 'day') + 1;
    const safeStart = spanDays > 45 ? dayjs(calcEnd).subtract(44, 'day').format('YYYY-MM-DD') : calcStart;

    setRecalcId(row._id);
    try {
      const { data } = await api.post('/gps/conclusions/run', {
        startDate: safeStart,
        endDate: calcEnd,
        mahallaIds: row.mahallas.map((m) => m.mahallaId),
        forceRecalculate: true
      });
      toast.success(
        `GPS xulosa qayta hisoblandi: ${data.data?.processedSlots || 0} ta mahalla-kun (${data.data?.visitedTotal || 0} ta xonadon tasdiqlandi)`
      );
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Qayta hisoblashda xatolik yuz berdi');
    } finally {
      setRecalcId(null);
    }
  };

  return (
    <Stack spacing={2}>
      {/* Sarlavha va tezkor harakat tugmalari */}
      <Paper
        elevation={0}
        sx={{
          p: 2.5,
          borderRadius: 2.5,
          border: '1px solid',
          borderColor: 'divider',
          background:
            theme.palette.mode === 'dark'
              ? 'linear-gradient(135deg, rgba(15,23,42,0.92) 0%, rgba(30,41,59,0.75) 100%)'
              : 'linear-gradient(135deg, #f8fafc 0%, #eef2f6 100%)'
        }}
      >
        <Stack
          direction={{ xs: 'column', lg: 'row' }}
          spacing={2}
          sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', lg: 'center' } }}
        >
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: 2,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: alpha('#d97706', 0.14),
                color: '#d97706',
                border: '1px solid',
                borderColor: alpha('#d97706', 0.3)
              }}
            >
              <BuildCircleOutlined />
            </Box>
            <Box>
              <Typography variant="h3" sx={{ fontWeight: 800, letterSpacing: -0.2 }}>
                Grafikdagi favqulodda o‘zgarishlar
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Texnika buzilib o‘rniga boshqasi chiqqanda, yordamchi mashina qo‘shilganda yoki xizmat kuni ko‘chirilganda GPS xulosa
                adashmasligi uchun tuzatishlar jurnali
              </Typography>
            </Box>
          </Stack>

          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
            <Button
              variant="contained"
              color="warning"
              startIcon={<SwapHoriz />}
              onClick={() => openCreateDialog('REPLACE')}
              sx={{ fontWeight: 700, textTransform: 'none', color: '#fff' }}
            >
              Texnika almashdi
            </Button>
            <Button
              variant="outlined"
              color="info"
              startIcon={<GroupAddOutlined />}
              onClick={() => openCreateDialog('ADD_HELPER')}
              sx={{ fontWeight: 700, textTransform: 'none' }}
            >
              Yordamchi texnika
            </Button>
            <Button
              variant="outlined"
              color="secondary"
              startIcon={<EventRepeat />}
              onClick={() => openCreateDialog('RESCHEDULE')}
              sx={{ fontWeight: 700, textTransform: 'none' }}
            >
              Kunni ko‘chirish
            </Button>
          </Stack>
        </Stack>
      </Paper>

      {/* Filtr paneli */}
      <Paper elevation={0} sx={{ p: 2, borderRadius: 2.5, border: '1px solid', borderColor: 'divider' }}>
        <Grid container spacing={1.5} sx={{ alignItems: 'center' }}>
          <Grid size={{ xs: 12, sm: 5, md: 4 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="O‘zgarish turi"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <MenuItem value="ALL">Barcha o‘zgarishlar</MenuItem>
              <MenuItem value="REPLACE">Texnika almashdi (O‘rniga chiqdi)</MenuItem>
              <MenuItem value="ADD_HELPER">Qo‘shimcha yordamchi texnika</MenuItem>
              <MenuItem value="RESCHEDULE">Xizmat kuni boshqa kunga ko‘chirildi</MenuItem>
            </TextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 5, md: 4 }}>
            <Autocomplete
              size="small"
              options={mahallasList}
              value={filterMahalla}
              onChange={(_, v) => setFilterMahalla(v)}
              getOptionLabel={(o) => lotinga(o.name)}
              isOptionEqualToValue={(a, b) => a.id === b.id}
              renderInput={(params) => <TextField {...params} label="Mahalla bo‘yicha filtr" placeholder="Barcha mahallalar" />}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 2, md: 4 }} sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button size="small" startIcon={<Refresh />} onClick={loadOverrides} sx={{ textTransform: 'none', fontWeight: 600 }}>
              Yangilash
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Tuzatishlar jadvali */}
      <Paper elevation={0} sx={{ borderRadius: 2.5, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
        {loading && <LinearProgress />}
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Holat turi</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Amal qilish muddati</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Texnika / Kun o‘zgarishi</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Qamrab olingan mahallalar</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Sababi va muallif</TableCell>
                <TableCell align="center" sx={{ fontWeight: 700 }}>
                  Faol
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>
                  Amallar
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {!loading && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.5 }}>
                      Favqulodda grafik o‘zgarishlari kiritilmagan
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      O‘zgarish kiritilmagan kunlarda GPS xulosasi avtomatik ravishda asosiy haftalik tashriflar grafikidan olinadi.
                    </Typography>
                    <Button
                      variant="contained"
                      startIcon={<Add />}
                      onClick={() => openCreateDialog('REPLACE')}
                      sx={{ textTransform: 'none', fontWeight: 700 }}
                    >
                      Birinchi tuzatishni kiritish
                    </Button>
                  </TableCell>
                </TableRow>
              )}

              {rows.map((row) => {
                const meta = OVERRIDE_TYPE_META[row.type];
                const isRecalculating = recalcId === row._id;

                return (
                  <TableRow key={row._id} hover sx={{ opacity: row.active ? 1 : 0.55 }}>
                    <TableCell>
                      <Chip size="small" color={meta.color} label={meta.shortLabel} sx={{ fontWeight: 700 }} />
                    </TableCell>

                    <TableCell sx={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', whiteSpace: 'nowrap' }}>
                      {row.type === 'RESCHEDULE' ? (
                        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                          <Chip
                            size="small"
                            variant="outlined"
                            color="error"
                            label={dayjs(row.originalDate || row.startDate).format('DD.MM.YYYY')}
                            sx={{ fontFamily: 'monospace', fontWeight: 700, height: 22 }}
                          />
                          <ArrowForward sx={{ fontSize: 15, color: 'text.secondary' }} />
                          <Chip
                            size="small"
                            color="success"
                            label={dayjs(row.rescheduledToDate || row.endDate).format('DD.MM.YYYY')}
                            sx={{ fontFamily: 'monospace', fontWeight: 700, height: 22 }}
                          />
                        </Stack>
                      ) : row.startDate === row.endDate ? (
                        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 700 }}>
                          {dayjs(row.startDate).format('DD.MM.YYYY')}
                        </Typography>
                      ) : (
                        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 700 }}>
                          {dayjs(row.startDate).format('DD.MM.YYYY')} — {dayjs(row.endDate).format('DD.MM.YYYY')}
                        </Typography>
                      )}
                    </TableCell>

                    {/* SIGNATURE ELEMENT: Dispatch Diff Strip */}
                    <TableCell>
                      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 0.5 }}>
                        {row.type === 'REPLACE' && (
                          <>
                            <Chip
                              size="small"
                              variant="outlined"
                              label={row.originalAutomobileName || 'Grafikdagi texnika'}
                              sx={{
                                fontFamily: 'monospace',
                                fontWeight: 700,
                                textDecoration: 'line-through',
                                color: 'error.main',
                                borderColor: 'error.light',
                                height: 22
                              }}
                            />
                            <ArrowForward sx={{ fontSize: 15, color: 'text.secondary' }} />
                            {row.targetAutomobiles.map((t, i) => (
                              <Chip
                                key={i}
                                size="small"
                                color="success"
                                icon={<LocalShippingOutlined sx={{ fontSize: '14px !important' }} />}
                                label={t.name}
                                sx={{ fontFamily: 'monospace', fontWeight: 800, height: 22 }}
                              />
                            ))}
                          </>
                        )}

                        {row.type === 'ADD_HELPER' && (
                          <>
                            <Chip size="small" variant="outlined" label="Asosiy texnika" sx={{ height: 22, fontWeight: 600 }} />
                            <Typography variant="caption" sx={{ fontWeight: 800 }}>
                              +
                            </Typography>
                            {row.targetAutomobiles.map((t, i) => (
                              <Chip
                                key={i}
                                size="small"
                                color="info"
                                icon={<LocalShippingOutlined sx={{ fontSize: '14px !important' }} />}
                                label={t.name}
                                sx={{ fontFamily: 'monospace', fontWeight: 800, height: 22 }}
                              />
                            ))}
                          </>
                        )}

                        {row.type === 'RESCHEDULE' && (
                          <>
                            {row.targetAutomobiles && row.targetAutomobiles.length > 0 ? (
                              row.targetAutomobiles.map((t, i) => (
                                <Chip
                                  key={i}
                                  size="small"
                                  color="secondary"
                                  icon={<LocalShippingOutlined sx={{ fontSize: '14px !important' }} />}
                                  label={t.name}
                                  sx={{ fontFamily: 'monospace', fontWeight: 700, height: 22 }}
                                />
                              ))
                            ) : (
                              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                                O‘zining grafikdagi texnikasi bilan
                              </Typography>
                            )}
                          </>
                        )}
                      </Stack>
                    </TableCell>

                    <TableCell sx={{ maxWidth: 280 }}>
                      <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', gap: 0.5 }}>
                        {row.mahallas.slice(0, 4).map((m) => (
                          <Chip
                            key={m.mahallaId}
                            size="small"
                            variant="outlined"
                            label={lotinga(m.mahallaName)}
                            sx={{ height: 21, fontSize: '0.72rem' }}
                          />
                        ))}
                        {row.mahallas.length > 4 && (
                          <Tooltip
                            title={row.mahallas
                              .slice(4)
                              .map((m) => lotinga(m.mahallaName))
                              .join(', ')}
                          >
                            <Chip
                              size="small"
                              label={`+${row.mahallas.length - 4} ta`}
                              sx={{ height: 21, fontSize: '0.72rem', fontWeight: 700 }}
                            />
                          </Tooltip>
                        )}
                      </Stack>
                    </TableCell>

                    <TableCell sx={{ maxWidth: 240 }}>
                      <Typography variant="body2" noWrap title={row.reason}>
                        {row.reason || '—'}
                      </Typography>
                      {row.createdByName && (
                        <Typography variant="caption" color="text.secondary">
                          Kiritdi: {row.createdByName}
                        </Typography>
                      )}
                    </TableCell>

                    <TableCell align="center">
                      <Switch size="small" checked={row.active} onChange={() => handleToggleActive(row)} />
                    </TableCell>

                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      <Tooltip title="Shu sanalar va mahallalar uchun GPS xulosani hozir qayta hisoblash">
                        <span>
                          <IconButton
                            size="small"
                            color="primary"
                            disabled={isRecalculating || !row.active}
                            onClick={() => handleRecalculateForRow(row)}
                          >
                            {isRecalculating ? <CircularProgress size={16} /> : <Autorenew fontSize="small" />}
                          </IconButton>
                        </span>
                      </Tooltip>
                      <Tooltip title="Tahrirlash">
                        <IconButton size="small" onClick={() => openEditDialog(row)}>
                          <EditOutlined fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="O‘chirish">
                        <IconButton size="small" color="error" onClick={() => handleDelete(row)}>
                          <DeleteOutlineOutlined fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Tuzatish qo'shish / tahrirlash modal oynasi */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} fullWidth maxWidth="md">
        <DialogTitle sx={{ pr: 6 }}>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>
            {editingRow ? "Grafik o'zgarishini tahrirlash" : "Grafikka favqulodda o'zgarish kiritish"}
          </Typography>
          <IconButton onClick={() => setDialogOpen(false)} size="small" sx={{ position: 'absolute', right: 12, top: 12 }}>
            <Close />
          </IconButton>
        </DialogTitle>

        <DialogContent dividers>
          <Stack spacing={2.25}>
            {/* 3 xil ssenariy tanlovi */}
            <Grid container spacing={1.25}>
              {(['REPLACE', 'ADD_HELPER', 'RESCHEDULE'] as OverrideType[]).map((tKey) => {
                const m = OVERRIDE_TYPE_META[tKey];
                const selected = formType === tKey;
                return (
                  <Grid key={tKey} size={{ xs: 12, md: 4 }}>
                    <Box
                      onClick={() => setFormType(tKey)}
                      sx={{
                        p: 1.5,
                        height: '100%',
                        borderRadius: 2,
                        cursor: 'pointer',
                        border: '1.5px solid',
                        borderColor: selected ? m.accent : 'divider',
                        bgcolor: selected ? alpha(m.accent, 0.08) : 'transparent',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <Typography variant="subtitle2" sx={{ fontWeight: 800, color: selected ? m.accent : 'text.primary', mb: 0.5 }}>
                        {m.shortLabel}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.35 }}>
                        {m.description}
                      </Typography>
                    </Box>
                  </Grid>
                );
              })}
            </Grid>

            <Divider />

            {/* Sanalar qismi */}
            {formType === 'RESCHEDULE' ? (
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    size="small"
                    type="date"
                    label="Qaysi kungi reja bajarilmadi? (Asl sana)"
                    value={originalDate}
                    onChange={(e) => setOriginalDate(e.target.value)}
                    slotProps={{ inputLabel: { shrink: true } }}
                    helperText="Masalan: Dushanba kungi navbat (shu kun xato/kirmagan deb hisoblanmaydi)"
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    size="small"
                    type="date"
                    label="Qaysi kuni borib xizmat ko‘rsatildi? (Ko‘chirilgan sana)"
                    value={rescheduledToDate}
                    onChange={(e) => setRescheduledToDate(e.target.value)}
                    slotProps={{ inputLabel: { shrink: true } }}
                    helperText="Masalan: Seshanba kuni (GPS xulosa shu kungi trekdan olinadi)"
                  />
                </Grid>
              </Grid>
            ) : (
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    size="small"
                    type="date"
                    label="Boshlanish sanasi"
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      if (e.target.value > endDate) setEndDate(e.target.value);
                    }}
                    slotProps={{ inputLabel: { shrink: true } }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    size="small"
                    type="date"
                    label="Tugash sanasi"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    slotProps={{ inputLabel: { shrink: true } }}
                    helperText="Bir kunlik bo'lsa ikkalasiga bir xil sanani kiriting; uzoq muddatli bo'lsa oraliqni belgilang"
                  />
                </Grid>
              </Grid>
            )}

            {/* Texnikalar qismi */}
            <Grid container spacing={2}>
              {formType === 'REPLACE' && (
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Autocomplete
                    size="small"
                    options={grafikAutos}
                    value={selectedOrigAuto}
                    onChange={(_, v) => setSelectedOrigAuto(v)}
                    getOptionLabel={(o) => `${o.name}${o.status === 'nosoz' ? ' (Nosoz)' : ''}`}
                    isOptionEqualToValue={(a, b) => a._id === b._id}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label="Qaysi texnika chiqa olmadi? (Ixtiyoriy)"
                        placeholder="Masalan: 317"
                        helperText="Bo'sh qoldirilsa tanlangan mahallalardagi barcha asosiy texnikalar o'rniga o'tadi"
                      />
                    )}
                  />
                  {selectedOrigAuto && (selectedOrigAuto.mahallalar?.length || 0) > 0 && (
                    <Button size="small" onClick={fillMahallasFromOrigAuto} sx={{ mt: 0.5, textTransform: 'none', fontWeight: 700 }}>
                      + {selectedOrigAuto.name} ga biriktirilgan {selectedOrigAuto.mahallalar?.length} ta mahallani tanlash
                    </Button>
                  )}
                </Grid>
              )}

              <Grid size={{ xs: 12, sm: formType === 'REPLACE' ? 6 : 12 }}>
                <Autocomplete
                  multiple
                  size="small"
                  options={allVehicleChoices}
                  value={selectedTargets}
                  onChange={(_, v) => setSelectedTargets(v)}
                  getOptionLabel={(o) => `${o.name}${o.source === 'smartgps' ? ' (SmartGPS)' : ''}`}
                  isOptionEqualToValue={(a, b) => a.key === b.key}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label={
                        formType === 'REPLACE'
                          ? "O'rniga xizmat ko'rsatgan texnika(lar)"
                          : formType === 'ADD_HELPER'
                            ? "Qo'shimcha yo'naltirilgan yordamchi texnika(lar)"
                            : "Ko'chirilgan kuni borgan texnika (bo'sh qolsa o'zining grafikdagi texnikasi)"
                      }
                      placeholder="Masalan: 318"
                    />
                  )}
                />
              </Grid>
            </Grid>

            {/* Mahallalar tanlash */}
            <Autocomplete
              multiple
              disableCloseOnSelect
              size="small"
              options={mahallasList}
              value={selectedMahallas}
              onChange={(_, v) => setSelectedMahallas(v)}
              getOptionLabel={(o) => lotinga(o.name)}
              isOptionEqualToValue={(a, b) => a.id === b.id}
              renderOption={(props, option, { selected }) => (
                <li {...props} key={option.id}>
                  <Checkbox size="small" checked={selected} sx={{ mr: 1 }} />
                  {lotinga(option.name)}
                </li>
              )}
              renderInput={(params) => (
                <TextField {...params} label="Qaysi mahallalarga taalluqli?" placeholder="A, B mahallalarni tanlang..." />
              )}
            />

            {/* Sabab / izoh */}
            <TextField
              fullWidth
              size="small"
              label="Sababi yoki izoh"
              placeholder="Masalan: 317 texnika dvigateli ta'mirda bo'lganligi sababli o'rniga 318 chiqdi"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />

            {formType !== 'RESCHEDULE' && (
              <FormControlLabel
                control={
                  <Checkbox size="small" checked={includeUnscheduledDays} onChange={(e) => setIncludeUnscheduledDays(e.target.checked)} />
                }
                label={
                  <Typography variant="body2">
                    Grafikda bo‘lmagan kunlarga ham rejadan tashqari qo‘shimcha xizmat kuni sifatida qo‘shilsin
                  </Typography>
                }
              />
            )}

            {!editingRow && (
              <Alert severity="info" sx={{ py: 0.5, borderRadius: 2 }}>
                <FormControlLabel
                  control={<Checkbox size="small" checked={recalculateNow} onChange={(e) => setRecalculateNow(e.target.checked)} />}
                  label={
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      Saqlash bilan birga o‘tgan sanalar uchun GPS xulosalarini darhol qayta hisoblash
                    </Typography>
                  }
                />
              </Alert>
            )}
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setDialogOpen(false)} color="inherit" sx={{ textTransform: 'none' }}>
            Bekor qilish
          </Button>
          <Button
            variant="contained"
            disabled={saving}
            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <Save />}
            onClick={handleSave}
            sx={{ fontWeight: 700, textTransform: 'none' }}
          >
            {saving ? 'Saqlanmoqda...' : 'Tuzatishni saqlash'}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
