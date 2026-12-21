import React from 'react';
import {
  Box,
  Button,
  Card,
  Chip,
  Paper,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  useTheme
} from '@mui/material';
import {
  AddLocationAlt,
  AddPhotoAlternateOutlined,
  CalendarMonthOutlined,
  CollectionsOutlined,
  Directions,
  EditCalendarOutlined,
  EditLocationAlt,
  OpenInNew,
  Place
} from '@mui/icons-material';
import dayjs from 'dayjs';
import { Marker } from 'react-leaflet';

import BaseMap, { pinIcon } from 'ui-component/map/BaseMap';
import { formatLatLng, googleDirectionsUrl, googleMapsUrl, locationSourceLabels } from 'services/abonentLocation';
import { formatPeriodRange } from '../../utils/arizaAuditUtils';
import AuditDHJTable from '../AuditDHJTable';
import { ThumbnailItem } from './ThumbnailItem';

interface ArizaRecalcCaseProps {
  ariza: any;
  isGps: boolean;
  currentLocation: { lat: number; lng: number; source?: string } | null;
  locationLoading: boolean;
  rawPeriods: any[];
  autoAdjustInfo: any;
  recalcTotalSum: number;
  canEditRecalculation: boolean;
  onOpenLocationPicker: () => void;
  onOpenImageModal: () => void;
  onOpenPasteImage: () => void;
  onEditRecalculation: () => void;
}

