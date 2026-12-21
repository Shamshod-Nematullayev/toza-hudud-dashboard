import React from 'react';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  FormControl,
  IconButton,
  InputLabel,
  LinearProgress,
  MenuItem,
  Paper,
  Select,
  Stack,
  Tooltip,
  Typography
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { DataGrid } from '@mui/x-data-grid';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import DoDisturbAltOutlinedIcon from '@mui/icons-material/DoDisturbAltOutlined';
import DoneAllOutlinedIcon from '@mui/icons-material/DoneAllOutlined';
import PendingActionsOutlinedIcon from '@mui/icons-material/PendingActionsOutlined';
import PrintIcon from '@mui/icons-material/Print';
import RefreshIcon from '@mui/icons-material/Refresh';
import SimCardDownloadOutlinedIcon from '@mui/icons-material/SimCardDownloadOutlined';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { useFillViewportHeight } from 'hooks/useFillViewportHeight';
import { lotinga } from 'helpers/lotinKiril';
import { IXatlovDocument } from 'types/billing';

function DalolatnomaStatusChip({ row, compact = false }: { row: any; compact?: boolean }) {
  const total = row.totalCount || row.request_ids?.length || 0;
  const confirmed = row.confirmedCount || 0;
  const sx = compact ? { height: 22, fontSize: '0.7rem', fontWeight: 700 } : { fontWeight: 600 };

  if (row.isCancel || row.status === 'bekor_qilingan') {
    return (
      <Chip
        icon={compact ? undefined : <DoDisturbAltOutlinedIcon sx={{ fontSize: '16px !important' }} />}
        label="Bekor qilingan"
        color="error"
        size="small"
        sx={sx}
      />
    );
  }
  if (row.status === 'bajarildi' || row.isConfirmed) {
    return (
      <Chip
        icon={compact ? undefined : <CheckCircleOutlinedIcon sx={{ fontSize: '16px !important' }} />}
        label="Bajarildi"
        color="success"
        size="small"
        sx={sx}
      />
    );
  }
  if (row.status === 'qisman_bajarildi') {
    return <Chip label={`Qisman (${confirmed}/${total})`} color="info" size="small" sx={sx} />;
  }
  return (
    <Chip
      icon={compact ? undefined : <PendingActionsOutlinedIcon sx={{ fontSize: '16px !important' }} />}
      label="Bajarilmadi"
      color="warning"
      size="small"
      sx={sx}
    />
  );
}

interface XatlovDalolatnomalarTabProps {
  isMobile: boolean;
  dalolatnomaRows: any[];
  dalolatnomaPaging: { page: number; pageSize: number };
  dalolatnomaMeta: { rowCount: number };
  mahallalarList: any[];
  dalolatnomaStatusFilter: string;
  dalolatnomaMahallaFilter: string;
  dalolatnomaLoading: boolean;
  isBusy: (key: string) => boolean;
  onStatusFilterChange: (status: string) => void;
  onMahallaFilterChange: (mahallaId: string) => void;
  onPagingChange: (model: { page: number; pageSize: number }) => void;
  onRefresh: () => void;
  onExportExcel: () => void;
  onConfirm: (doc: any) => void;
  onCancel: (doc: IXatlovDocument) => void;
  onView: (doc: IXatlovDocument) => void;
  onPrint: (doc: IXatlovDocument) => void;
}

