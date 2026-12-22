import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  CircularProgress,
  Collapse,
  Divider,
  FormControl,
  InputLabel,
  ListItemText,
  MenuItem,
  OutlinedInput,
  Paper,
  Select,
  SelectChangeEvent,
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
import {
  AccessTimeOutlined,
  DownloadOutlined,
  ExpandLessOutlined,
  ExpandMoreOutlined,
  PrintOutlined,
  RefreshOutlined,
  SettingsOutlined
} from '@mui/icons-material';
import { useReactToPrint } from 'react-to-print';
import { toast } from 'react-toastify';
import api from 'utils/api';

interface SmartGpsReportTemplateInfo {
  resourceId: number;
  resourceName: string;
  templateId: number;
  name: string;
  objectType: string;
  templateRole?: 'MIKO_DAILY' | 'MICO_POLIGON' | 'OTHER';
  isTargetMikoMico: boolean;
}

interface SmartGpsUnitGroupInfo {
  id: number;
  name: string;
  unitIds: number[];
}

interface SmartGpsDailyReportMeta {
  templates: SmartGpsReportTemplateInfo[];
  matchedTemplates: SmartGpsReportTemplateInfo[];
  groups: SmartGpsUnitGroupInfo[];
  defaults?: {
    mikoObjectId?: number;
    mikoObjectName?: string;
    poligonObjectId?: number;
    poligonObjectName?: string;
  };
  company: {
    name: string;
    locationName: string;
    managerName: string;
    gpsOperatorName: string;
  };
}

interface SmartGpsDailyReportRow {
  index: number;
  vehicleName: string;
  servicedMfy: string;
  wasteAmount: number;
  totalKm: number;
  maxSpeed: number;
  driverName: string;
  sourceTemplate: string;
  matchedAutoName?: string;
}

interface SmartGpsDailyReportResult {
  date: string;
  timeFrom: string;
  timeTo: string;
  title: string;
  companyName: string;
  locationName: string;
  managerLabel: string;
  managerName: string;
  gpsOperatorLabel: string;
  gpsOperatorName: string;
  usedTemplates: string[];
  usedMikoObjectName?: string;
  usedPoligonObjectName?: string;
  rows: SmartGpsDailyReportRow[];
  totals: {
    vehicleCount: number;
    totalKm: number;
    maxSpeed: number;
    totalTrips?: number;
    matchedDriversCount: number;
  };
  warnings: string[];
}

