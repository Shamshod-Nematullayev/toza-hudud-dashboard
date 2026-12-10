import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  IconButton,
  InputAdornment,
  LinearProgress,
  MenuItem,
  Paper,
  Slider,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Tooltip,
  Typography
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import {
  CheckCircleOutlineOutlined,
  DoneAll,
  LocationOffOutlined,
  MyLocation,
  OpenInNew,
  Radar,
  Refresh,
  RestartAlt,
  Save,
  Search,
  Tune
} from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from 'utils/api';
import { lotinga } from 'helpers/lotinKiril';
import { confirmDialog } from 'ui-component/ConfirmDialog';
import { formatLatLng } from 'services/abonentLocation';

interface RadiusMahallaOption {
  id: number;
  name: string;
  defaultGpsRadiusMeters: number | null;
  effectiveDefaultRadiusMeters: number;
  totalAbonents: number;
  locatedAbonents: number;
  customRadiusCount: number;
}

interface StreetOption {
  name: string;
  count: number;
}

interface RadiusAbonentRow {
  residentId: number;
  accountNumber: string;
  fullName: string;
  mahallaId?: number;
  mahallaName: string;
  streetName: string;
  homeNumber: string;
  hasLocation: boolean;
  lat: number | null;
  lng: number | null;
  customRadiusMeters: number | null;
  mahallaDefaultRadiusMeters: number;
  effectiveRadiusMeters: number;
}

type LocationFilterMode = 'located' | 'unlocated' | 'all';
type CustomRadiusFilterMode = 'all' | 'custom' | 'default';

const RADIUS_PRESETS = [
  { value: 30, label: '30 m', hint: "Tor ko'cha" },
  { value: 50, label: '50 m', hint: "Ko'p qavatli uy" },
  { value: 100, label: '100 m', hint: 'Odatiy mahalla' },
  { value: 200, label: '200 m', hint: 'Keng ko‘cha' },
  { value: 350, label: '350 m', hint: 'Tarqoq hovlilar' },
  { value: 500, label: '500 m', hint: 'Maksimal qamrov' }
];

