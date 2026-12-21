import React from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import DoDisturbAltOutlinedIcon from '@mui/icons-material/DoDisturbAltOutlined';
import DoneAllOutlinedIcon from '@mui/icons-material/DoneAllOutlined';
import DoneOutlinedIcon from '@mui/icons-material/DoneOutlined';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import SimCardDownloadOutlinedIcon from '@mui/icons-material/SimCardDownloadOutlined';
import { useTranslation } from 'react-i18next';

import FileInputDrop from 'ui-component/FileInputDrop';
import ConfirmAllProgress, { ConfirmRun } from '../ConfirmAllProgress';
import PdfViewer from '../../AbonentPetition/PDFViewer';
import { requestStatusColor } from '../utils/xatlovHelpers';

interface XatlovPdfConfirmTabProps {
  pdfFile: File | null;
  pdfUrl: string | null;
  dalolatnoma: { documentNumber?: number };
  dalolatnomaNumber: string;
  uploadingRows: any[];
  clearTrigger: boolean;
  scanStatus: string | null;
  qrFailed: boolean;
  dalolatnomaInputRef: React.RefObject<HTMLInputElement | null>;
  confirmRun: ConfirmRun | null;
  isConfirmingAll: boolean;
  cancellableRows: any[];
  confirmableCount: number;
  doneCount: number;
  rejectedCount: number;
  queuedCount: number;
  isBusy: (key: string) => boolean;
  onSetPdfFile: (file: File | null) => void;
  onSetDalolatnomaNumber: (num: string) => void;
  onLoadByNumber: (num: string) => void;
  onClearScan: () => void;
  onConfirmAll: () => void;
  onStopConfirmAll: () => void;
  onCloseConfirmRun: () => void;
  onCancelAll: () => void;
  onDeleteAll: () => void;
  onExportExcel: () => void;
  onConfirmRow: (row: any) => void;
  onCancelRow: (row: any) => void;
  onDeleteRow: (row: any) => void;
}