function getTodayTashkentDate(): string {
  const nowMs = Date.now() + 5 * 60 * 60 * 1000;
  const d = new Date(nowMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function templateKey(t: SmartGpsReportTemplateInfo): string {
  return `${t.resourceId}:${t.templateId}`;
}

const SmartGpsDailyReportPage: React.FC = () => {
  const theme = useTheme();
  const printRef = useRef<HTMLDivElement>(null);

  const [date, setDate] = useState<string>(getTodayTashkentDate());
  const [meta, setMeta] = useState<SmartGpsDailyReportMeta | null>(null);
  const [metaLoading, setMetaLoading] = useState(false);
  const [metaError, setMetaError] = useState<string | null>(null);

  const [selectedMikoObjectId, setSelectedMikoObjectId] = useState<string>('');
  const [selectedPoligonObjectId, setSelectedPoligonObjectId] = useState<string>('');
  const [selectedTemplateKeys, setSelectedTemplateKeys] = useState<string[]>([]);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [report, setReport] = useState<SmartGpsDailyReportResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMeta = useCallback(async () => {
    setMetaLoading(true);
    setMetaError(null);
    try {
      const res = await api.get<{ ok: boolean; data: SmartGpsDailyReportMeta }>('/gps/smartgps-daily-report/meta');
      const data = res.data?.data;
      setMeta(data);
      if (data?.matchedTemplates?.length) {
        setSelectedTemplateKeys(data.matchedTemplates.map(templateKey));
      } else {
        setSelectedTemplateKeys([]);
      }
      if (data?.defaults?.mikoObjectId) {
        setSelectedMikoObjectId(String(data.defaults.mikoObjectId));
      } else if (data?.groups?.length === 1) {
        setSelectedMikoObjectId(String(data.groups[0].id));
      }
      if (data?.defaults?.poligonObjectId) {
        setSelectedPoligonObjectId(String(data.defaults.poligonObjectId));
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "SmartGPS ma'lumotlarini yuklab bo'lmadi";
      setMetaError(msg);
    } finally {
      setMetaLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMeta();
  }, [fetchMeta]);

  const buildQueryParams = useCallback(() => {
    const params: Record<string, string> = { date };
    if (selectedMikoObjectId) params.mikoObjectId = selectedMikoObjectId;
    if (selectedPoligonObjectId) params.poligonObjectId = selectedPoligonObjectId;
    if (selectedTemplateKeys.length > 0) params.templateKeys = selectedTemplateKeys.join(',');
    return params;
  }, [date, selectedMikoObjectId, selectedPoligonObjectId, selectedTemplateKeys]);

  const handleGenerateReport = useCallback(async () => {
    if (!date) {
      toast.warning('Iltimos, sanani tanlang');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{ ok: boolean; data: SmartGpsDailyReportResult }>('/gps/smartgps-daily-report', {
        params: buildQueryParams()
      });
      setReport(res.data.data);
      if (res.data.data.warnings?.length) {
        setShowAdvanced(true);
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Hisobotni shakllantirishda xato yuz berdi';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [date, buildQueryParams]);

  const handleDownloadExcel = useCallback(async () => {
    if (!date) return;
    setExporting(true);
    try {
      const res = await api.get('/gps/smartgps-daily-report/excel', {
        params: buildQueryParams(),
        responseType: 'blob'
      });
      const blob = new Blob([res.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `GPS_hisobot_${date}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Excel fayl yuklab olindi');
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Excel faylini yuklab bo'lmadi";
      toast.error(msg);
    } finally {
      setExporting(false);
    }
  }, [date, buildQueryParams]);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `GPS_hisobot_${date}`,
    pageStyle: `
      @page { size: A4 landscape; margin: 8mm; }
      @media print {
        body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .gps-report-paper { box-shadow: none !important; border: none !important; padding: 0 !important; }
      }
    `
  });

  const handleTemplatesChange = (event: SelectChangeEvent<string[]>) => {
    const val = event.target.value;
    setSelectedTemplateKeys(typeof val === 'string' ? val.split(',') : val);
  };

  const templateLabelByKey = useMemo(() => {
    const map = new Map<string, string>();
    meta?.templates.forEach((t) => map.set(templateKey(t), t.name));
    return map;
  }, [meta]);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {/* Boshqaruv paneli */}
      <Card elevation={0} sx={{ border: `1px solid ${theme.palette.divider}`, borderRadius: 2 }}>
        <CardContent sx={{ pb: '16px !important' }}>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={2}
            alignItems={{ xs: 'stretch', md: 'center' }}
            justifyContent="space-between"
          >
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ xs: 'stretch', sm: 'center' }} flexWrap="wrap">
              <TextField
                label="Sana"
                type="date"
                size="small"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
                sx={{ minWidth: 170 }}
              />

              <Tooltip title="Vaqt oralig'i o'zgarmas: tanlangan kunning 00:00 dan 23:59 gacha (Toshkent vaqti)">
                <Chip
                  icon={<AccessTimeOutlined fontSize="small" />}
                  label="00:00 – 23:59"
                  variant="outlined"
                  color="primary"
                  sx={{ fontWeight: 600, height: 40, borderRadius: 1.5 }}
                />
              </Tooltip>

              <Button
                variant="contained"
                onClick={handleGenerateReport}
                disabled={loading || !date}
                startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <RefreshOutlined />}
                sx={{ height: 40, whiteSpace: 'nowrap' }}
              >
                {loading ? 'Yuklanmoqda...' : 'Hisobotni olish'}
              </Button>

              <Button
                variant="text"
                size="small"
                color="inherit"
                startIcon={<SettingsOutlined fontSize="small" />}
                endIcon={showAdvanced ? <ExpandLessOutlined /> : <ExpandMoreOutlined />}
                onClick={() => setShowAdvanced((v) => !v)}
                sx={{ height: 40, color: 'text.secondary', whiteSpace: 'nowrap' }}
              >
                Shablon va guruh
              </Button>
            </Stack>

            <Stack direction="row" spacing={1} justifyContent={{ xs: 'flex-start', md: 'flex-end' }}>
              <Button
                variant="outlined"
                color="success"
                onClick={handleDownloadExcel}
                disabled={exporting || !report || report.rows.length === 0}
                startIcon={exporting ? <CircularProgress size={16} color="inherit" /> : <DownloadOutlined />}
                sx={{ height: 40, whiteSpace: 'nowrap' }}
              >
                Excel yuklab olish
              </Button>
              <Button
                variant="outlined"
                onClick={() => handlePrint()}
                disabled={!report || report.rows.length === 0}
                startIcon={<PrintOutlined />}
                sx={{ height: 40, whiteSpace: 'nowrap' }}
              >
                Chop etish
              </Button>
            </Stack>
          </Stack>

          <Collapse in={showAdvanced}>
            <Divider sx={{ my: 2 }} />
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ xs: 'stretch', md: 'center' }}>
              <FormControl size="small" sx={{ minWidth: 280, flex: 1 }}>
                <InputLabel id="smartgps-templates-label">SmartGPS hisobot shablonlari (Miko / Mico kunlik)</InputLabel>
                <Select
                  labelId="smartgps-templates-label"
                  multiple
                  value={selectedTemplateKeys}
                  onChange={handleTemplatesChange}
                  input={<OutlinedInput label="SmartGPS hisobot shablonlari (Miko / Mico kunlik)" />}
                  renderValue={(selected) =>
                    selected.length === 0
                      ? 'Avtomatik (Miko / Mico kunlik)'
                      : selected.map((k) => templateLabelByKey.get(k) || k).join(', ')
                  }
                  disabled={metaLoading}
                >
                  {(meta?.templates || []).map((t) => {
                    const key = templateKey(t);
                    return (
                      <MenuItem key={key} value={key}>
                        <Checkbox checked={selectedTemplateKeys.includes(key)} size="small" />
                        <ListItemText
                          primary={
                            <Stack direction="row" spacing={1} alignItems="center">
                              <span>{t.name}</span>
                              {t.isTargetMikoMico && <Chip label="Miko/Mico" size="small" color="primary" variant="outlined" />}
                            </Stack>
                          }
                          secondary={`${t.resourceName} · ${t.objectType}`}
                        />
                      </MenuItem>
                    );
                  })}
                </Select>
              </FormControl>

              <FormControl size="small" sx={{ minWidth: 220 }}>
                <InputLabel id="smartgps-miko-object-label">Мико кунлик obyekti</InputLabel>
                <Select
                  labelId="smartgps-miko-object-label"
                  value={selectedMikoObjectId}
                  onChange={(e) => setSelectedMikoObjectId(e.target.value)}
                  label="Мико кунлик obyekti"
                  disabled={metaLoading}
                >
                  <MenuItem value="">
                    <em>{meta?.defaults?.mikoObjectName ? `Avtomatik (${meta.defaults.mikoObjectName})` : 'Avtomatik'}</em>
                  </MenuItem>
                  {(meta?.groups || []).map((g) => (
                    <MenuItem key={g.id} value={String(g.id)}>
                      {g.name} ({g.unitIds.length} ta)
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl size="small" sx={{ minWidth: 220 }}>
                <InputLabel id="smartgps-poligon-object-label">Полигон obyekti</InputLabel>
                <Select
                  labelId="smartgps-poligon-object-label"
                  value={selectedPoligonObjectId}
                  onChange={(e) => setSelectedPoligonObjectId(e.target.value)}
                  label="Полигон obyekti"
                  disabled={metaLoading}
                >
                  <MenuItem value="">
                    <em>
                      {meta?.defaults?.poligonObjectName ? `Avtomatik (${meta.defaults.poligonObjectName})` : 'Avtomatik (PALIGON 1-2)'}
                    </em>
                  </MenuItem>
                  {(meta?.groups || []).map((g) => (
                    <MenuItem key={g.id} value={String(g.id)}>
                      {g.name} ({g.unitIds.length} ta)
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <Button variant="outlined" size="small" onClick={fetchMeta} disabled={metaLoading} sx={{ height: 40, whiteSpace: 'nowrap' }}>
                {metaLoading ? 'Yangilanmoqda...' : "Ro'yxatni yangilash"}
              </Button>
            </Stack>
          </Collapse>

          {metaError && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              {metaError}
            </Alert>
          )}

          {error && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {error}
            </Alert>
          )}

          {report?.warnings?.map((w, idx) => (
            <Alert key={idx} severity="warning" sx={{ mt: 1.5 }}>
              {w}
            </Alert>
          ))}
        </CardContent>
      </Card>

      {/* Qisqa ko'rsatkichlar qatori (chop etilmaydi) */}
      {report && (
        <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
          <Chip label={`Texnikalar: ${report.totals.vehicleCount} ta`} size="small" sx={{ fontWeight: 600 }} />
          <Chip
            label={`Jami masofa: ${report.totals.totalKm.toFixed(2)} km`}
            size="small"
            color="primary"
            variant="outlined"
            sx={{ fontWeight: 600 }}
          />
          <Chip
            label={`Eng yuqori tezlik: ${report.totals.maxSpeed} km/s`}
            size="small"
            color="info"
            variant="outlined"
            sx={{ fontWeight: 600 }}
          />
          <Chip
            label={`Jami reys: ${report.totals.totalTrips ?? 0}`}
            size="small"
            color="secondary"
            variant="outlined"
            sx={{ fontWeight: 600 }}
          />
          <Chip
            label={`Haydovchi topilgan: ${report.totals.matchedDriversCount} / ${report.totals.vehicleCount}`}
            size="small"
            color={
              report.totals.matchedDriversCount === report.totals.vehicleCount && report.totals.vehicleCount > 0 ? 'success' : 'default'
            }
            variant="outlined"
            sx={{ fontWeight: 600 }}
          />
          {report.usedMikoObjectName && (
            <Chip label={`Мико: ${report.usedMikoObjectName}`} size="small" variant="outlined" sx={{ color: 'text.secondary' }} />
          )}
          {report.usedPoligonObjectName && (
            <Chip label={`Полигон: ${report.usedPoligonObjectName}`} size="small" variant="outlined" sx={{ color: 'text.secondary' }} />
          )}
          {report.usedTemplates.length > 0 && (
            <Chip label={`Manba: ${report.usedTemplates.join(', ')}`} size="small" variant="outlined" sx={{ color: 'text.secondary' }} />
          )}
        </Stack>
      )}

      {/* Rasmiy hisobot varag'i (rasmdagi ko'rinishga to'liq mos) */}
      {report ? (
        <Paper
          ref={printRef}
          className="gps-report-paper"
          elevation={0}
          sx={{
            p: { xs: 1.5, md: 2.5 },
            backgroundColor: '#FFFFFF',
            color: '#000000',
            border: '1px solid #BDBDBD',
            borderRadius: 1,
            overflowX: 'auto'
          }}
        >
          <TableContainer sx={{ overflowX: 'auto' }}>
            <Table
              size="small"
              sx={{
                borderCollapse: 'collapse',
                minWidth: 820,
                '& th, & td': {
                  border: '1px solid #9E9E9E',
                  color: '#000000',
                  px: 0.85,
                  py: 0.42,
                  fontSize: '0.76rem',
                  lineHeight: 1.25
                }
              }}
            >
              <TableHead>
                <TableRow>
                  <TableCell
                    colSpan={7}
                    align="center"
                    sx={{
                      fontFamily: '"Times New Roman", Times, serif',
                      fontWeight: 700,
                      fontSize: '0.92rem !important',
                      py: '7px !important',
                      px: '12px !important',
                      backgroundColor: '#FFFFFF'
                    }}
                  >
                    {report.title}
                  </TableCell>
                </TableRow>
                <TableRow sx={{ backgroundColor: '#E7E6E6' }}>
                  <TableCell align="center" sx={{ fontWeight: 700, width: 32 }}>
                    #
                  </TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700, minWidth: 215 }}>
                    Guruhlash
                  </TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700, minWidth: 215 }}>
                    Xizmat kursatgan mfy
                  </TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700, width: 120 }}>
                    Jami olib chiqqan chiqindi reysi
                  </TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700, width: 88 }}>
                    Jami Km
                  </TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700, width: 92 }}>
                    Yuqori Tezligi Km/s
                  </TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700, minWidth: 185 }}>
                    Haydovchi
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {report.rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: '20px !important', color: '#616161 !important' }}>
                      Tanlangan sana ({report.date}) uchun SmartGPS dan ma&apos;lumot topilmadi.
                    </TableCell>
                  </TableRow>
                ) : (
                  report.rows.map((row, idx) => (
                    <TableRow
                      key={`${row.index}-${row.vehicleName}`}
                      sx={{
                        backgroundColor: idx % 2 === 1 ? '#F2F2F2' : '#FFFFFF'
                      }}
                    >
                      <TableCell align="center">{row.index}</TableCell>
                      <TableCell align="center">{row.vehicleName}</TableCell>
                      <TableCell align="left">{row.servicedMfy}</TableCell>
                      <TableCell align="center">{row.wasteAmount}</TableCell>
                      <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                        {row.totalKm.toFixed(2)} km
                      </TableCell>
                      <TableCell
                        align="right"
                        sx={{
                          fontVariantNumeric: 'tabular-nums',
                          whiteSpace: 'nowrap',
                          color: row.maxSpeed > 75 ? '#D32F2F !important' : '#000000'
                        }}
                      >
                        {row.maxSpeed} km/s
                      </TableCell>
                      <TableCell align="left">{row.driverName || '-----'}</TableCell>
                    </TableRow>
                  ))
                )}
                {report.rows.length > 0 && (
                  <TableRow sx={{ backgroundColor: '#E7E6E6' }}>
                    <TableCell colSpan={3} align="right" sx={{ fontWeight: 700 }}>
                      Jami:
                    </TableCell>
                    <TableCell align="center" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                      {report.totals.totalTrips ?? 0}
                    </TableCell>
                    <TableCell colSpan={3} />
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>

          {/* Imzo qatorlari */}
          <div
            style={{
              marginTop: 26,
              fontFamily: '"Times New Roman", Times, serif',
              color: '#000000',
              width: '100%',
              minWidth: 820
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                width: '100%',
                marginBottom: 16
              }}
            >
              <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#000000' }}>{report.managerLabel}</span>
              <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#000000' }}>{report.managerName || '_______________'}</span>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                width: '100%'
              }}
            >
              <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#000000' }}>{report.gpsOperatorLabel}</span>
              <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#000000' }}>{report.gpsOperatorName || '_______________'}</span>
            </div>
          </div>
        </Paper>
      ) : (
        <Paper
          elevation={0}
          sx={{
            p: 6,
            textAlign: 'center',
            border: `1px dashed ${alpha(theme.palette.text.secondary, 0.35)}`,
            borderRadius: 2,
            backgroundColor: theme.palette.background.paper
          }}
        >
          <Typography variant="h4" gutterBottom>
            SmartGPS kunlik harakat hisoboti
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 520, mx: 'auto', mb: 2.5 }}>
            Kerakli sanani tanlang va <strong>Hisobotni olish</strong> tugmasini bosing. Ma&apos;lumotlar SmartGPS integratsiyasi orqali{' '}
            <em>Miko kunlik</em> va <em>Mico kunlik</em> hisobotlaridan, haydovchilar esa grafikdan olinadi.
          </Typography>
          <Button
            variant="contained"
            onClick={handleGenerateReport}
            disabled={loading}
            startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <RefreshOutlined />}
          >
            {loading ? 'Yuklanmoqda...' : 'Hisobotni olish'}
          </Button>
        </Paper>
      )}
    </Box>
  );
};

export default SmartGpsDailyReportPage;