export default function XatlovDalolatnomalarTab({
  isMobile,
  dalolatnomaRows,
  dalolatnomaPaging,
  dalolatnomaMeta,
  mahallalarList,
  dalolatnomaStatusFilter,
  dalolatnomaMahallaFilter,
  dalolatnomaLoading,
  isBusy,
  onStatusFilterChange,
  onMahallaFilterChange,
  onPagingChange,
  onRefresh,
  onExportExcel,
  onConfirm,
  onCancel,
  onView,
  onPrint
}: XatlovDalolatnomalarTabProps) {
  const theme = useTheme();
  const dalolatnomaGridBox = useFillViewportHeight<HTMLDivElement>();

  return (
    <Stack spacing={2}>
      <Paper
        variant="outlined"
        sx={{
          p: { xs: 1.5, sm: 2 },
          borderRadius: 2,
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: { xs: 'stretch', md: 'center' },
          justifyContent: 'space-between',
          bgcolor: 'background.paper',
          border: '1px solid',
          borderColor: 'divider',
          gap: 1.5
        }}
      >
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          sx={{ alignItems: { xs: 'stretch', sm: 'center' }, flexWrap: 'wrap', gap: 1 }}
        >
          <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary' }}>
            Dalolatnomalar ({dalolatnomaMeta.rowCount} ta)
          </Typography>

          <FormControl size="small" sx={{ minWidth: { xs: '100%', sm: 160 } }}>
            <InputLabel id="dalolatnoma-status-filter-label">Holati bo&apos;yicha</InputLabel>
            <Select
              labelId="dalolatnoma-status-filter-label"
              label="Holati bo'yicha"
              value={dalolatnomaStatusFilter}
              onChange={(e) => onStatusFilterChange(e.target.value)}
              sx={{ borderRadius: 1.5 }}
            >
              <MenuItem value="all">Barchasi</MenuItem>
              <MenuItem value="bajarildi">✅ Bajarildi</MenuItem>
              <MenuItem value="bajarilmadi">⏳ Bajarilmadi</MenuItem>
              <MenuItem value="bekor_qilingan">🚫 Bekor qilingan</MenuItem>
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: { xs: '100%', sm: 180 } }}>
            <InputLabel id="dalolatnoma-mahalla-filter-label">Mahalla bo&apos;yicha</InputLabel>
            <Select
              labelId="dalolatnoma-mahalla-filter-label"
              label="Mahalla bo'yicha"
              value={dalolatnomaMahallaFilter}
              onChange={(e) => onMahallaFilterChange(e.target.value)}
              sx={{ borderRadius: 1.5 }}
            >
              <MenuItem value="">
                <em>Barcha mahallalar</em>
              </MenuItem>
              {mahallalarList.map((m: any) => (
                <MenuItem key={m.id} value={m.id}>
                  {lotinga(m.name)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>

        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: { xs: 'space-between', sm: 'flex-end' } }}>
          <Tooltip title="Yangilash">
            <span>
              <IconButton color="primary" size="small" onClick={onRefresh} disabled={dalolatnomaLoading}>
                {dalolatnomaLoading ? <CircularProgress size={20} /> : <RefreshIcon />}
              </IconButton>
            </span>
          </Tooltip>

          <Button
            variant="contained"
            color="success"
            size={isMobile ? 'small' : 'medium'}
            disabled={isBusy('excel1')}
            startIcon={isBusy('excel1') ? <CircularProgress size={16} color="inherit" /> : <SimCardDownloadOutlinedIcon />}
            onClick={onExportExcel}
            sx={{ fontWeight: 700, textTransform: 'none' }}
          >
            {isBusy('excel1') ? 'Tayyorlanmoqda…' : 'Excelga yuklab olish'}
          </Button>
        </Stack>
      </Paper>

      {/* Mobil Ko'rinish */}
      <Box sx={{ display: { xs: 'block', md: 'none' } }}>
        {dalolatnomaLoading && <LinearProgress sx={{ mb: 1, borderRadius: 2 }} />}
        {dalolatnomaRows.length === 0 && !dalolatnomaLoading ? (
          <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', borderRadius: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.secondary' }}>
              Dalolatnomalar topilmadi
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.disabled' }}>
              Tanlangan parametrlar bo&apos;yicha hech qanday dalolatnoma mavjud emas
            </Typography>
          </Paper>
        ) : (
          <Stack spacing={1.5}>
            {dalolatnomaRows.map((row) => {
              const mfyName = mahallalarList.find((m) => m.id === row.mahallaId)?.name || row.mahallaId;
              const total = row.totalCount || row.request_ids?.length || 0;
              const confirmed = row.confirmedCount || 0;
              const isPending = !row.isCancel && row.status !== 'bekor_qilingan' && !row.isConfirmed && row.status !== 'bajarildi';

              return (
                <Paper
                  key={row._id || row.id}
                  variant="outlined"
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    bgcolor: 'background.paper',
                    borderColor: isPending ? alpha(theme.palette.warning.main, 0.4) : 'divider'
                  }}
                >
                  <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between', mb: 1 }}>
                    <Box sx={{ minWidth: 0, flex: 1, pr: 1 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary' }}>
                        Dalolatnoma № {row.documentNumber}
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                        {mfyName}
                      </Typography>
                    </Box>
                    <Box sx={{ flexShrink: 0 }}>
                      <DalolatnomaStatusChip row={row} compact />
                    </Box>
                  </Stack>

                  <Divider sx={{ my: 0.8 }} />

                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, mb: 1 }}>
                    <Box>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: '0.68rem' }}>
                        Sana
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.78rem' }}>
                        {row.date ? new Date(row.date).toLocaleDateString() : '—'}
                      </Typography>
                    </Box>

                    <Box sx={{ textAlign: 'right' }}>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: '0.68rem' }}>
                        Abonentlar soni
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 800, fontSize: '0.82rem', color: 'text.primary' }}>
                        {total} ta
                      </Typography>
                      {confirmed > 0 && (
                        <Typography variant="caption" sx={{ color: 'success.main', fontWeight: 700, display: 'block', fontSize: '0.7rem' }}>
                          ({confirmed} tasdiqlangan)
                        </Typography>
                      )}
                    </Box>
                  </Box>

                  <Stack
                    direction="row"
                    spacing={0.8}
                    sx={{ pt: 0.8, borderTop: '1px solid', borderColor: 'divider', justifyContent: 'flex-end', alignItems: 'center' }}
                  >
                    {isPending && (
                      <Button
                        size="small"
                        variant="contained"
                        color="success"
                        startIcon={<DoneAllOutlinedIcon />}
                        onClick={() => onConfirm(row)}
                        sx={{ textTransform: 'none', fontWeight: 700, fontSize: '0.75rem', py: 0.4 }}
                      >
                        Tasdiqlash
                      </Button>
                    )}

                    <IconButton
                      size="small"
                      color="info"
                      aria-label="Ko'rish"
                      onClick={() => onView(row)}
                      disabled={isBusy(`view:${row._id}`)}
                      sx={{ border: '1px solid', borderColor: 'divider' }}
                    >
                      {isBusy(`view:${row._id}`) ? <CircularProgress size={18} /> : <VisibilityIcon fontSize="small" />}
                    </IconButton>

                    <IconButton
                      size="small"
                      color="primary"
                      aria-label="Chop etish"
                      onClick={() => onPrint(row)}
                      disabled={isBusy(`print:${row._id}`)}
                      sx={{ border: '1px solid', borderColor: 'divider' }}
                    >
                      {isBusy(`print:${row._id}`) ? <CircularProgress size={18} /> : <PrintIcon fontSize="small" />}
                    </IconButton>

                    <IconButton
                      size="small"
                      color="error"
                      aria-label="Bekor qilish"
                      onClick={() => onCancel(row)}
                      disabled={
                        row.isCancel ||
                        row.status === 'bekor_qilingan' ||
                        row.status === 'bajarildi' ||
                        row.isConfirmed ||
                        isBusy(`cancelDoc:${row._id}`)
                      }
                      sx={{ border: '1px solid', borderColor: 'divider' }}
                    >
                      {isBusy(`cancelDoc:${row._id}`) ? <CircularProgress size={18} color="error" /> : <DoDisturbAltOutlinedIcon fontSize="small" />}
                    </IconButton>
                  </Stack>
                </Paper>
              );
            })}
          </Stack>
        )}
      </Box>

      {/* Desktop DataGrid */}
      <Paper
        ref={dalolatnomaGridBox.ref}
        variant="outlined"
        sx={{ height: dalolatnomaGridBox.height, width: '100%', borderRadius: 2, display: { xs: 'none', md: 'block' } }}
      >
        <DataGrid
          columns={[
            { field: 'documentNumber', headerName: '№', width: 70 },
            {
              field: 'mahallaId',
              headerName: 'Mahalla nomi',
              width: 220,
              renderCell: ({ row }) => mahallalarList.find((m) => m.id === row.mahallaId)?.name || row.mahallaId
            },
            {
              field: 'date',
              headerName: 'Yaratilgan sana',
              width: 150,
              valueFormatter: (value) => (value ? new Date(value).toLocaleDateString() : '')
            },
            {
              field: 'elements',
              headerName: 'Abonentlar soni',
              width: 160,
              renderCell: ({ row }) => {
                const total = row.totalCount || row.request_ids?.length || 0;
                const confirmed = row.confirmedCount || 0;
                return (
                  <Stack direction="column" sx={{ justifyContent: 'center', height: '100%' }}>
                    <Typography sx={{ fontSize: '0.875rem', fontWeight: 600 }}>{total} ta</Typography>
                    {confirmed > 0 && (
                      <Typography variant="caption" sx={{ color: 'success.main', fontWeight: 600 }}>
                        {confirmed} ta tasdiqlangan
                      </Typography>
                    )}
                  </Stack>
                );
              }
            },
            {
              field: 'status',
              headerName: 'Holati',
              width: 180,
              renderCell: ({ row }) => <DalolatnomaStatusChip row={row} />
            },
            {
              field: 'actions',
              headerName: 'Amallar',
              width: 200,
              renderCell: ({ row }) => {
                const isPending = !row.isCancel && row.status !== 'bekor_qilingan' && !row.isConfirmed && row.status !== 'bajarildi';
                return (
                  <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                    {isPending && (
                      <Tooltip title="PDF orqali tasdiqlash">
                        <IconButton size="small" color="success" onClick={() => onConfirm(row)}>
                          <DoneAllOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                    <Tooltip title="Bekor qilish">
                      <span>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => onCancel(row)}
                          disabled={
                            row.isCancel ||
                            row.status === 'bekor_qilingan' ||
                            row.status === 'bajarildi' ||
                            row.isConfirmed ||
                            isBusy(`cancelDoc:${row._id}`)
                          }
                        >
                          {isBusy(`cancelDoc:${row._id}`) ? <CircularProgress size={18} color="error" /> : <DoDisturbAltOutlinedIcon fontSize="small" />}
                        </IconButton>
                      </span>
                    </Tooltip>
                    <Tooltip title="Ko'rish">
                      <span>
                        <IconButton size="small" color="info" onClick={() => onView(row)} disabled={isBusy(`view:${row._id}`)}>
                          {isBusy(`view:${row._id}`) ? <CircularProgress size={18} /> : <VisibilityIcon fontSize="small" />}
                        </IconButton>
                      </span>
                    </Tooltip>
                    <Tooltip title="Chop etish">
                      <span>
                        <IconButton size="small" color="primary" onClick={() => onPrint(row)} disabled={isBusy(`print:${row._id}`)}>
                          {isBusy(`print:${row._id}`) ? <CircularProgress size={18} /> : <PrintIcon fontSize="small" />}
                        </IconButton>
                      </span>
                    </Tooltip>
                  </Stack>
                );
              }
            }
          ]}
          rows={dalolatnomaRows}
          loading={dalolatnomaLoading}
          paginationMode="server"
          pageSizeOptions={[15, 30, 50]}
          rowCount={dalolatnomaMeta.rowCount}
          paginationModel={dalolatnomaPaging}
          onPaginationModelChange={onPagingChange}
          sx={{ border: 'none' }}
        />
      </Paper>
    </Stack>
  );
}
