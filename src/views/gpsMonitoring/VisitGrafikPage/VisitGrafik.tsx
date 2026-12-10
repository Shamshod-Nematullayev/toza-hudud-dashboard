import {
  Add,
  Check,
  DeleteOutlined,
  DirectionsCarOutlined,
  EditOutlined,
  PersonOutlined,
  PhoneOutlined,
  Save
} from '@mui/icons-material';
import {
  Autocomplete,
  Box,
  Button,
  Chip,
  DialogActions,
  Grid,
  IconButton,
  LinearProgress,
  MenuItem,
  Paper,
  Popover,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  alpha,
  useTheme
} from '@mui/material';
import { kirillga, lotinga } from 'helpers/lotinKiril';
import i18n from 'languageConfig';
import React, { useEffect, useMemo, useState } from 'react';
import DraggableDialog from 'ui-component/extended/DraggableDialog';
import MahallaSelection from 'ui-component/MahallaSelection';
import api from 'utils/api';
import { AutoMobile, BiriktirilganMahalla, ServiceSlot, useVisitGrafikStore } from './useVisitGrafikStore';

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
  const jsDay = new Date().getDay();
  return jsDay === 0 ? 7 : jsDay;
}

function formatMahallaName(name: string): string {
  if (!name) return '';
  return i18n.language === 'uz' ? lotinga(name) : kirillga(name);
}

interface CellPopoverState {
  anchorEl: HTMLElement;
  auto: AutoMobile;
  mahalla: BiriktirilganMahalla;
  day: number;
  slot?: ServiceSlot;
}

interface MahallaModalState {
  mode: 'add' | 'edit';
  auto: AutoMobile;
  originalMahallaId?: number;
  mahallaId: number | string;
  mahallaName: string;
  service: ServiceSlot[];
}

interface CarEditState {
  auto: AutoMobile;
  name: string;
  model: string;
  capacityMkub: string;
  currentDriver: string;
  phone: string;
  status: 'soz' | 'nosoz';
  wialonId: number | null;
}