export const ArizaRecalcCase: React.FC<ArizaRecalcCaseProps> = ({
  ariza,
  isGps,
  currentLocation,
  locationLoading,
  rawPeriods,
  autoAdjustInfo,
  recalcTotalSum,
  canEditRecalculation,
  onOpenLocationPicker,
  onOpenImageModal,
  onOpenPasteImage,
  onEditRecalculation
}) => {
  const theme = useTheme();

  return (
    <>
      {(isGps || currentLocation) && (
        <Card
          elevation={0}
          sx={{
            p: 2,
            borderRadius: 2.5,
            border: '1.5px solid',
            borderColor: currentLocation ? 'error.light' : 'warning.main',
            bgcolor: 'background.paper'
          }}
        >
          <Stack spacing={1.5}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Place color={currentLocation ? 'error' : 'warning'} />
                <Typography variant="h4" sx={{ fontWeight: 800 }}>
                  GPS ma’lumotlari va xaritadagi xonadon joylashuvi
                </Typography>
              </Stack>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                {currentLocation ? (
                  <>
                    <Chip
                      label={formatLatLng(currentLocation.lat, currentLocation.lng)}
                      size="small"
                      color="error"
                      variant="outlined"
                      sx={{ fontFamily: 'monospace', fontWeight: 700 }}
                    />
                    <Button
                      size="small"
                      startIcon={<OpenInNew fontSize="small" />}
                      href={googleMapsUrl(currentLocation.lat, currentLocation.lng)}
                      target="_blank"
                      rel="noopener"
                      sx={{ textTransform: 'none', fontWeight: 600 }}
                    >
                      Google Maps
                    </Button>
                    <Button
                      size="small"
                      startIcon={<Directions fontSize="small" />}
                      href={googleDirectionsUrl(currentLocation.lat, currentLocation.lng)}
                      target="_blank"
                      rel="noopener"
                      sx={{ textTransform: 'none', fontWeight: 600 }}
                    >
                      Yo‘nalish
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<EditLocationAlt fontSize="small" />}
                      onClick={onOpenLocationPicker}
                      sx={{ textTransform: 'none', fontWeight: 600 }}
                    >
                      O‘zgartirish
                    </Button>
                  </>
                ) : (
                  <Button
                    size="small"
                    variant="contained"
                    color="warning"
                    startIcon={<AddLocationAlt fontSize="small" />}
                    onClick={onOpenLocationPicker}
                    sx={{ textTransform: 'none', fontWeight: 700 }}
                  >
                    Xaritadan belgilash
                  </Button>
                )}
              </Stack>
            </Box>

            {locationLoading ? (
              <Skeleton variant="rounded" height={220} />
            ) : currentLocation ? (
              <Box sx={{ borderRadius: 2, overflow: 'hidden', border: '1px solid', borderColor: 'divider' }}>
                <BaseMap
                  key={`${currentLocation.lat},${currentLocation.lng}`}
                  center={[currentLocation.lat, currentLocation.lng]}
                  zoom={17}
                  height={220}
                >
                  <Marker position={[currentLocation.lat, currentLocation.lng]} icon={pinIcon('#d32f2f', 32)} />
                </BaseMap>
                <Box sx={{ p: 1, bgcolor: 'action.hover', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Typography variant="caption" sx={{ fontFamily: 'monospace', fontWeight: 700 }}>
                    Koordinata: {formatLatLng(currentLocation.lat, currentLocation.lng)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Manba: {locationSourceLabels[currentLocation.source || ''] || currentLocation.source || 'GPS dalolatnoma'}
                  </Typography>
                </Box>
              </Box>
            ) : (
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  borderRadius: 2,
                  border: '1.5px dashed',
                  borderColor: 'warning.main',
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(237, 108, 2, 0.08)' : '#fffbeb',
                  display: 'flex',
                  flexDirection: { xs: 'column', sm: 'row' },
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 2
                }}
              >
                <Stack spacing={0.5}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'warning.dark' }}>
                    Xaritada xonadon joylashuvi belgilanmagan!
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    GPS xizmat ko‘rsatmaganlik dalolatnomasini viloyat tekshiruvidan o‘tkazishda masofani va transport treki bilan solishtirish
                    uchun xonadon nuqtasini belgilang.
                  </Typography>
                </Stack>
                <Button
                  size="small"
                  variant="contained"
                  color="warning"
                  startIcon={<AddLocationAlt />}
                  onClick={onOpenLocationPicker}
                  sx={{ textTransform: 'none', fontWeight: 700, whiteSpace: 'nowrap' }}
                >
                  Nuqtani belgilash
                </Button>
              </Paper>
            )}
          </Stack>
        </Card>
      )}

      {(isGps || (ariza?.tempPhotos || []).length > 0) && (
        <Card elevation={0} sx={{ p: 2, borderRadius: 2.5, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
          <Stack spacing={1.5}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <CollectionsOutlined color="primary" />
                <Typography variant="h4" sx={{ fontWeight: 800 }}>
                  Biriktirilgan dalolatnoma suratlari
                </Typography>
              </Stack>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                {(ariza?.tempPhotos || []).length > 0 && (
                  <Button
                    size="small"
                    variant="outlined"
                    color="primary"
                    startIcon={<CollectionsOutlined fontSize="small" />}
                    onClick={onOpenImageModal}
                    sx={{ textTransform: 'none', fontWeight: 600 }}
                  >
                    Galereyani ochish ({(ariza?.tempPhotos || []).length})
                  </Button>
                )}
                <Button
                  size="small"
                  variant="outlined"
                  color="secondary"
                  startIcon={<AddPhotoAlternateOutlined fontSize="small" />}
                  onClick={onOpenPasteImage}
                  sx={{ textTransform: 'none', fontWeight: 600 }}
                >
                  Rasm qo‘shish
                </Button>
              </Stack>
            </Box>

            {(ariza?.tempPhotos || []).length > 0 ? (
              <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
                {(ariza.tempPhotos as string[]).map((photoId, idx) => (
                  <ThumbnailItem key={photoId || idx} fileId={photoId} onClick={onOpenImageModal} />
                ))}
              </Box>
            ) : (
              <Paper
                elevation={0}
                sx={{
                  p: 2,
                  borderRadius: 2,
                  border: '1.5px dashed',
                  borderColor: 'divider',
                  bgcolor: 'action.hover',
                  display: 'flex',
                  flexDirection: { xs: 'column', sm: 'row' },
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 2
                }}
              >
                <Typography variant="body2" color="text.secondary">
                  Ushbu dalolatnomaga biriktirilgan fotosuratlar mavjud emas (yo‘l yaroqsizligi yoki xizmat ko‘rsatilmaganlik dalili).
                </Typography>
                <Button
                  size="small"
                  variant="outlined"
                  color="primary"
                  startIcon={<AddPhotoAlternateOutlined />}
                  onClick={onOpenPasteImage}
                  sx={{ textTransform: 'none', fontWeight: 700, whiteSpace: 'nowrap' }}
                >
                  Rasm biriktirish
                </Button>
              </Paper>
            )}
          </Stack>
        </Card>
      )}

      <Card elevation={0} sx={{ p: 2, borderRadius: 2.5, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
        <Stack spacing={1.5}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <CalendarMonthOutlined color="primary" />
              <Typography variant="h4" sx={{ fontWeight: 800 }}>
                Qayta hisob davrlari va hisoblangan summa
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Chip label={`${rawPeriods.length + (autoAdjustInfo ? 1 : 0)} ta davr`} size="small" color="primary" sx={{ fontWeight: 700 }} />
              {canEditRecalculation && (
                <Button
                  size="small"
                  variant="outlined"
                  color="warning"
                  startIcon={<EditCalendarOutlined />}
                  onClick={onEditRecalculation}
                  sx={{ textTransform: 'none', fontWeight: 700 }}
                >
                  Hisob-kitobni to‘g‘rilash
                </Button>
              )}
            </Stack>
          </Box>

          <TableContainer component={Paper} elevation={0} variant="outlined" sx={{ borderRadius: 2 }}>
            <Table size="small">
              <TableHead sx={{ bgcolor: theme.palette.mode === 'dark' ? 'action.hover' : 'grey.100' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700, width: 35 }}>#</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Davr oralig‘i</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Qamrab olingan oylar</TableCell>
                  <TableCell sx={{ fontWeight: 700, textAlign: 'center' }}>Aholi soni / Farqi</TableCell>
                  <TableCell sx={{ fontWeight: 700, textAlign: 'right' }}>Davr summasi</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rawPeriods.map((period, idx) => {
                  const rangeLabel = formatPeriodRange(period);
                  const countVal =
                    period.yashovchilar_soni !== undefined && period.yashovchilar_soni !== null
                      ? `${period.yashovchilar_soni} kishi`
                      : period.yashovchiDelta
                        ? `${period.yashovchiDelta > 0 ? '+' : ''}${period.yashovchiDelta} kishi`
                        : '1 kishi';
                  const periodSum = Number(period.total || 0);

                  return (
                    <TableRow key={idx}>
                      <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>{idx + 1}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>
                        {period.startDate ? dayjs(period.startDate).format('DD.MM.YYYY') : '—'} —{' '}
                        {period.endDate ? dayjs(period.endDate).format('DD.MM.YYYY') : '—'}
                      </TableCell>
                      <TableCell sx={{ color: 'text.secondary' }}>{rangeLabel}</TableCell>
                      <TableCell sx={{ textAlign: 'center', fontWeight: 600 }}>{countVal}</TableCell>
                      <TableCell sx={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700 }}>
                        {periodSum.toLocaleString()} so&apos;m
                      </TableCell>
                    </TableRow>
                  );
                })}

                {autoAdjustInfo && (
                  <TableRow sx={{ bgcolor: theme.palette.mode === 'dark' ? 'rgba(245, 158, 11, 0.08)' : '#fffbeb' }}>
                    <TableCell sx={{ fontWeight: 700, color: 'warning.dark' }}>Auto</TableCell>
                    <TableCell sx={{ fontWeight: 700, color: 'warning.dark' }}>
                      {autoAdjustInfo.startPeriod} — {autoAdjustInfo.endPeriod}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={`AutoAdjust (${autoAdjustInfo.monthsCount} oy oraliq)`}
                        size="small"
                        color="warning"
                        sx={{ height: 20, fontSize: '11px', fontWeight: 700 }}
                      />
                    </TableCell>
                    <TableCell sx={{ textAlign: 'center', fontWeight: 700, color: 'success.main' }}>
                      -{autoAdjustInfo.inhabitantsDiff} kishi ({autoAdjustInfo.oldCount} → {autoAdjustInfo.newCount})
                    </TableCell>
                    <TableCell sx={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 800, color: 'warning.dark' }}>
                      +{Math.abs(Number(autoAdjustInfo.adjustmentAmount || autoAdjustInfo.difference || 0)).toLocaleString()} so&apos;m
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>

          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 1, bgcolor: 'action.hover', borderRadius: 1.5 }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                Yashovchilar:
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 800, color: 'primary.main' }}>
                {ariza?.current_prescribed_cnt ?? '—'} → {ariza?.next_prescribed_cnt ?? '—'} kishi
              </Typography>
            </Stack>

            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                Jami summa:
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 800, color: 'success.main' }}>
                {recalcTotalSum.toLocaleString()} so&apos;m
              </Typography>
            </Stack>
          </Box>
        </Stack>
      </Card>

      <AuditDHJTable ariza={ariza} maxHeight={560} />
    </>
  );
};