export default function AbonentRadiusPage() {
  const theme = useTheme();

  // Ma'lumotlar va lug'atlar
  const [mahallas, setMahallas] = useState<RadiusMahallaOption[]>([]);
  const [streets, setStreets] = useState<StreetOption[]>([]);
  const [rows, setRows] = useState<RadiusAbonentRow[]>([]);
  const [total, setTotal] = useState(0);
  const [locatedTotalInScope, setLocatedTotalInScope] = useState(0);
  const [abonentsTotalInScope, setAbonentsTotalInScope] = useState(0);

  // Filtrlar
  const [selectedMahalla, setSelectedMahalla] = useState<RadiusMahallaOption | null>(null);
  const [selectedStreet, setSelectedStreet] = useState<StreetOption | null>(null);
  const [locationFilter, setLocationFilter] = useState<LocationFilterMode>('located');
  const [customRadiusFilter, setCustomRadiusFilter] = useState<CustomRadiusFilterMode>('all');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(50);

  // Holat va tanlash
  const [loading, setLoading] = useState(false);
  const [savingBulk, setSavingBulk] = useState(false);
  const [savingMahallaDefault, setSavingMahallaDefault] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  // Belgilanadigan radius (30..500)
  const [targetRadius, setTargetRadius] = useState<number>(100);
  const [mahallaDefaultInput, setMahallaDefaultInput] = useState<string>('30');

  // Qidiruv debounce
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(0);
    }, 320);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadMahallas = useCallback(async () => {
    try {
      const { data } = await api.get('/gps/radius/mahallas');
      const list: RadiusMahallaOption[] = data.data || [];
      setMahallas(list);
      setSelectedMahalla((prev) => {
        if (!prev) return null;
        return list.find((m) => m.id === prev.id) || prev;
      });
    } catch {
      toast.error("Mahallalar ro'yxatini yuklab bo'lmadi");
    }
  }, []);

  const loadStreets = useCallback(async () => {
    try {
      const { data } = await api.get('/gps/radius/streets', {
        params: {
          ...(selectedMahalla ? { mahallaId: selectedMahalla.id } : {}),
          locationFilter
        }
      });
      setStreets(data.data || []);
    } catch {
      setStreets([]);
    }
  }, [selectedMahalla, locationFilter]);

  const loadAbonents = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/gps/radius/abonents', {
        params: {
          ...(selectedMahalla ? { mahallaId: selectedMahalla.id } : {}),
          ...(selectedStreet ? { streetName: selectedStreet.name } : {}),
          locationFilter,
          hasCustomRadius: customRadiusFilter,
          ...(search ? { search } : {}),
          page: page + 1,
          limit: rowsPerPage
        }
      });
      setRows(data.data || []);
      setTotal(data.meta?.total ?? 0);
      setLocatedTotalInScope(data.meta?.locatedTotalInScope ?? 0);
      setAbonentsTotalInScope(data.meta?.abonentsTotalInScope ?? 0);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Abonentlarni yuklashda xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  }, [selectedMahalla, selectedStreet, locationFilter, customRadiusFilter, search, page, rowsPerPage]);

  useEffect(() => {
    loadMahallas();
  }, [loadMahallas]);

  useEffect(() => {
    loadStreets();
  }, [loadStreets]);

  useEffect(() => {
    loadAbonents();
  }, [loadAbonents]);

  useEffect(() => {
    if (selectedMahalla) {
      setMahallaDefaultInput(String(selectedMahalla.effectiveDefaultRadiusMeters || 30));
    }
  }, [selectedMahalla]);

  // Filtr o'zgarganda tanlangan qatorlarni tozalaymiz
  useEffect(() => {
    setSelectedIds(new Set());
  }, [selectedMahalla?.id, selectedStreet?.name, locationFilter, customRadiusFilter, search]);

  const allCurrentPageSelected = useMemo(() => rows.length > 0 && rows.every((r) => selectedIds.has(r.residentId)), [rows, selectedIds]);

  const someCurrentPageSelected = useMemo(
    () => rows.some((r) => selectedIds.has(r.residentId)) && !allCurrentPageSelected,
    [rows, selectedIds, allCurrentPageSelected]
  );

  const toggleSelectAllOnPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allCurrentPageSelected) {
        rows.forEach((r) => next.delete(r.residentId));
      } else {
        rows.forEach((r) => next.add(r.residentId));
      }
      return next;
    });
  };

  const toggleRow = (residentId: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(residentId)) next.delete(residentId);
      else next.add(residentId);
      return next;
    });
  };

  const clampInputRadius = (raw: number): number => {
    if (!Number.isFinite(raw)) return 30;
    return Math.min(500, Math.max(30, Math.round(raw)));
  };

  const applyRadiusBulk = async (mode: 'selected' | 'filter', radiusValue: number | null) => {
    if (mode === 'selected' && selectedIds.size === 0) {
      toast.warning('Avval jadvaldan abonentlarni belgilang');
      return;
    }
    if (mode === 'filter' && total === 0) {
      toast.warning("Filtr bo'yicha abonentlar topilmadi");
      return;
    }

    const clamped = radiusValue === null ? null : clampInputRadius(radiusValue);

    if (mode === 'filter' && total > 1) {
      const actionLabel =
        clamped === null
          ? `Filtrdagi barcha ${total} ta abonentning individual radiusini bekor qilib, mahalla standartiga qaytarmoqchimisiz?`
          : `Filtrdagi barcha ${total} ta abonentga ${clamped} metr qamrov radiusini biriktirmoqchimisiz?`;
      const ok = await confirmDialog({
        title: clamped === null ? 'Standart radiusga qaytarish' : 'Ommaviy radius belgilash',
        message: actionLabel,
        confirmText: clamped === null ? 'Qaytarish' : `${clamped} m qo'llash`
      });
      if (!ok) return;
    }

    setSavingBulk(true);
    try {
      const payload =
        mode === 'selected'
          ? {
              mode: 'selected',
              residentIds: Array.from(selectedIds),
              radiusMeters: clamped
            }
          : {
              mode: 'filter',
              filters: {
                ...(selectedMahalla ? { mahallaId: selectedMahalla.id } : {}),
                ...(selectedStreet ? { streetName: selectedStreet.name } : {}),
                locationFilter,
                hasCustomRadius: customRadiusFilter,
                ...(search ? { search } : {})
              },
              radiusMeters: clamped
            };

      const { data } = await api.post('/gps/radius/bulk-assign', payload);
      toast.success(
        clamped === null
          ? `${data.updatedCount} ta abonent standart radiusga qaytarildi`
          : `${data.updatedCount} ta abonentga ${clamped} metr radius saqlandi`
      );
      setSelectedIds(new Set());
      await Promise.all([loadAbonents(), loadMahallas()]);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Radiusni saqlashda xatolik yuz berdi');
    } finally {
      setSavingBulk(false);
    }
  };

  const handleSaveMahallaDefault = async (resetToGlobal = false) => {
    if (!selectedMahalla) return;
    const parsed = resetToGlobal ? null : clampInputRadius(Number(mahallaDefaultInput));
    setSavingMahallaDefault(true);
    try {
      await api.put(`/gps/radius/mahalla/${selectedMahalla.id}`, {
        defaultGpsRadiusMeters: parsed
      });
      toast.success(
        parsed === null
          ? `${lotinga(selectedMahalla.name)} mahallasi umumiy 30 m standartga qaytarildi`
          : `${lotinga(selectedMahalla.name)} mahallasi uchun standart radius ${parsed} m qilib saqlandi`
      );
      await Promise.all([loadMahallas(), loadAbonents()]);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Mahalla standart radiusini saqlab bo‘lmadi');
    } finally {
      setSavingMahallaDefault(false);
    }
  };

  return (
    <Stack spacing={2}>
      {/* Sarlavha va qamrov statistikasi */}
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
          direction={{ xs: 'column', md: 'row' }}
          spacing={2}
          sx={{ justifyContent: 'space-between', alignItems: { xs: 'flex-start', md: 'center' } }}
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
                bgcolor: alpha('#0284c7', 0.14),
                color: '#0284c7',
                border: '1px solid',
                borderColor: alpha('#0284c7', 0.3)
              }}
            >
              <Radar />
            </Box>
            <Box>
              <Typography variant="h3" sx={{ fontWeight: 800, letterSpacing: -0.2 }}>
                Abonentlar qamrov radiusi
              </Typography>
              <Typography variant="body2" color="text.secondary">
                GPS tekshiruvida texnika xonadonga kelgan deb hisoblanadigan masofani (30 m – 500 m) hudud va ko‘chalar bo‘yicha belgilash
              </Typography>
            </Box>
          </Stack>

          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
            <Chip
              icon={<MyLocation fontSize="small" />}
              label={`Joylashuvi bor: ${locatedTotalInScope.toLocaleString()} ta`}
              color="success"
              variant="outlined"
              sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
            />
            <Chip
              label={`Jami doirada: ${abonentsTotalInScope.toLocaleString()} ta`}
              variant="outlined"
              sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
            />
            <Tooltip title="Ma'lumotlarni yangilash">
              <IconButton
                size="small"
                onClick={() => {
                  loadMahallas();
                  loadAbonents();
                }}
              >
                <Refresh fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        </Stack>
      </Paper>

      {/* SIGNATURE ELEMENT: Qamrov Radiusi Boshqaruv Pulti (30m - 500m) */}
      <Paper
        elevation={0}
        sx={{
          p: 2.25,
          borderRadius: 2.5,
          border: '1.5px solid',
          borderColor: selectedIds.size > 0 ? 'primary.main' : 'divider',
          transition: 'border-color 0.2s ease'
        }}
      >
        <Grid container spacing={2.5} sx={{ alignItems: 'center' }}>
          <Grid size={{ xs: 12, lg: 7 }}>
            <Stack spacing={1.25}>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Tune fontSize="small" color="primary" />
                  <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                    O‘rnatiladigan qamrov radiusi
                  </Typography>
                </Stack>
                <TextField
                  size="small"
                  type="number"
                  value={targetRadius}
                  onChange={(e) => setTargetRadius(Math.max(0, Math.min(500, Number(e.target.value))))}
                  onBlur={() => setTargetRadius((v) => clampInputRadius(v))}
                  sx={{
                    width: 135,
                    '& input': {
                      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                      fontWeight: 800,
                      fontSize: '1rem'
                    }
                  }}
                  slotProps={{
                    htmlInput: { min: 30, max: 500, step: 5 },
                    input: {
                      endAdornment: <InputAdornment position="end">m</InputAdornment>
                    }
                  }}
                />
              </Stack>

              <Box sx={{ px: 1 }}>
                <Slider
                  value={Math.min(500, Math.max(30, targetRadius || 30))}
                  min={30}
                  max={500}
                  step={5}
                  onChange={(_, val) => setTargetRadius(val as number)}
                  valueLabelDisplay="auto"
                  valueLabelFormat={(v) => `${v} m`}
                  marks={[
                    { value: 30, label: '30m' },
                    { value: 100, label: '100m' },
                    { value: 250, label: '250m' },
                    { value: 500, label: '500m' }
                  ]}
                />
              </Box>

              {/* Tezkor shablonlar */}
              <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', gap: 0.75 }}>
                {RADIUS_PRESETS.map((preset) => {
                  const active = targetRadius === preset.value;
                  return (
                    <Chip
                      key={preset.value}
                      size="small"
                      clickable
                      color={active ? 'primary' : 'default'}
                      variant={active ? 'filled' : 'outlined'}
                      onClick={() => setTargetRadius(preset.value)}
                      label={`${preset.label} · ${preset.hint}`}
                      sx={{
                        fontWeight: active ? 700 : 500,
                        fontVariantNumeric: 'tabular-nums'
                      }}
                    />
                  );
                })}
              </Stack>
            </Stack>
          </Grid>

          <Grid size={{ xs: 12, lg: 5 }}>
            <Stack
              spacing={1.25}
              sx={{
                p: 1.75,
                borderRadius: 2,
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                border: '1px solid',
                borderColor: 'divider'
              }}
            >
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                TANLANGAN YOKI FILTRDAGI ABONENTLARGA BIRIKTIRISH
              </Typography>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                <Button
                  fullWidth
                  variant="contained"
                  color="primary"
                  disabled={savingBulk || selectedIds.size === 0}
                  startIcon={savingBulk ? <CircularProgress size={16} color="inherit" /> : <CheckCircleOutlineOutlined />}
                  onClick={() => applyRadiusBulk('selected', targetRadius)}
                  sx={{ fontWeight: 700, textTransform: 'none' }}
                >
                  Tanlanganlarga ({selectedIds.size})
                </Button>

                <Button
                  fullWidth
                  variant="contained"
                  color="success"
                  disabled={savingBulk || total === 0}
                  startIcon={savingBulk ? <CircularProgress size={16} color="inherit" /> : <DoneAll />}
                  onClick={() => applyRadiusBulk('filter', targetRadius)}
                  sx={{ fontWeight: 700, textTransform: 'none', bgcolor: '#15803d', '&:hover': { bgcolor: '#166534' } }}
                >
                  Filtrdagi barchasiga ({total})
                </Button>
              </Stack>

              <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <Button
                  size="small"
                  color="inherit"
                  disabled={savingBulk || (selectedIds.size === 0 && total === 0)}
                  startIcon={<RestartAlt fontSize="small" />}
                  onClick={() => applyRadiusBulk(selectedIds.size > 0 ? 'selected' : 'filter', null)}
                  sx={{ textTransform: 'none', color: 'text.secondary' }}
                >
                  {selectedIds.size > 0
                    ? `Tanlanganlarni (${selectedIds.size}) standartga qaytarish`
                    : 'Filtrdagilarni standartga qaytarish'}
                </Button>

                {selectedIds.size > 0 && (
                  <Button size="small" onClick={() => setSelectedIds(new Set())} sx={{ textTransform: 'none' }}>
                    Belgilashni tozalash
                  </Button>
                )}
              </Stack>
            </Stack>
          </Grid>
        </Grid>
      </Paper>

      {/* Filtrlar va tanlangan mahalla standart radiusi */}
      <Paper elevation={0} sx={{ p: 2, borderRadius: 2.5, border: '1px solid', borderColor: 'divider' }}>
        <Grid container spacing={1.5} sx={{ alignItems: 'center' }}>
          <Grid size={{ xs: 12, sm: 6, md: 3.5 }}>
            <Autocomplete
              size="small"
              options={mahallas}
              value={selectedMahalla}
              onChange={(_, v) => {
                setSelectedMahalla(v);
                setSelectedStreet(null);
                setPage(0);
              }}
              getOptionLabel={(o) => `${lotinga(o.name)} (${o.locatedAbonents}/${o.totalAbonents})`}
              isOptionEqualToValue={(a, b) => a.id === b.id}
              renderInput={(params) => <TextField {...params} label="Mahalla (Hudud)" placeholder="Barcha mahallalar" />}
              renderOption={(props, option) => (
                <li {...props} key={option.id}>
                  <Stack direction="row" sx={{ width: '100%', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}>
                    <Typography variant="body2" noWrap>
                      {lotinga(option.name)}
                    </Typography>
                    <Stack direction="row" spacing={0.5}>
                      <Chip
                        size="small"
                        label={`📍 ${option.locatedAbonents}`}
                        color={option.locatedAbonents > 0 ? 'success' : 'default'}
                        variant="outlined"
                        sx={{ height: 20, fontSize: '0.7rem' }}
                      />
                      <Chip
                        size="small"
                        label={`${option.effectiveDefaultRadiusMeters}m`}
                        variant="outlined"
                        sx={{ height: 20, fontSize: '0.7rem', fontFamily: 'monospace' }}
                      />
                    </Stack>
                  </Stack>
                </li>
              )}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Autocomplete
              size="small"
              options={streets}
              value={selectedStreet}
              onChange={(_, v) => {
                setSelectedStreet(v);
                setPage(0);
              }}
              getOptionLabel={(o) => `${lotinga(o.name)} (${o.count})`}
              isOptionEqualToValue={(a, b) => a.name === b.name}
              renderInput={(params) => <TextField {...params} label="Ko‘cha" placeholder="Barcha ko‘chalar" />}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 2.5 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="GPS joylashuv nuqtasi"
              value={locationFilter}
              onChange={(e) => {
                setLocationFilter(e.target.value as LocationFilterMode);
                setSelectedStreet(null);
                setPage(0);
              }}
            >
              <MenuItem value="located">Faqat joylashuvi belgilanganlar</MenuItem>
              <MenuItem value="unlocated">Joylashuvi belgilanmaganlar</MenuItem>
              <MenuItem value="all">Barcha abonentlar</MenuItem>
            </TextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              fullWidth
              size="small"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              label="Qidirish"
              placeholder="F.I.Sh, hisob raqam, uy..."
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
          </Grid>
        </Grid>

        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={1.5}
          sx={{
            mt: 1.5,
            pt: 1.5,
            borderTop: '1px dashed',
            borderColor: 'divider',
            justifyContent: 'space-between',
            alignItems: { xs: 'stretch', md: 'center' }
          }}
        >
          {/* Qo'shimcha radius turi filtri */}
          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 0.5 }}>
            <Typography variant="caption" color="text.secondary" sx={{ mr: 0.5, fontWeight: 600 }}>
              Radius holati:
            </Typography>
            {[
              { key: 'all', label: 'Barchasi' },
              { key: 'custom', label: 'Individual berilganlar' },
              { key: 'default', label: 'Standartdagilar' }
            ].map((item) => (
              <Chip
                key={item.key}
                size="small"
                clickable
                label={item.label}
                color={customRadiusFilter === item.key ? 'primary' : 'default'}
                variant={customRadiusFilter === item.key ? 'filled' : 'outlined'}
                onClick={() => {
                  setCustomRadiusFilter(item.key as CustomRadiusFilterMode);
                  setPage(0);
                }}
              />
            ))}
          </Stack>

          {/* Mahalla tanlanganda uning standart radiusini bir joyda sozlash */}
          {selectedMahalla && (
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                <b>{lotinga(selectedMahalla.name)}</b> mahallasi standarti:
              </Typography>
              <TextField
                size="small"
                type="number"
                value={mahallaDefaultInput}
                onChange={(e) => setMahallaDefaultInput(e.target.value)}
                sx={{ width: 105, '& input': { py: 0.5, fontFamily: 'monospace', fontWeight: 700 } }}
                slotProps={{
                  htmlInput: { min: 30, max: 500 },
                  input: { endAdornment: <InputAdornment position="end">m</InputAdornment> }
                }}
              />
              <Button
                size="small"
                variant="outlined"
                disabled={savingMahallaDefault}
                startIcon={<Save fontSize="small" />}
                onClick={() => handleSaveMahallaDefault(false)}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Mahalla standartini saqlash
              </Button>
              {selectedMahalla.defaultGpsRadiusMeters !== null && (
                <Tooltip title="Tashkilot umumiy 30 m standartiga qaytarish">
                  <IconButton size="small" onClick={() => handleSaveMahallaDefault(true)} disabled={savingMahallaDefault}>
                    <RestartAlt fontSize="small" />
                  </IconButton>
                </Tooltip>
              )}
            </Stack>
          )}
        </Stack>
      </Paper>

      {locationFilter === 'unlocated' && (
        <Alert severity="info" sx={{ borderRadius: 2 }}>
          Bu ro‘yxatdagi abonentlarning xaritadagi nuqtasi hali kiritilmagan. Ularga hozirdan qamrov radiusini biriktirib qo‘yishingiz
          mumkin — keyinchalik xonadon nuqtasi xaritada belgilanganda shu radius avtomatik kuchga kiradi.
        </Alert>
      )}

      {/* Abonentlar jadvali */}
      <Paper elevation={0} sx={{ borderRadius: 2.5, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}>
        {loading && <LinearProgress />}
        <TableContainer sx={{ maxHeight: 'calc(100vh - 420px)', minHeight: 320 }}>
          <Table stickyHeader size="small">
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox">
                  <Checkbox
                    size="small"
                    checked={allCurrentPageSelected}
                    indeterminate={someCurrentPageSelected}
                    onChange={toggleSelectAllOnPage}
                  />
                </TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Hisob raqam & Abonent</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Mahalla</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Ko‘cha va uy</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>GPS nuqtasi</TableCell>
                <TableCell sx={{ fontWeight: 700, minWidth: 210 }}>Amaldagi qamrov radiusi</TableCell>
                <TableCell align="right" sx={{ fontWeight: 700 }}>
                  Tezkor amal
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {!loading && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.5 }}>
                      Tanlangan filtr bo‘yicha abonentlar topilmadi
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {locationFilter === 'located'
                        ? "Ushbu hududda GPS nuqtasi belgilangan abonentlar yo'q. Filtrdan «Barcha abonentlar» ni tanlab ko'ring."
                        : "Mahalla, ko'cha yoki qidiruv so'zini o'zgartirib ko'ring."}
                    </Typography>
                  </TableCell>
                </TableRow>
              )}

              {rows.map((row) => {
                const isSelected = selectedIds.has(row.residentId);
                const isCustom = row.customRadiusMeters !== null;
                const fillPct = Math.min(100, Math.max(6, Math.round((row.effectiveRadiusMeters / 500) * 100)));

                return (
                  <TableRow
                    key={row.residentId}
                    hover
                    selected={isSelected}
                    onClick={() => toggleRow(row.residentId)}
                    sx={{ cursor: 'pointer' }}
                  >
                    <TableCell padding="checkbox" onClick={(e) => e.stopPropagation()}>
                      <Checkbox size="small" checked={isSelected} onChange={() => toggleRow(row.residentId)} />
                    </TableCell>

                    <TableCell>
                      <Typography variant="body2" sx={{ fontWeight: 700 }}>
                        {row.fullName || '—'}
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', color: 'primary.main', fontWeight: 600 }}
                      >
                        {row.accountNumber || `#${row.residentId}`}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      <Typography variant="body2">{row.mahallaName ? lotinga(row.mahallaName) : '—'}</Typography>
                    </TableCell>

                    <TableCell>
                      <Typography variant="body2">
                        {[row.streetName && lotinga(row.streetName), row.homeNumber].filter(Boolean).join(', ') || '—'}
                      </Typography>
                    </TableCell>

                    <TableCell>
                      {row.hasLocation && row.lat !== null && row.lng !== null ? (
                        <Tooltip title={formatLatLng(row.lat, row.lng)}>
                          <Chip
                            size="small"
                            color="success"
                            variant="outlined"
                            icon={<MyLocation sx={{ fontSize: '14px !important' }} />}
                            label="Belgilangan"
                            sx={{ height: 22, fontWeight: 600 }}
                          />
                        </Tooltip>
                      ) : (
                        <Chip
                          size="small"
                          variant="outlined"
                          icon={<LocationOffOutlined sx={{ fontSize: '14px !important' }} />}
                          label="Nuqta yo‘q"
                          sx={{ height: 22, color: 'text.secondary' }}
                        />
                      )}
                    </TableCell>

                    <TableCell>
                      <Stack spacing={0.5}>
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                          <Typography
                            variant="subtitle2"
                            sx={{
                              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                              fontWeight: 800,
                              color: isCustom ? 'primary.main' : 'text.primary'
                            }}
                          >
                            {row.effectiveRadiusMeters} m
                          </Typography>
                          <Chip
                            size="small"
                            label={isCustom ? 'Individual' : 'Standart'}
                            color={isCustom ? 'primary' : 'default'}
                            variant={isCustom ? 'filled' : 'outlined'}
                            sx={{ height: 19, fontSize: '0.68rem', fontWeight: 700 }}
                          />
                        </Stack>
                        <Box
                          sx={{
                            width: 140,
                            height: 5,
                            borderRadius: 3,
                            bgcolor: alpha(theme.palette.primary.main, 0.12),
                            overflow: 'hidden'
                          }}
                        >
                          <Box
                            sx={{
                              width: `${fillPct}%`,
                              height: '100%',
                              borderRadius: 3,
                              bgcolor: isCustom ? 'primary.main' : 'text.disabled'
                            }}
                          />
                        </Box>
                      </Stack>
                    </TableCell>

                    <TableCell align="right" onClick={(e) => e.stopPropagation()}>
                      <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'flex-end', alignItems: 'center' }}>
                        <Tooltip title={`Ushbu abonentga ${targetRadius} m qo'llash`}>
                          <Button
                            size="small"
                            variant="outlined"
                            disabled={savingBulk || row.customRadiusMeters === targetRadius}
                            onClick={async () => {
                              setSavingBulk(true);
                              try {
                                await api.post('/gps/radius/bulk-assign', {
                                  mode: 'selected',
                                  residentIds: [row.residentId],
                                  radiusMeters: clampInputRadius(targetRadius)
                                });
                                toast.success(`${row.fullName || row.accountNumber}: ${targetRadius} m saqlandi`);
                                loadAbonents();
                              } catch {
                                toast.error('Saqlashda xatolik');
                              } finally {
                                setSavingBulk(false);
                              }
                            }}
                            sx={{
                              textTransform: 'none',
                              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                              fontWeight: 700,
                              py: 0.25,
                              minWidth: 68
                            }}
                          >
                            {targetRadius} m
                          </Button>
                        </Tooltip>
                        <Tooltip title="Abonent kartochkasini ochish">
                          <IconButton size="small" component={RouterLink} to={`/abonent/${row.residentId}/details`} target="_blank">
                            <OpenInNew fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>

        <Divider />
        <TablePagination
          component="div"
          count={total}
          page={page}
          onPageChange={(_, newPage) => setPage(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[25, 50, 100, 250]}
          labelRowsPerPage="Sahifada:"
          labelDisplayedRows={({ from, to, count }) => `${from}–${to} / jami ${count}`}
        />
      </Paper>
    </Stack>
  );
}