function VisitGrafik() {
  const theme = useTheme();
  const {
    automobiles,
    loading,
    filterValue,
    statusFilter,
    dayFilter,
    fetchVisitGrafik,
    updateAutoMobile,
    deleteAutoMobile,
    addMahallaToAuto,
    updateMahallaOfAuto,
    deleteMahallaOfAuto
  } = useVisitGrafikStore();

  const todayDay = getTodayWeekday();

  const [cellPopover, setCellPopover] = useState<CellPopoverState | null>(null);
  const [customVolume, setCustomVolume] = useState('');
  const [mahallaModal, setMahallaModal] = useState<MahallaModalState | null>(null);
  const [mahallaList, setMahallaList] = useState<{ id: number; name: string }[]>([]);
  const [smartGpsCars, setSmartGpsCars] = useState<{ id: number; name: string }[]>([]);
  const [carEdit, setCarEdit] = useState<CarEditState | null>(null);
  const [savingModal, setSavingModal] = useState(false);
  const [hoveredRowKey, setHoveredRowKey] = useState<string | null>(null);
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  useEffect(() => {
    fetchVisitGrafik();
    api
      .get('/gps/smartgps-cars')
      .then(({ data }) => {
        setSmartGpsCars(
          (data?.data || []).map((c: any) => ({
            id: Number(c.id),
            name: String(c.name || `Avtomobil #${c.id}`)
          }))
        );
      })
      .catch(() => {});
  }, [fetchVisitGrafik]);

  const filteredAutomobiles = useMemo(() => {
    const q = filterValue.trim().toLowerCase();
    const qLat = lotinga(q).toLowerCase();
    const qKir = kirillga(q).toLowerCase();

    return automobiles
      .filter((auto) => {
        if (statusFilter !== 'all' && auto.status !== statusFilter) return false;
        if (dayFilter !== null) {
          const hasDay = auto.mahallalar?.some((m) => m.service?.some((s) => s.day === dayFilter));
          if (!hasDay) return false;
        }
        if (!q) return true;

        const carMatch =
          auto.name.toLowerCase().includes(q) ||
          (auto.currentDriver || '').toLowerCase().includes(q) ||
          lotinga(auto.currentDriver || '')
            .toLowerCase()
            .includes(qLat);

        if (carMatch) return true;

        return auto.mahallalar?.some((m) => {
          const mName = (m.name || '').toLowerCase();
          return mName.includes(q) || lotinga(mName).toLowerCase().includes(qLat) || kirillga(mName).toLowerCase().includes(qKir);
        });
      })
      .map((auto) => {
        const filteredMahallas = (auto.mahallalar || []).filter((m) => {
          if (dayFilter !== null && !m.service?.some((s) => s.day === dayFilter)) return false;
          if (!q) return true;
          const carMatch =
            auto.name.toLowerCase().includes(q) ||
            (auto.currentDriver || '').toLowerCase().includes(q) ||
            lotinga(auto.currentDriver || '')
              .toLowerCase()
              .includes(qLat);
          if (carMatch) return true;
          const mName = (m.name || '').toLowerCase();
          return mName.includes(q) || lotinga(mName).toLowerCase().includes(qLat) || kirillga(mName).toLowerCase().includes(qKir);
        });
        return { ...auto, mahallalar: filteredMahallas };
      });
  }, [automobiles, filterValue, statusFilter, dayFilter]);

  const handleOpenCellPopover = (
    e: React.MouseEvent<HTMLElement>,
    auto: AutoMobile,
    mahalla: BiriktirilganMahalla,
    day: number,
    slot?: ServiceSlot
  ) => {
    setCellPopover({ anchorEl: e.currentTarget, auto, mahalla, day, slot });
    setCustomVolume(slot?.volume !== undefined && slot.volume > 0 ? String(slot.volume) : '');
  };

  const applyCellChange = async (nextSlot: ServiceSlot | null) => {
    if (!cellPopover) return;
    const { auto, mahalla, day } = cellPopover;
    const otherDays = (mahalla.service || []).filter((s) => s.day !== day);
    const nextService = nextSlot ? [...otherDays, nextSlot].sort((a, b) => a.day - b.day) : otherDays;
    setCellPopover(null);
    await updateMahallaOfAuto(auto._id, mahalla.mahallaId, nextService);
  };

  const handleOpenAddMahalla = (auto: AutoMobile) => {
    setMahallaModal({
      mode: 'add',
      auto,
      mahallaId: '',
      mahallaName: '',
      service: []
    });
  };

  const handleOpenEditMahalla = (auto: AutoMobile, mahalla: BiriktirilganMahalla) => {
    setMahallaModal({
      mode: 'edit',
      auto,
      originalMahallaId: mahalla.mahallaId,
      mahallaId: mahalla.mahallaId,
      mahallaName: mahalla.name,
      service: mahalla.service ? [...mahalla.service] : []
    });
  };

  const handleSaveMahallaModal = async () => {
    if (!mahallaModal || !mahallaModal.mahallaId) return;
    setSavingModal(true);
    try {
      const selected = mahallaList.find((m) => Number(m.id) === Number(mahallaModal.mahallaId));
      const resolvedName = selected?.name || mahallaModal.mahallaName || String(mahallaModal.mahallaId);

      if (mahallaModal.mode === 'add') {
        await addMahallaToAuto(mahallaModal.auto._id, Number(mahallaModal.mahallaId), resolvedName, mahallaModal.service);
      } else {
        await updateMahallaOfAuto(
          mahallaModal.auto._id,
          mahallaModal.originalMahallaId!,
          mahallaModal.service,
          Number(mahallaModal.mahallaId),
          resolvedName
        );
      }
      setMahallaModal(null);
    } finally {
      setSavingModal(false);
    }
  };

  const toggleModalDay = (day: number, cap: number) => {
    if (!mahallaModal) return;
    const existing = mahallaModal.service.find((s) => s.day === day);
    let nextService: ServiceSlot[];
    if (!existing) {
      nextService = [...mahallaModal.service, { day, time: 1, volume: cap, isDuty: false }];
    } else if (!existing.isDuty && existing.time >= 1) {
      nextService = mahallaModal.service.map((s) =>
        s.day === day ? { day, time: 0.5, volume: Math.round(cap / 2), isDuty: false } : s
      );
    } else if (!existing.isDuty && existing.time < 1 && day === 7) {
      nextService = mahallaModal.service.map((s) => (s.day === day ? { day, time: 1, volume: 0, isDuty: true } : s));
    } else {
      nextService = mahallaModal.service.filter((s) => s.day !== day);
    }
    setMahallaModal({ ...mahallaModal, service: nextService.sort((a, b) => a.day - b.day) });
  };

  const handleOpenCarEdit = (auto: AutoMobile) => {
    setCarEdit({
      auto,
      name: auto.name,
      model: auto.model || '',
      capacityMkub: String(auto.capacityMkub || 14),
      currentDriver: auto.currentDriver || '',
      phone: auto.phone || '',
      status: auto.status || 'soz',
      wialonId: auto.wialonId ?? null
    });
  };

  const handleSaveCarEdit = async () => {
    if (!carEdit || !carEdit.name.trim()) return;
    setSavingModal(true);
    try {
      await updateAutoMobile(carEdit.auto._id, {
        name: carEdit.name.trim().toUpperCase(),
        model: carEdit.model.trim() || 'Maxsus texnika',
        capacityMkub: Number(carEdit.capacityMkub) || 14,
        currentDriver: carEdit.currentDriver.trim(),
        phone: carEdit.phone.trim(),
        status: carEdit.status,
        wialonId: carEdit.wialonId
      });
      setCarEdit(null);
    } finally {
      setSavingModal(false);
    }
  };

  const getSlotStyle = (slot: ServiceSlot | undefined, cap: number) => {
    if (!slot) {
      return {
        label: '—',
        bgcolor: 'transparent',
        color: theme.palette.text.disabled,
        fontWeight: 400
      };
    }

    if (slot.isDuty) {
      return {
        label: 'Д',
        bgcolor: alpha(theme.palette.secondary.main, 0.18),
        color: theme.palette.mode === 'dark' ? theme.palette.secondary.light : theme.palette.secondary.dark,
        fontWeight: 800
      };
    }

    const vol = slot.volume ?? Math.round(slot.time * cap);
    const isFull = slot.time >= 1 || vol >= cap;
    const paletteColor = isFull ? theme.palette.success : theme.palette.info;

    return {
      label: `${vol} m³`,
      bgcolor: alpha(paletteColor.main, 0.16),
      color: theme.palette.mode === 'dark' ? paletteColor.light : paletteColor.dark,
      fontWeight: 700
    };
  };

  const colBorder = `1px solid ${theme.palette.divider}`;

  return (
    <Box>
      {loading && <LinearProgress sx={{ mb: 1, borderRadius: 1 }} />}

      <TableContainer
        component={Paper}
        variant="outlined"
        sx={{
          maxHeight: '72vh',
          borderRadius: 2,
          borderColor: 'divider',
          overflow: 'auto'
        }}
      >
        <Table stickyHeader size="small" sx={{ minWidth: 1000, borderCollapse: 'separate' }}>
          <TableHead>
            <TableRow>
              <TableCell sx={{ width: 46, fontWeight: 700, textAlign: 'center', bgcolor: 'background.paper', borderRight: colBorder }}>
                №
              </TableCell>
              <TableCell sx={{ minWidth: 210, fontWeight: 700, bgcolor: 'background.paper', borderRight: colBorder }}>
                Avtomobil
              </TableCell>
              <TableCell sx={{ minWidth: 190, fontWeight: 700, bgcolor: 'background.paper', borderRight: colBorder }}>
                Biriktirilgan mahalla
              </TableCell>
              {WEEKDAYS.map((w) => {
                const isToday = w.day === todayDay;
                const isColHovered = hoveredDay === w.day;
                return (
                  <TableCell
                    key={w.day}
                    align="center"
                    sx={{
                      minWidth: 82,
                      fontWeight: 700,
                      borderRight: colBorder,
                      bgcolor: isColHovered
                        ? alpha(theme.palette.primary.main, 0.14)
                        : isToday
                          ? alpha(theme.palette.success.main, 0.12)
                          : 'background.paper',
                      color: isToday ? 'success.main' : 'text.primary',
                      borderBottom: isToday ? `2px solid ${theme.palette.success.main}` : undefined,
                      transition: 'background-color 0.12s'
                    }}
                  >
                    {w.full}
                  </TableCell>
                );
              })}
              <TableCell align="center" sx={{ width: 96, fontWeight: 700, bgcolor: 'background.paper' }}>
                Amallar
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {filteredAutomobiles.length === 0 ? (
              <TableRow>
                <TableCell colSpan={11} align="center" sx={{ py: 6 }}>
                  <Typography color="text.secondary">Mos keluvchi avtomobil yoki mahalla topilmadi</Typography>
                </TableCell>
              </TableRow>
            ) : (
              filteredAutomobiles.map((auto, autoIndex) => {
                const cap = auto.capacityMkub || 14;
                const mahallas = auto.mahallalar || [];
                const totalRowsForCar = Math.max(mahallas.length, 1) + 1; // +1 for daily load summary row
                const groupBg = autoIndex % 2 === 1 ? alpha(theme.palette.action.hover, 0.035) : 'transparent';

                // Compute daily totals for this car
                const dailyTotals = WEEKDAYS.map((w) => {
                  let sumVol = 0;
                  let hasDuty = false;
                  mahallas.forEach((m) => {
                    const slot = m.service?.find((s) => s.day === w.day);
                    if (slot) {
                      if (slot.isDuty) hasDuty = true;
                      else sumVol += slot.volume ?? Math.round(slot.time * cap);
                    }
                  });
                  return { day: w.day, sumVol, hasDuty };
                });

                return (
                  <React.Fragment key={auto._id}>
                    {mahallas.length === 0 ? (
                      <TableRow sx={{ bgcolor: groupBg }}>
                        <TableCell rowSpan={2} align="center" sx={{ verticalAlign: 'top', pt: 2, fontWeight: 600, borderRight: colBorder }}>
                          {autoIndex + 1}
                        </TableCell>
                        <TableCell rowSpan={2} sx={{ verticalAlign: 'top', pt: 1.5, borderRight: colBorder }}>
                          <CarInfoCard
                            auto={auto}
                            cap={cap}
                            onEdit={() => handleOpenCarEdit(auto)}
                            onAddMahalla={() => handleOpenAddMahalla(auto)}
                            onDelete={() => deleteAutoMobile(auto._id)}
                          />
                        </TableCell>
                        <TableCell colSpan={8} align="center" sx={{ py: 2, borderRight: colBorder }}>
                          <Typography variant="body2" color="text.secondary">
                            Mahalla biriktirilmagan
                          </Typography>
                        </TableCell>
                        <TableCell align="center">
                          <Tooltip title="Mahalla biriktirish">
                            <IconButton size="small" color="success" onClick={() => handleOpenAddMahalla(auto)}>
                              <Add fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    ) : (
                      mahallas.map((mahalla, mIdx) => {
                        const rowKey = `${auto._id}-${mahalla.mahallaId}`;
                        const isRowHovered = hoveredRowKey === rowKey;
                        return (
                          <TableRow
                            key={rowKey}
                            onMouseLeave={() => {
                              setHoveredRowKey(null);
                              setHoveredDay(null);
                            }}
                            sx={{
                              bgcolor: isRowHovered ? alpha(theme.palette.primary.main, 0.08) : groupBg,
                              transition: 'background-color 0.12s',
                              '& td': { borderBottomColor: alpha(theme.palette.divider, 0.6) }
                            }}
                          >
                            {mIdx === 0 && (
                              <>
                                <TableCell
                                  rowSpan={totalRowsForCar}
                                  align="center"
                                  sx={{
                                    verticalAlign: 'top',
                                    pt: 2,
                                    fontWeight: 700,
                                    borderRight: colBorder,
                                    borderBottom: `2px solid ${theme.palette.divider}`
                                  }}
                                >
                                  {autoIndex + 1}
                                </TableCell>
                                <TableCell
                                  rowSpan={totalRowsForCar}
                                  sx={{
                                    verticalAlign: 'top',
                                    pt: 1.5,
                                    borderRight: colBorder,
                                    borderBottom: `2px solid ${theme.palette.divider}`
                                  }}
                                >
                                  <CarInfoCard
                                    auto={auto}
                                    cap={cap}
                                    onEdit={() => handleOpenCarEdit(auto)}
                                    onAddMahalla={() => handleOpenAddMahalla(auto)}
                                    onDelete={() => deleteAutoMobile(auto._id)}
                                  />
                                </TableCell>
                              </>
                            )}

                            <TableCell
                              onMouseEnter={() => {
                                setHoveredRowKey(rowKey);
                                setHoveredDay(null);
                              }}
                              sx={{
                                fontWeight: 500,
                                borderRight: colBorder,
                                bgcolor: isRowHovered ? alpha(theme.palette.primary.main, 0.1) : undefined
                              }}
                            >
                              <Typography variant="body2" fontWeight={600}>
                                {formatMahallaName(mahalla.name)}
                              </Typography>
                            </TableCell>

                            {WEEKDAYS.map((w) => {
                              const slot = mahalla.service?.find((s) => s.day === w.day);
                              const isToday = w.day === todayDay;
                              const isColHovered = hoveredDay === w.day;
                              const slotStyle = getSlotStyle(slot, cap);
                              const cellBg =
                                isRowHovered && isColHovered
                                  ? alpha(theme.palette.primary.main, 0.24)
                                  : isRowHovered || isColHovered
                                    ? alpha(theme.palette.primary.main, 0.1)
                                    : slot
                                      ? slotStyle.bgcolor
                                      : isToday
                                        ? alpha(theme.palette.success.main, 0.05)
                                        : 'transparent';

                              return (
                                <TableCell
                                  key={w.day}
                                  align="center"
                                  onMouseEnter={() => {
                                    setHoveredRowKey(rowKey);
                                    setHoveredDay(w.day);
                                  }}
                                  onClick={(e) => handleOpenCellPopover(e, auto, mahalla, w.day, slot)}
                                  sx={{
                                    cursor: 'pointer',
                                    borderRight: colBorder,
                                    bgcolor: cellBg,
                                    color: slotStyle.color,
                                    fontWeight: slotStyle.fontWeight,
                                    fontSize: '0.8rem',
                                    py: 1,
                                    px: 0.75,
                                    userSelect: 'none',
                                    transition: 'background-color 0.12s'
                                  }}
                                >
                                  {slotStyle.label}
                                </TableCell>
                              );
                            })}

                            <TableCell
                              align="center"
                              onMouseEnter={() => {
                                setHoveredRowKey(rowKey);
                                setHoveredDay(null);
                              }}
                            >
                              <Stack direction="row" spacing={0.25} justifyContent="center">
                                <Tooltip title="Mahalla va kunlarni tahrirlash">
                                  <IconButton size="small" color="primary" onClick={() => handleOpenEditMahalla(auto, mahalla)}>
                                    <EditOutlined fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                                <Tooltip title="Mahallani olib tashlash">
                                  <IconButton size="small" color="error" onClick={() => deleteMahallaOfAuto(auto._id, mahalla.mahallaId)}>
                                    <DeleteOutlined fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              </Stack>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}

                    {/* Daily load summary row for this car */}
                    <TableRow
                      sx={{
                        bgcolor: alpha(theme.palette.background.default, 0.45),
                        '& td': { borderBottom: `2px solid ${theme.palette.divider}`, py: 0.6 }
                      }}
                    >
                      <TableCell sx={{ borderRight: colBorder }}>
                        <Typography variant="caption" color="text.secondary" fontWeight={600}>
                          Kunlik yuklama (sig‘im: {cap} m³)
                        </Typography>
                      </TableCell>
                      {dailyTotals.map((dt) => {
                        const over = dt.sumVol > cap;
                        const exact = dt.sumVol === cap;
                        const isColHovered = hoveredDay === dt.day;
                        return (
                          <TableCell
                            key={dt.day}
                            align="center"
                            sx={{
                              borderRight: colBorder,
                              bgcolor: isColHovered ? alpha(theme.palette.primary.main, 0.08) : undefined
                            }}
                          >
                            {dt.sumVol > 0 ? (
                              <Typography
                                variant="caption"
                                fontWeight={700}
                                color={over ? 'error.main' : exact ? 'success.main' : 'warning.main'}
                              >
                                {dt.sumVol}/{cap}
                              </Typography>
                            ) : dt.hasDuty ? (
                              <Typography variant="caption" fontWeight={700} color="secondary.light">
                                Д
                              </Typography>
                            ) : (
                              <Typography variant="caption" color="text.disabled">
                                —
                              </Typography>
                            )}
                          </TableCell>
                        );
                      })}
                      <TableCell align="center">
                        <Tooltip title="Ushbu avtomobilga mahalla qo‘shish">
                          <Button
                            size="small"
                            variant="text"
                            color="success"
                            startIcon={<Add fontSize="small" />}
                            onClick={() => handleOpenAddMahalla(auto)}
                            sx={{ fontSize: '0.72rem', py: 0.25, minWidth: 0 }}
                          >
                            Qo‘shish
                          </Button>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  </React.Fragment>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* 1-Click Quick-Edit Cell Popover */}
      <Popover
        open={Boolean(cellPopover)}
        anchorEl={cellPopover?.anchorEl}
        onClose={() => setCellPopover(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        transformOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        {cellPopover && (
          <Box sx={{ p: 2, width: 250 }}>
            <Typography variant="subtitle2" fontWeight={700} gutterBottom>
              {formatMahallaName(cellPopover.mahalla.name)} — {WEEKDAYS.find((w) => w.day === cellPopover.day)?.full}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1.5 }}>
              {cellPopover.auto.name} (sig‘im: {cellPopover.auto.capacityMkub || 14} m³)
            </Typography>

            <Stack spacing={1}>
              <Button
                size="small"
                variant={!cellPopover.slot ? 'contained' : 'outlined'}
                color="inherit"
                onClick={() => applyCellChange(null)}
                fullWidth
              >
                Bo‘sh (—)
              </Button>
              <Button
                size="small"
                variant={cellPopover.slot && !cellPopover.slot.isDuty && cellPopover.slot.time >= 1 ? 'contained' : 'outlined'}
                color="success"
                onClick={() => {
                  const cap = cellPopover.auto.capacityMkub || 14;
                  applyCellChange({ day: cellPopover.day, time: 1, volume: cap, isDuty: false });
                }}
                fullWidth
              >
                To‘liq ({cellPopover.auto.capacityMkub || 14} m³)
              </Button>
              <Button
                size="small"
                variant={cellPopover.slot && !cellPopover.slot.isDuty && cellPopover.slot.time === 0.5 ? 'contained' : 'outlined'}
                color="info"
                onClick={() => {
                  const cap = cellPopover.auto.capacityMkub || 14;
                  applyCellChange({ day: cellPopover.day, time: 0.5, volume: Math.round(cap / 2), isDuty: false });
                }}
                fullWidth
              >
                Yarim ({Math.round((cellPopover.auto.capacityMkub || 14) / 2)} m³)
              </Button>
              <Button
                size="small"
                variant={cellPopover.slot?.isDuty ? 'contained' : 'outlined'}
                color="secondary"
                onClick={() => applyCellChange({ day: cellPopover.day, time: 1, volume: 0, isDuty: true })}
                fullWidth
              >
                Navbatchi (Д)
              </Button>

              <Stack direction="row" spacing={1} sx={{ pt: 0.5 }}>
                <TextField
                  size="small"
                  type="number"
                  placeholder="Boshqa m³"
                  value={customVolume}
                  onChange={(e) => setCustomVolume(e.target.value)}
                  slotProps={{ htmlInput: { min: 1, max: 50 } }}
                />
                <Button
                  size="small"
                  variant="contained"
                  disabled={!customVolume || Number(customVolume) <= 0}
                  onClick={() => {
                    const cap = cellPopover.auto.capacityMkub || 14;
                    const vol = Number(customVolume);
                    const time = Math.min(1, Number((vol / cap).toFixed(2)));
                    applyCellChange({ day: cellPopover.day, time, volume: vol, isDuty: false });
                  }}
                >
                  <Check fontSize="small" />
                </Button>
              </Stack>
            </Stack>
          </Box>
        )}
      </Popover>

      {/* Add / Edit Mahalla Modal */}
      <DraggableDialog
        open={Boolean(mahallaModal)}
        title={mahallaModal?.mode === 'add' ? `${mahallaModal.auto.name} — mahalla biriktirish` : 'Mahalla grafigini tahrirlash'}
        onClose={() => setMahallaModal(null)}
      >
        {mahallaModal && (
          <Box sx={{ pt: 1, minWidth: { xs: 280, sm: 440 } }}>
            <Stack spacing={2.5}>
              <MahallaSelection
                label="Mahalla"
                selectedMahallaId={mahallaModal.mahallaId}
                setSelectedMahallaId={(id) => setMahallaModal({ ...mahallaModal, mahallaId: id })}
                setMahallalar={setMahallaList}
              />

              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  Xizmat ko‘rsatish kunlari (bosib tanlang: To‘liq → Yarim → Navbatchi → O‘chirish)
                </Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 1 }}>
                  {WEEKDAYS.map((w) => {
                    const cap = mahallaModal.auto.capacityMkub || 14;
                    const slot = mahallaModal.service.find((s) => s.day === w.day);
                    let label = w.short;
                    let color: 'default' | 'success' | 'info' | 'secondary' = 'default';
                    if (slot) {
                      if (slot.isDuty) {
                        label = `${w.short}: Д`;
                        color = 'secondary';
                      } else {
                        const vol = slot.volume ?? Math.round(slot.time * cap);
                        label = `${w.short}: ${vol}m³`;
                        color = slot.time >= 1 ? 'success' : 'info';
                      }
                    }
                    return (
                      <Chip
                        key={w.day}
                        label={label}
                        color={color}
                        variant={slot ? 'filled' : 'outlined'}
                        onClick={() => toggleModalDay(w.day, cap)}
                        sx={{ fontWeight: 600 }}
                      />
                    );
                  })}
                </Stack>
              </Box>
            </Stack>
          </Box>
        )}
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setMahallaModal(null)} color="inherit">
            Bekor qilish
          </Button>
          <Button
            variant="contained"
            disabled={!mahallaModal?.mahallaId || savingModal}
            onClick={handleSaveMahallaModal}
            startIcon={<Save />}
          >
            {savingModal ? 'Saqlanmoqda...' : 'Saqlash'}
          </Button>
        </DialogActions>
      </DraggableDialog>

      {/* Edit Automobile Modal */}
      <DraggableDialog
        open={Boolean(carEdit)}
        title={carEdit ? `${carEdit.auto.name} — avtomobil ma'lumotlari` : ''}
        onClose={() => setCarEdit(null)}
      >
        {carEdit && (
          <Box sx={{ pt: 1 }}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Davlat raqami" value={carEdit.name} onChange={(e) => setCarEdit({ ...carEdit, name: e.target.value })} fullWidth />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Sig‘imi (m³)"
                  type="number"
                  value={carEdit.capacityMkub}
                  onChange={(e) => setCarEdit({ ...carEdit, capacityMkub: e.target.value })}
                  fullWidth
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Model" value={carEdit.model} onChange={(e) => setCarEdit({ ...carEdit, model: e.target.value })} fullWidth />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Holati"
                  select
                  value={carEdit.status}
                  onChange={(e) => setCarEdit({ ...carEdit, status: e.target.value as 'soz' | 'nosoz' })}
                  fullWidth
                >
                  <MenuItem value="soz">Soz</MenuItem>
                  <MenuItem value="nosoz">Nosoz</MenuItem>
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Haydovchi"
                  value={carEdit.currentDriver}
                  onChange={(e) => setCarEdit({ ...carEdit, currentDriver: e.target.value })}
                  fullWidth
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Telefon" value={carEdit.phone} onChange={(e) => setCarEdit({ ...carEdit, phone: e.target.value })} fullWidth />
              </Grid>
              <Grid size={12}>
                <Autocomplete
                  options={smartGpsCars}
                  value={smartGpsCars.find((c) => c.id === carEdit.wialonId) || null}
                  onChange={(_, v) => setCarEdit({ ...carEdit, wialonId: v ? v.id : null })}
                  getOptionLabel={(o) => `${o.name} (ID: ${o.id})`}
                  isOptionEqualToValue={(a, b) => a.id === b.id}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="SmartGPS treker (avtomatik GPS xulosa uchun)"
                      placeholder="Treker raqamini tanlang (bo'sh qolsa davlat raqami bo'yicha topiladi)"
                    />
                  )}
                />
              </Grid>
            </Grid>
          </Box>
        )}
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setCarEdit(null)} color="inherit">
            Bekor qilish
          </Button>
          <Button variant="contained" disabled={savingModal} onClick={handleSaveCarEdit} startIcon={<Save />}>
            Saqlash
          </Button>
        </DialogActions>
      </DraggableDialog>
    </Box>
  );
}

interface CarInfoCardProps {
  auto: AutoMobile;
  cap: number;
  onEdit: () => void;
  onAddMahalla: () => void;
  onDelete: () => void;
}

function CarInfoCard({ auto, cap, onEdit, onAddMahalla, onDelete }: CarInfoCardProps) {
  const theme = useTheme();
  const isSoz = auto.status === 'soz';

  return (
    <Stack spacing={0.75}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={0.5}>
        <Stack direction="row" alignItems="center" spacing={0.75}>
          <DirectionsCarOutlined fontSize="small" color={isSoz ? 'primary' : 'error'} />
          <Typography
            variant="subtitle2"
            fontWeight={800}
            sx={{
              letterSpacing: 0.4,
              px: 1,
              py: 0.25,
              borderRadius: 1,
              bgcolor: alpha(theme.palette.primary.main, 0.1),
              border: `1px solid ${alpha(theme.palette.primary.main, 0.3)}`
            }}
          >
            {auto.name}
          </Typography>
        </Stack>
        <Stack direction="row" spacing={0.25}>
          <Tooltip title="Avtomobilni tahrirlash">
            <IconButton size="small" onClick={onEdit}>
              <EditOutlined sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Mahalla qo‘shish">
            <IconButton size="small" color="success" onClick={onAddMahalla}>
              <Add sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Avtomobilni o‘chirish">
            <IconButton size="small" color="error" onClick={onDelete}>
              <DeleteOutlined sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>

      <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
        <Chip
          label={isSoz ? 'Soz' : 'Nosoz'}
          size="small"
          color={isSoz ? 'success' : 'error'}
          variant="outlined"
          sx={{ height: 20, fontSize: '0.68rem', fontWeight: 700 }}
        />
        <Chip
          label={`${cap} m³`}
          size="small"
          variant="outlined"
          sx={{ height: 20, fontSize: '0.68rem', fontWeight: 600 }}
        />
        {auto.wialonId && (
          <Chip
            label="GPS"
            size="small"
            color="info"
            variant="outlined"
            sx={{ height: 20, fontSize: '0.65rem', fontWeight: 700 }}
          />
        )}
        <Typography variant="caption" color="text.secondary">
          {auto.mahallalar?.length || 0} mahalla
        </Typography>
      </Stack>

      {auto.currentDriver && (
        <Stack direction="row" alignItems="center" spacing={0.5}>
          <PersonOutlined sx={{ fontSize: 14, color: 'text.secondary' }} />
          <Typography variant="caption" color="text.secondary" noWrap>
            {auto.currentDriver}
          </Typography>
        </Stack>
      )}

      {auto.phone && (
        <Stack direction="row" alignItems="center" spacing={0.5}>
          <PhoneOutlined sx={{ fontSize: 14, color: 'text.secondary' }} />
          <Typography variant="caption" color="text.secondary">
            {auto.phone}
          </Typography>
        </Stack>
      )}
    </Stack>
  );
}

export default VisitGrafik;