export default function XatlovPdfConfirmTab({
  pdfFile,
  pdfUrl,
  dalolatnoma,
  dalolatnomaNumber,
  uploadingRows,
  clearTrigger,
  scanStatus,
  qrFailed,
  dalolatnomaInputRef,
  confirmRun,
  isConfirmingAll,
  cancellableRows,
  confirmableCount,
  doneCount,
  rejectedCount,
  queuedCount,
  isBusy,
  onSetPdfFile,
  onSetDalolatnomaNumber,
  onLoadByNumber,
  onClearScan,
  onConfirmAll,
  onStopConfirmAll,
  onCloseConfirmRun,
  onCancelAll,
  onDeleteAll,
  onExportExcel,
  onConfirmRow,
  onCancelRow,
  onDeleteRow
}: XatlovPdfConfirmTabProps) {
  const { t } = useTranslation();

  return (
    <Grid container spacing={2} sx={{ minHeight: '65vh', height: { md: 'calc(100vh - 330px)' } }}>
      {!pdfFile ? (
        <Grid size={12}>
          <FileInputDrop setFiles={(files) => onSetPdfFile(files ? files[0] : null)} clearTrigger={clearTrigger} />
        </Grid>
      ) : (
        <>
          <Grid size={{ xs: 12, md: 4 }} sx={{ height: { md: '100%' }, minHeight: { md: 680 } }}>
            <Stack spacing={1.5} sx={{ height: '100%' }}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, flexShrink: 0 }}>
                <Stack spacing={1.5}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <PictureAsPdfOutlinedIcon color="error" fontSize="small" />
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, flex: 1, minWidth: 0 }} noWrap title={pdfFile.name}>
                      {pdfFile.name}
                    </Typography>
                    <Button size="small" color="inherit" onClick={onClearScan} disabled={isConfirmingAll} sx={{ flexShrink: 0 }}>
                      Boshqa fayl
                    </Button>
                  </Stack>

                  {qrFailed && (
                    <Alert severity="warning" sx={{ py: 0.25 }}>
                      PDF’dagi QR kod o‘qilmadi. Dalolatnoma raqamini kiriting va Enter bosing.
                    </Alert>
                  )}

                  <Box sx={{ position: 'relative' }}>
                    <TextField
                      label={t('documentNumber')}
                      value={dalolatnomaNumber}
                      fullWidth
                      size="small"
                      inputRef={dalolatnomaInputRef}
                      onChange={(e) => onSetDalolatnomaNumber(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && dalolatnomaNumber.trim()) onLoadByNumber(dalolatnomaNumber.trim());
                      }}
                    />
                    <Tooltip title="Dalolatnomani raqami bo‘yicha yuklash">
                      <span style={{ position: 'absolute', right: 2, top: 0 }}>
                        <IconButton
                          disabled={Boolean(scanStatus) || !dalolatnomaNumber.trim()}
                          onClick={() => onLoadByNumber(dalolatnomaNumber.trim())}
                        >
                          {scanStatus ? <CircularProgress size={20} /> : <RefreshIcon />}
                        </IconButton>
                      </span>
                    </Tooltip>
                  </Box>

                  {uploadingRows.length > 0 && (
                    <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
                      <Chip size="small" label={`№ ${dalolatnoma.documentNumber || dalolatnomaNumber}`} sx={{ fontWeight: 700 }} />
                      <Chip size="small" variant="outlined" label={`Jami: ${uploadingRows.length}`} />
                      <Chip size="small" variant="outlined" color="primary" label={`Kiritiladi: ${confirmableCount}`} />
                      {doneCount > 0 && <Chip size="small" variant="outlined" color="success" label={`Kiritilgan: ${doneCount}`} />}
                      {queuedCount > 0 && <Chip size="small" variant="outlined" color="warning" label={`Navbatda: ${queuedCount}`} />}
                      {rejectedCount > 0 && <Chip size="small" variant="outlined" label={`Rad etilgan: ${rejectedCount}`} />}
                    </Stack>
                  )}

                  <Button
                    variant="contained"
                    color="success"
                    fullWidth
                    onClick={onConfirmAll}
                    disabled={isConfirmingAll || confirmableCount === 0}
                    startIcon={isConfirmingAll ? <CircularProgress size={16} color="inherit" /> : <DoneAllOutlinedIcon />}
                  >
                    {isConfirmingAll ? 'Kiritilmoqda…' : t('buttons.acceptAll')}
                    {!isConfirmingAll && confirmableCount > 0 ? ` (${confirmableCount})` : ''}
                  </Button>

                  {confirmRun && <ConfirmAllProgress run={confirmRun} onStop={onStopConfirmAll} onClose={onCloseConfirmRun} />}

                  <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
                    <Button
                      variant="outlined"
                      color="warning"
                      size="small"
                      sx={{ flex: 1, minWidth: 120 }}
                      onClick={onCancelAll}
                      disabled={isConfirmingAll || cancellableRows.length === 0}
                      startIcon={<DoDisturbAltOutlinedIcon />}
                    >
                      Bekor qilish
                      {cancellableRows.length > 0 ? ` (${cancellableRows.length})` : ''}
                    </Button>
                    <Button
                      variant="outlined"
                      color="error"
                      size="small"
                      sx={{ flex: 1, minWidth: 120 }}
                      onClick={onDeleteAll}
                      disabled={isConfirmingAll || cancellableRows.length === 0}
                      startIcon={<DeleteOutlinedIcon />}
                    >
                      O‘chirish
                      {cancellableRows.length > 0 ? ` (${cancellableRows.length})` : ''}
                    </Button>
                    <Button
                      variant="outlined"
                      color="info"
                      size="small"
                      disabled={uploadingRows.length === 0}
                      onClick={onExportExcel}
                      startIcon={<SimCardDownloadOutlinedIcon />}
                    >
                      Excel
                    </Button>
                  </Stack>
                </Stack>
              </Paper>

              <Box sx={{ flex: 1, minHeight: { xs: '60vh', md: 280 } }}>
                <PdfViewer base64String={pdfUrl} />
              </Box>
            </Stack>
          </Grid>

          <Grid size={{ xs: 12, md: 8 }} sx={{ height: { md: '100%' }, minHeight: { md: 680 }, display: 'flex', flexDirection: 'column' }}>
            {scanStatus && (
              <Box role="status" aria-live="polite" sx={{ mb: 1 }}>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                  {scanStatus}
                </Typography>
                <LinearProgress sx={{ mt: 0.5, borderRadius: 2 }} />
              </Box>
            )}

            {/* Mobil Ko'rinish */}
            <Box sx={{ display: { xs: 'block', md: 'none' } }}>
              {uploadingRows.length === 0 ? (
                <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', borderRadius: 2 }}>
                  <Typography variant="subtitle2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                    {scanStatus || 'Dalolatnoma topilmadi. Raqamini kiritib, yangilash tugmasini bosing.'}
                  </Typography>
                </Paper>
              ) : (
                <Stack spacing={1.5}>
                  {uploadingRows.map((row) => (
                    <Paper
                      key={row._id}
                      variant="outlined"
                      sx={{
                        p: 1.5,
                        borderRadius: 2,
                        bgcolor: 'background.paper',
                        borderColor: 'divider'
                      }}
                    >
                      <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between', mb: 1 }}>
                        <Box sx={{ minWidth: 0, flex: 1, pr: 1 }}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary' }} noWrap>
                            {row.fullName || row.fio || 'Noma’lum'}
                          </Typography>
                          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                            Hisob: <code>{row.accountNumber || row.KOD}</code>
                          </Typography>
                        </Box>
                        <Chip
                          label={row.status || 'Kutilmoqda'}
                          color={requestStatusColor(row.status)}
                          size="small"
                          sx={{ height: 22, fontSize: '0.7rem', fontWeight: 700 }}
                        />
                      </Stack>

                      <Divider sx={{ my: 0.8 }} />

                      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: 'primary.main', fontSize: '0.85rem' }}>
                          Yashovchilar: {row.YASHOVCHILAR} nafar
                        </Typography>

                        <Stack direction="row" spacing={0.8} sx={{ alignItems: 'center' }}>
                          <Button
                            size="small"
                            variant="contained"
                            color="success"
                            disabled={row.isCancel || !!row.actId || row.status === 'kutilmoqda' || isConfirmingAll || isBusy(`row:${row._id}`)}
                            onClick={() => onConfirmRow(row)}
                            startIcon={isBusy(`row:${row._id}`) ? <CircularProgress size={14} color="inherit" /> : <DoneOutlinedIcon />}
                            sx={{ textTransform: 'none', fontWeight: 700, fontSize: '0.75rem', py: 0.4 }}
                          >
                            {isBusy(`row:${row._id}`) ? 'Kiritilmoqda…' : 'Tasdiqlash'}
                          </Button>

                          <IconButton
                            size="small"
                            color="warning"
                            aria-label="Bekor qilish"
                            disabled={row.isCancel || !!row.actId || row.status === 'kutilmoqda' || isConfirmingAll || isBusy(`row:${row._id}`)}
                            onClick={() => onCancelRow(row)}
                            sx={{ border: '1px solid', borderColor: 'divider' }}
                          >
                            <DoDisturbAltOutlinedIcon fontSize="small" />
                          </IconButton>

                          <IconButton
                            size="small"
                            color="error"
                            aria-label="O‘chirish"
                            disabled={!!row.actId || row.status === 'kutilmoqda' || isConfirmingAll || isBusy(`rowDelete:${row._id}`)}
                            onClick={() => onDeleteRow(row)}
                            sx={{ border: '1px solid', borderColor: 'divider' }}
                          >
                            <DeleteOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Stack>
                      </Stack>
                    </Paper>
                  ))}
                </Stack>
              )}
            </Box>

            {/* Desktop DataGrid */}
            <Paper variant="outlined" sx={{ flex: 1, minHeight: 0, width: '100%', borderRadius: 2, display: { xs: 'none', md: 'block' } }}>
              <DataGrid
                rows={uploadingRows}
                columns={[
                  { field: 'id', headerName: '№', width: 60 },
                  { field: 'accountNumber', headerName: t('tableHeaders.accountNumber'), width: 140 },
                  { field: 'fullName', headerName: t('tableHeaders.fullName'), width: 200 },
                  { field: 'YASHOVCHILAR', headerName: 'Soni', width: 80 },
                  {
                    field: 'status',
                    headerName: t('tableHeaders.status'),
                    width: 150,
                    renderCell: ({ row }) => (
                      <Chip label={row.status} color={requestStatusColor(row.status)} size="small" variant="outlined" sx={{ fontWeight: 600 }} />
                    )
                  },
                  {
                    field: 'actions',
                    headerName: t('tableHeaders.actions'),
                    width: 150,
                    sortable: false,
                    renderCell: (params) => {
                      const rowBusy = isBusy(`row:${params.row._id}`);
                      const rowDeleteBusy = isBusy(`rowDelete:${params.row._id}`);
                      return (
                        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', height: '100%' }}>
                          <Tooltip
                            title={
                              params.row.actId
                                ? 'Akt allaqachon kiritilgan'
                                : params.row.status === 'kutilmoqda'
                                  ? 'Navbatda: TozaMakon ruxsat ochganda avtomatik kiritiladi'
                                  : 'Akt kiritib tasdiqlash'
                            }
                          >
                            <span>
                              <IconButton
                                size="small"
                                color="success"
                                disabled={
                                  params.row.isCancel || !!params.row.actId || params.row.status === 'kutilmoqda' || isConfirmingAll || rowBusy
                                }
                                onClick={() => onConfirmRow(params.row)}
                              >
                                {rowBusy ? <CircularProgress size={18} color="success" /> : <DoneOutlinedIcon fontSize="small" />}
                              </IconButton>
                            </span>
                          </Tooltip>
                          <Tooltip title="Bekor qilish">
                            <span>
                              <IconButton
                                size="small"
                                color="warning"
                                disabled={
                                  params.row.isCancel || !!params.row.actId || params.row.status === 'kutilmoqda' || isConfirmingAll || rowBusy
                                }
                                onClick={() => onCancelRow(params.row)}
                              >
                                <DoDisturbAltOutlinedIcon fontSize="small" />
                              </IconButton>
                            </span>
                          </Tooltip>
                          <Tooltip title="Butunlay o‘chirish">
                            <span>
                              <IconButton
                                size="small"
                                color="error"
                                disabled={!!params.row.actId || params.row.status === 'kutilmoqda' || isConfirmingAll || rowDeleteBusy}
                                onClick={() => onDeleteRow(params.row)}
                              >
                                {rowDeleteBusy ? <CircularProgress size={18} color="error" /> : <DeleteOutlinedIcon fontSize="small" />}
                              </IconButton>
                            </span>
                          </Tooltip>
                        </Stack>
                      );
                    }
                  }
                ]}
                loading={Boolean(scanStatus)}
                hideFooter
                localeText={{ noRowsLabel: 'Dalolatnoma yuklanmagan' }}
                sx={{ border: 'none' }}
              />
            </Paper>
          </Grid>
        </>
      )}
    </Grid>
  );
}
