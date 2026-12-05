import {
  Add,
  CheckCircleOutlined,
  Clear,
  DirectionsCarOutlined,
  ErrorOutlined,
  LocationOnOutlined,
  Save,
  Search,
  TodayOutlined
} from '@mui/icons-material';
import {
  Box,
  Button,
  Chip,
  DialogActions,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
  alpha,
  useTheme
} from '@mui/material';
import React, { useMemo, useState } from 'react';
import DraggableDialog from 'ui-component/extended/DraggableDialog';
import { useVisitGrafikStore } from './useVisitGrafikStore';

const WEEKDAYS = [
  { day: 1, short: 'Du', full: 'Dushanba' },
  { day: 2, short: 'Se', full: 'Seshanba' },
  { day: 3, short: 'Chor', full: 'Chorshanba' },
  { day: 4, short: 'Pay', full: 'Payshanba' },
  { day: 5, short: 'Juma', full: 'Juma' },
  { day: 6, short: 'Sha', full: 'Shanba' },
  { day: 7, short: 'Yak', full: 'Yakshanba' }
];

function getTodayWeekday(): number {
  const jsDay = new Date().getDay(); // 0=Sun..6=Sat
  return jsDay === 0 ? 7 : jsDay;
}

function HeaderVisitGPage() {
  const theme = useTheme();
  const {
    automobiles,
    filterValue,
    statusFilter,
    dayFilter,
    setFilterValue,
    setStatusFilter,
    setDayFilter,
    clearFilter,
    addAutoMobile
  } = useVisitGrafikStore();

  const [openAddDialog, setOpenAddDialog] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [model, setModel] = useState('');
  const [capacityMkub, setCapacityMkub] = useState('14');
  const [year, setYear] = useState('');
  const [km, setKm] = useState('');
  const [currentDriver, setCurrentDriver] = useState('');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState<'soz' | 'nosoz'>('soz');
  const [tozamakonId, setTozamakonId] = useState('');

  const todayDay = getTodayWeekday();
  const todayLabel = WEEKDAYS.find((w) => w.day === todayDay)?.full || '';

  const stats = useMemo(() => {
    const totalCars = automobiles.length;
    const sozCars = automobiles.filter((a) => a.status === 'soz').length;
    const nosozCars = totalCars - sozCars;
    const totalRoutes = automobiles.reduce((acc, a) => acc + (a.mahallalar?.length || 0), 0);
    const uniqueMahallas = new Set(automobiles.flatMap((a) => (a.mahallalar || []).map((m) => m.mahallaId))).size;
    const totalCapacity = automobiles
      .filter((a) => a.status === 'soz')
      .reduce((acc, a) => acc + (a.capacityMkub || 14), 0);

    let todayMahallas = 0;
    let todayCars = 0;
    automobiles.forEach((a) => {
      const hasToday = a.mahallalar?.some((m) => m.service?.some((s) => s.day === todayDay));
      if (hasToday) todayCars += 1;
      a.mahallalar?.forEach((m) => {
        if (m.service?.some((s) => s.day === todayDay)) {
          todayMahallas += 1;
        }
      });
    });

    return { totalCars, sozCars, nosozCars, totalRoutes, uniqueMahallas, totalCapacity, todayMahallas, todayCars };
  }, [automobiles, todayDay]);

  const handleAddButtonClick = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      await addAutoMobile({
        name: name.trim().toUpperCase(),
        model: model.trim() || 'Maxsus texnika',
        capacityMkub: Number(capacityMkub) || 14,
        ...(year ? { year: Number(year) } : {}),
        ...(km ? { km: Number(km) } : {}),
        currentDriver: currentDriver.trim() || undefined,
        phone: phone.trim() || undefined,
        status,
        ...(tozamakonId ? { tozamakonId: Number(tozamakonId) } : {}),
        mahallalar: []
      });
      setOpenAddDialog(false);
      setName('');
      setModel('');
      setCapacityMkub('14');
      setYear('');
      setKm('');
      setCurrentDriver('');
      setPhone('');
      setStatus('soz');
      setTozamakonId('');
    } finally {
      setSaving(false);
    }
  };

  const hasActiveFilters = Boolean(filterValue || statusFilter !== 'all' || dayFilter !== null);

  return (
    <Stack spacing={2}>
      {/* Top title & Add button */}
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'center' }} spacing={1.5}>
        <Box>
          <Typography variant="h4" fontWeight={700}>
            Avtomobillar va mahallalar haftalik grafigi
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Katakchaga bosib xizmat hajmini tezkor tahrirlang. Qator oxiridan mahalla qo‘shish yoki o‘chirish mumkin.
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setOpenAddDialog(true)}
          sx={{ borderRadius: 2, px: 2.5, py: 1, fontWeight: 600, whiteSpace: 'nowrap' }}
        >
          Avtomobil qo‘shish
        </Button>
      </Stack>

      {/* Compact KPI Cards */}
      <Grid container spacing={1.5}>
        <Grid size={{ xs: 6, md: 3 }}>
          <Paper
            variant="outlined"
            sx={{
              p: 1.5,
              borderRadius: 2,
              bgcolor: alpha(theme.palette.primary.main, 0.06),
              borderColor: alpha(theme.palette.primary.main, 0.2)
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1.25}>
              <DirectionsCarOutlined color="primary" />
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Jami texnika
                </Typography>
                <Stack direction="row" alignItems="baseline" spacing={1}>
                  <Typography variant="h5" fontWeight={700}>
                    {stats.totalCars} ta
                  </Typography>
                  <Typography variant="caption" color="success.main" fontWeight={600}>
                    {stats.sozCars} soz
                  </Typography>
                  {stats.nosozCars > 0 && (
                    <Typography variant="caption" color="error.main" fontWeight={600}>
                      {stats.nosozCars} nosoz
                    </Typography>
                  )}
                </Stack>
              </Box>
            </Stack>
          </Paper>
        </Grid>

        <Grid size={{ xs: 6, md: 3 }}>
          <Paper
            variant="outlined"
            sx={{
              p: 1.5,
              borderRadius: 2,
              bgcolor: alpha(theme.palette.info.main, 0.06),
              borderColor: alpha(theme.palette.info.main, 0.2)
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1.25}>
              <LocationOnOutlined color="info" />
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Biriktirilgan mahallalar
                </Typography>
                <Stack direction="row" alignItems="baseline" spacing={1}>
                  <Typography variant="h5" fontWeight={700}>
                    {stats.uniqueMahallas} ta
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    ({stats.totalRoutes} yo‘nalish)
                  </Typography>
                </Stack>
              </Box>
            </Stack>
          </Paper>
        </Grid>

        <Grid size={{ xs: 6, md: 3 }}>
          <Paper
            variant="outlined"
            sx={{
              p: 1.5,
              borderRadius: 2,
              bgcolor: alpha(theme.palette.success.main, 0.06),
              borderColor: alpha(theme.palette.success.main, 0.2)
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1.25}>
              <TodayOutlined color="success" />
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Bugun ({todayLabel})
                </Typography>
                <Stack direction="row" alignItems="baseline" spacing={1}>
                  <Typography variant="h5" fontWeight={700}>
                    {stats.todayMahallas} mahalla
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {stats.todayCars} mashina
                  </Typography>
                </Stack>
              </Box>
            </Stack>
          </Paper>
        </Grid>

        <Grid size={{ xs: 6, md: 3 }}>
          <Paper
            variant="outlined"
            sx={{
              p: 1.5,
              borderRadius: 2,
              bgcolor: alpha(theme.palette.warning.main, 0.06),
              borderColor: alpha(theme.palette.warning.main, 0.2)
            }}
          >
            <Stack direction="row" alignItems="center" spacing={1.25}>
              <CheckCircleOutlined color="warning" />
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Kunlik umumiy sig‘im
                </Typography>
                <Typography variant="h5" fontWeight={700}>
                  {stats.totalCapacity} m³
                </Typography>
              </Box>
            </Stack>
          </Paper>
        </Grid>
      </Grid>

      {/* Search & Filter Toolbar */}
      <Paper
        variant="outlined"
        sx={{
          p: 1.5,
          borderRadius: 2,
          bgcolor: alpha(theme.palette.background.default, 0.4)
        }}
      >
        <Stack direction={{ xs: 'column', lg: 'row' }} spacing={1.5} alignItems={{ xs: 'stretch', lg: 'center' }} justifyContent="space-between">
          <TextField
            size="small"
            placeholder="Davlat raqami, mahalla yoki haydovchi bo‘yicha qidirish..."
            value={filterValue}
            onChange={(e) => setFilterValue(e.target.value)}
            sx={{ minWidth: { xs: '100%', md: 320 } }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Search fontSize="small" color="action" />
                  </InputAdornment>
                ),
                endAdornment: filterValue ? (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={() => setFilterValue('')}>
                      <Clear fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ) : null
              }
            }}
          />

          <Stack direction="row" spacing={0.75} flexWrap="wrap" alignItems="center" useFlexGap>
            <Chip
              label="Barchasi"
              size="small"
              variant={dayFilter === null ? 'filled' : 'outlined'}
              color={dayFilter === null ? 'primary' : 'default'}
              onClick={() => setDayFilter(null)}
            />
            {WEEKDAYS.map((w) => {
              const isToday = w.day === todayDay;
              const active = dayFilter === w.day;
              return (
                <Chip
                  key={w.day}
                  label={isToday ? `${w.short} •` : w.short}
                  size="small"
                  variant={active ? 'filled' : 'outlined'}
                  color={active ? 'primary' : isToday ? 'success' : 'default'}
                  onClick={() => setDayFilter(active ? null : w.day)}
                />
              );
            })}

            <Box sx={{ width: 1, height: 20, bgcolor: 'divider', mx: 0.5, display: { xs: 'none', sm: 'block' } }} />

            <Chip
              icon={<CheckCircleOutlined fontSize="small" />}
              label="Soz"
              size="small"
              variant={statusFilter === 'soz' ? 'filled' : 'outlined'}
              color={statusFilter === 'soz' ? 'success' : 'default'}
              onClick={() => setStatusFilter(statusFilter === 'soz' ? 'all' : 'soz')}
            />
            <Chip
              icon={<ErrorOutlined fontSize="small" />}
              label="Nosoz"
              size="small"
              variant={statusFilter === 'nosoz' ? 'filled' : 'outlined'}
              color={statusFilter === 'nosoz' ? 'error' : 'default'}
              onClick={() => setStatusFilter(statusFilter === 'nosoz' ? 'all' : 'nosoz')}
            />

            {hasActiveFilters && (
              <Button size="small" color="inherit" onClick={clearFilter} startIcon={<Clear fontSize="small" />}>
                Tozalash
              </Button>
            )}
          </Stack>
        </Stack>
      </Paper>

      {/* Add Automobile Dialog */}
      <DraggableDialog open={openAddDialog} title="Yangi avtomobil qo‘shish" onClose={() => setOpenAddDialog(false)}>
        <Box component="form" sx={{ pt: 1 }}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                label="Davlat raqami *"
                placeholder="Masalan: 30 564 OAA"
                value={name}
                onChange={(e) => setName(e.target.value)}
                fullWidth
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                label="Sig‘imi (m³)"
                type="number"
                value={capacityMkub}
                onChange={(e) => setCapacityMkub(e.target.value)}
                fullWidth
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField label="Modeli" placeholder="Isuzu / MAN / Howo" value={model} onChange={(e) => setModel(e.target.value)} fullWidth />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField label="Holati" select value={status} onChange={(e) => setStatus(e.target.value as 'soz' | 'nosoz')} fullWidth>
                <MenuItem value="soz">Soz</MenuItem>
                <MenuItem value="nosoz">Nosoz</MenuItem>
              </TextField>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField label="Haydovchi F.I.O." value={currentDriver} onChange={(e) => setCurrentDriver(e.target.value)} fullWidth />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField label="Telefon raqami" value={phone} onChange={(e) => setPhone(e.target.value)} fullWidth />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField label="Yili" type="number" value={year} onChange={(e) => setYear(e.target.value)} fullWidth />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField label="Probeg (km)" type="number" value={km} onChange={(e) => setKm(e.target.value)} fullWidth />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField label="Tozamakon ID" type="number" value={tozamakonId} onChange={(e) => setTozamakonId(e.target.value)} fullWidth />
            </Grid>
          </Grid>
        </Box>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setOpenAddDialog(false)} color="inherit">
            Bekor qilish
          </Button>
          <Button variant="contained" disabled={!name.trim() || saving} onClick={handleAddButtonClick} startIcon={<Save />}>
            {saving ? 'Saqlanmoqda...' : 'Saqlash'}
          </Button>
        </DialogActions>
      </DraggableDialog>
    </Stack>
  );
}

export default HeaderVisitGPage;
