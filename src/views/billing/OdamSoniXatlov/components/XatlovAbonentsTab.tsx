import React from 'react';
import {
  Badge,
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
  Skeleton,
  Stack,
  Tooltip,
  Typography
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import { DataGrid, GridRowSelectionModel } from '@mui/x-data-grid';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlineOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import DoDisturbAltOutlinedIcon from '@mui/icons-material/DoDisturbAltOutlined';
import FileUploadOutlinedIcon from '@mui/icons-material/FileUploadOutlined';
import NoteAddOutlinedIcon from '@mui/icons-material/NoteAddOutlined';
import PersonAddOutlinedIcon from '@mui/icons-material/PersonAddOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import SimCardDownloadOutlinedIcon from '@mui/icons-material/SimCardDownloadOutlined';
import { useFillViewportHeight } from 'hooks/useFillViewportHeight';

interface XatlovAbonentsTabProps {
  isMobile: boolean;
  canManage: boolean;
  allowDirectIncrease: boolean;
  rows: any[];
  total: number;
  pagination: { page: number; limit: number; filter: any };
  ui: { loading: boolean };
  apiRef: any;
  mahallaOptions: any[];
  selectionModelTab0: GridRowSelectionModel;
  onSelectionModelChange: (model: GridRowSelectionModel) => void;
  selectedTab0RowIds: any[];
  refreshProgress: { done: number; total: number; failed: number } | null;
  isBusy: (key: string) => boolean;
  updatePagination: (patch: any) => void;
  onOpenSingleModal: () => void;
  onOpenExcelModal: () => void;
  onCreateDalolatnoma: () => void;
  onDownloadExcel: () => void;
  onRefresh: () => void;
  onConfirmDirectRow: (row: any) => void;
  onConfirmDirectSelected: () => void;
  onCancelRow: (row: any) => void;
  onDeleteRow: (row: any) => void;
  onCancelSelected: () => void;
  onDeleteSelected: () => void;
}

export default function XatlovAbonentsTab({
  isMobile,
  canManage,
  allowDirectIncrease,
  rows,
  total,
  pagination,
  ui,
  apiRef,
  mahallaOptions,
  selectionModelTab0,
  onSelectionModelChange,
  selectedTab0RowIds,
  refreshProgress,
  isBusy,
  updatePagination,
  onOpenSingleModal,
  onOpenExcelModal,
  onCreateDalolatnoma,
  onDownloadExcel,
  onRefresh,
  onConfirmDirectRow,
  onConfirmDirectSelected,
  onCancelRow,
  onDeleteRow,
  onCancelSelected,
  onDeleteSelected
}: XatlovAbonentsTabProps) {
  const theme = useTheme();
  const abonentGridBox = useFillViewportHeight<HTMLDivElement>();
  const newRowsCount = rows.filter((r) => r.status === 'yangi').length;

  return (
    <Stack spacing={2}>
      <Paper
        variant="outlined"
        sx={{
          p: { xs: 1.5, sm: 2 },
          borderRadius: 2,
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          gap: 1.5,
          alignItems: { xs: 'stretch', md: 'center' },
          justifyContent: 'space-between'
        }}
      >
        {/* Mahalla Filter & Dalolatnoma Creation */}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ gap: 1, alignItems: { xs: 'stretch', sm: 'center' } }}>
          <FormControl size="small" sx={{ minWidth: { xs: '100%', sm: 240 } }}>
            <InputLabel id="mahalla-select-label">Mahallani tanlang</InputLabel>
            <Select
              labelId="mahalla-select-label"
              label="Mahallani tanlang"
              value={pagination.filter.mahallaId || ''}
              onChange={(e) => {
                const val = e.target.value;
                updatePagination({
                  filter: val ? { mahallaId: val } : {},
                  page: 1
                });
              }}
            >
              <MenuItem value="">
                <em>Barcha mahallalar</em>
              </MenuItem>
              {mahallaOptions.map((opt: any) => (
                <MenuItem key={opt.mahallaId} value={opt.mahallaId}>
                  {opt.mahallaName} {opt.count ? `(${opt.count})` : ''}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <Badge badgeContent={newRowsCount} color="secondary" max={999}>
            <Button
              variant="contained"
              color="secondary"
              fullWidth={isMobile}
              disabled={!pagination.filter.mahallaId || newRowsCount === 0 || isBusy('create')}
              startIcon={isBusy('create') ? <CircularProgress size={16} color="inherit" /> : <NoteAddOutlinedIcon />}
              onClick={onCreateDalolatnoma}
              sx={{ fontWeight: 700, textTransform: 'none' }}
            >
              {isBusy('create') ? 'Yaratilmoqda…' : 'Dalolatnoma yaratish'}
            </Button>
          </Badge>
        </Stack>

        {/* Quick Import & Add Actions */}
        <Stack
          direction="row"
          spacing={1}
          sx={{ flexWrap: 'wrap', gap: 1, alignItems: 'center', justifyContent: { xs: 'space-between', sm: 'flex-start' } }}
        >
          <Button
            variant="contained"
            color="primary"
            size={isMobile ? 'small' : 'medium'}
            startIcon={<PersonAddOutlinedIcon />}
            onClick={onOpenSingleModal}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            Bittalab qo&apos;shish
          </Button>

          <Button
            variant="outlined"
            color="primary"
            size={isMobile ? 'small' : 'medium'}
            startIcon={<FileUploadOutlinedIcon />}
            onClick={onOpenExcelModal}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            Excel Import
          </Button>

          <Tooltip title="Sahifadagi yozuvlarni TozaMakondan yangilash">
            <span>
              <IconButton color="info" size="small" onClick={onRefresh} disabled={isBusy('refresh') || rows.length === 0}>
                {isBusy('refresh') ? <CircularProgress size={20} /> : <RefreshIcon />}
              </IconButton>
            </span>
          </Tooltip>

          <Tooltip title="Excelga yuklab olish">
            <span>
              <IconButton color="success" size="small" onClick={onDownloadExcel} disabled={isBusy('excel0')}>
                {isBusy('excel0') ? <CircularProgress size={20} color="success" /> : <SimCardDownloadOutlinedIcon />}
              </IconButton>
            </span>
          </Tooltip>

          {canManage && selectedTab0RowIds.length > 0 && (
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
              {allowDirectIncrease && (
                <Button
                  variant="contained"
                  color="success"
                  size={isMobile ? 'small' : 'medium'}
                  startIcon={isBusy('batchConfirm0') ? <CircularProgress size={16} color="inherit" /> : <CheckCircleOutlineIcon />}
                  disabled={isBusy('batchConfirm0')}
                  onClick={onConfirmDirectSelected}
                  sx={{ textTransform: 'none', fontWeight: 700 }}
                >
                  Tasdiqlash ({selectedTab0RowIds.length})
                </Button>
              )}
              <Button
                variant="contained"
                color="warning"
                size={isMobile ? 'small' : 'medium'}
                startIcon={isBusy('batchCancel0') ? <CircularProgress size={16} color="inherit" /> : <DoDisturbAltOutlinedIcon />}
                disabled={isBusy('batchCancel0')}
                onClick={onCancelSelected}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Bekor qilish ({selectedTab0RowIds.length})
              </Button>
              <Button
                variant="contained"
                color="error"
                size={isMobile ? 'small' : 'medium'}
                startIcon={isBusy('batchDelete0') ? <CircularProgress size={16} color="inherit" /> : <DeleteOutlinedIcon />}
                disabled={isBusy('batchDelete0')}
                onClick={onDeleteSelected}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                O‘chirish ({selectedTab0RowIds.length})
              </Button>
            </Stack>
          )}
        </Stack>
      </Paper>

      {refreshProgress && (
        <Paper variant="outlined" role="status" aria-live="polite" sx={{ px: 2, py: 1.25, borderRadius: 2 }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.75 }}>
            <Typography variant="caption" sx={{ fontWeight: 700 }}>
              TozaMakondan yangilanmoqda: {refreshProgress.done} / {refreshProgress.total}
            </Typography>
            {refreshProgress.failed > 0 && (
              <Typography variant="caption" sx={{ color: 'error.main', fontWeight: 700 }}>
                Xato: {refreshProgress.failed}
              </Typography>
            )}
          </Stack>
          <LinearProgress
            variant="determinate"
            value={refreshProgress.total ? (refreshProgress.done / refreshProgress.total) * 100 : 0}
            sx={{ height: 6, borderRadius: 3 }}
          />
        </Paper>
      )}

      {/* Mobil Ko'rinish */}
      <Box sx={{ display: { xs: 'block', md: 'none' } }}>
        {ui.loading ? (
          <Stack spacing={1.5}>
            {Array.from(new Array(4)).map((_, idx) => (
              <Paper key={idx} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                <Skeleton width="60%" height={24} sx={{ mb: 1 }} />
                <Skeleton width="40%" height={18} sx={{ mb: 1 }} />
                <Skeleton width="100%" height={32} />
              </Paper>
            ))}
          </Stack>
        ) : rows.length === 0 ? (
          <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', borderRadius: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.secondary' }}>
              Xatlov yozuvlari topilmadi
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.disabled' }}>
              Tanlangan parametrlar bo&apos;yicha ma&apos;lumot mavjud emas
            </Typography>
          </Paper>
        ) : (
          <Stack spacing={1.5}>
            {rows.map((row) => {
              const isNew = row.status === 'yangi';
              const mahallaName = typeof row.mahallaId === 'object' ? row.mahallaId?.mahallaName : row.mahallaName || '';

              return (
                <Paper
                  key={row._id}
                  variant="outlined"
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    bgcolor: 'background.paper',
                    borderColor: isNew ? alpha(theme.palette.warning.main, 0.4) : 'divider'
                  }}
                >
                  <Stack direction="row" sx={{ alignItems: 'flex-start', justifyContent: 'space-between', mb: 1 }}>
                    <Box sx={{ minWidth: 0, flex: 1, pr: 1 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'text.primary' }} noWrap>
                        {row.fio || 'Noma’lum fuqaro'}
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                        Hisob: <code>{row.accountNumber || row.KOD}</code>
                      </Typography>
                    </Box>
                    <Chip
                      label={isNew ? 'Yangi' : 'Xujjat yaratilgan'}
                      color={isNew ? 'warning' : 'success'}
                      size="small"
                      sx={{ height: 22, fontSize: '0.7rem', fontWeight: 700 }}
                    />
                  </Stack>

                  <Divider sx={{ my: 0.8 }} />

                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, mb: 1 }}>
                    <Box>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: '0.68rem' }}>
                        Mahalla
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600, fontSize: '0.78rem' }} noWrap>
                        {mahallaName || '—'}
                      </Typography>
                    </Box>

                    <Box sx={{ textAlign: 'right' }}>
                      <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: '0.68rem' }}>
                        Aholi soni (Eski → Yangi)
                      </Typography>
                      <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'flex-end', alignItems: 'center' }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.secondary', fontSize: '0.78rem' }}>
                          {row.currentInhabitantCount ?? 0}
                        </Typography>
                        <Typography variant="caption" sx={{ color: 'text.disabled' }}>
                          →
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 800, color: 'primary.main', fontSize: '0.85rem' }}>
                          {row.YASHOVCHILAR ?? 0} nafar
                        </Typography>
                      </Stack>
                    </Box>
                  </Box>

                  {canManage && (
                    <Stack direction="row" spacing={1} sx={{ mt: 1, justifyContent: 'flex-end', alignItems: 'center', flexWrap: 'wrap' }}>
                      {allowDirectIncrease && (
                        <Button
                          size="small"
                          variant="contained"
                          color="success"
                          startIcon={
                            isBusy(`confirm:${row._id}`) ? (
                              <CircularProgress size={14} color="inherit" />
                            ) : (
                              <CheckCircleOutlineIcon fontSize="small" />
                            )
                          }
                          disabled={row.isCancel || isBusy(`confirm:${row._id}`) || isBusy(`tab0:${row._id}`)}
                          onClick={() => onConfirmDirectRow(row)}
                          sx={{ textTransform: 'none', fontWeight: 700, fontSize: '0.75rem', py: 0.3 }}
                        >
                          Tasdiqlash
                        </Button>
                      )}
                      <Button
                        size="small"
                        variant="outlined"
                        color="warning"
                        startIcon={<DoDisturbAltOutlinedIcon fontSize="small" />}
                        disabled={row.isCancel || isBusy(`tab0:${row._id}`)}
                        onClick={() => onCancelRow(row)}
                        sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.75rem', py: 0.3 }}
                      >
                        Bekor qilish
                      </Button>
                      <Button
                        size="small"
                        variant="outlined"
                        color="error"
                        startIcon={<DeleteOutlinedIcon fontSize="small" />}
                        disabled={isBusy(`tab0:${row._id}`)}
                        onClick={() => onDeleteRow(row)}
                        sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.75rem', py: 0.3 }}
                      >
                        O‘chirish
                      </Button>
                    </Stack>
                  )}
                </Paper>
              );
            })}
          </Stack>
        )}
      </Box>

      {/* DataGrid Table for Abonent Records (Desktop) */}
      <Paper
        ref={abonentGridBox.ref}
        variant="outlined"
        sx={{ height: abonentGridBox.height, width: '100%', borderRadius: 2, display: { xs: 'none', md: 'block' } }}
      >
        <DataGrid
          rows={rows}
          getRowId={(row) => row._id || row.id}
          columns={[
            { field: 'id', headerName: '№', width: 60 },
            { field: 'accountNumber', headerName: 'Hisob raqam', width: 140 },
            { field: 'fio', headerName: 'F.I.O', width: 220 },
            { field: 'currentInhabitantCount', headerName: 'Joriy soni', width: 110 },
            { field: 'YASHOVCHILAR', headerName: 'Aniqlandi', width: 110 },
            {
              field: 'mahallaId',
              headerName: 'Mahalla',
              width: 200,
              renderCell: (params: any) => params.value?.mahallaName || '',
              filterOperators: [
                {
                  label: 'Mahalla',
                  value: 'mahallaFilter',
                  InputComponent: ({ item, applyValue }: any) => (
                    <FormControl variant="standard" fullWidth>
                      <InputLabel>Mahalla</InputLabel>
                      <Select value={item.value || ''} onChange={(e) => applyValue({ ...item, value: e.target.value })}>
                        <MenuItem value="">
                          <em>Barchasi</em>
                        </MenuItem>
                        {mahallaOptions.map((opt: any) => (
                          <MenuItem key={opt.mahallaId} value={opt.mahallaId}>
                            {opt.mahallaName}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  ),
                  getApplyFilterFn: (filterItem: any) => {
                    if (!filterItem.value) return null;
                    return (params: any) => params.mahallaId === filterItem.value;
                  }
                }
              ]
            },
            {
              field: 'status',
              headerName: 'Status',
              width: 160,
              renderCell: (params: any) => {
                const isNew = params.value === 'yangi';
                return (
                  <Chip
                    label={isNew ? 'Yangi' : 'Xujjat yaratilgan'}
                    color={isNew ? 'warning' : 'success'}
                    size="small"
                    variant="outlined"
                  />
                );
              }
            },
            ...(canManage
              ? [
                  {
                    field: 'actions',
                    headerName: 'Amallar',
                    width: allowDirectIncrease ? 150 : 120,
                    sortable: false,
                    renderCell: (params: any) => {
                      const row = params.row;
                      const isRowBusy = isBusy(`tab0:${row._id}`);
                      const isConfirmBusy = isBusy(`confirm:${row._id}`);
                      return (
                        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', height: '100%' }}>
                          {allowDirectIncrease && (
                            <Tooltip title="Hujjatsiz tasdiqlash (avto PDF chek bilan)">
                              <span>
                                <IconButton
                                  size="small"
                                  color="success"
                                  disabled={row.isCancel || isRowBusy || isConfirmBusy}
                                  onClick={() => onConfirmDirectRow(row)}
                                >
                                  {isConfirmBusy ? (
                                    <CircularProgress size={16} color="success" />
                                  ) : (
                                    <CheckCircleOutlineIcon fontSize="small" />
                                  )}
                                </IconButton>
                              </span>
                            </Tooltip>
                          )}
                          <Tooltip title="So‘rovni bekor qilish">
                            <span>
                              <IconButton
                                size="small"
                                color="warning"
                                disabled={row.isCancel || isRowBusy}
                                onClick={() => onCancelRow(row)}
                              >
                                {isRowBusy ? <CircularProgress size={16} /> : <DoDisturbAltOutlinedIcon fontSize="small" />}
                              </IconButton>
                            </span>
                          </Tooltip>
                          <Tooltip title="So‘rovni butunlay o‘chirish">
                            <span>
                              <IconButton size="small" color="error" disabled={isRowBusy} onClick={() => onDeleteRow(row)}>
                                {isRowBusy ? <CircularProgress size={16} color="error" /> : <DeleteOutlinedIcon fontSize="small" />}
                              </IconButton>
                            </span>
                          </Tooltip>
                        </Stack>
                      );
                    }
                  }
                ]
              : [])
          ]}
          rowCount={total}
          loading={ui.loading}
          paginationMode="server"
          filterMode="server"
          sortingMode="server"
          checkboxSelection={canManage}
          disableRowSelectionOnClick
          rowSelectionModel={selectionModelTab0}
          onRowSelectionModelChange={onSelectionModelChange}
          paginationModel={{
            page: pagination.page - 1,
            pageSize: pagination.limit
          }}
          onPaginationModelChange={(model) => {
            updatePagination({
              page: model.page + 1,
              limit: model.pageSize
            });
          }}
          onFilterModelChange={(newModel) => {
            if (!newModel.items[0] || !newModel.items[0].value) {
              updatePagination({ filter: {}, page: 1 });
              return;
            }
            const { field, value } = newModel.items[0];
            let filterQuery = {};
            if (field === 'status') {
              filterQuery = { document_id: value === 'yangi' ? { $exists: false } : { $exists: true } };
            } else if (field === 'mahallaId') {
              filterQuery = { mahallaId: value };
            }
            updatePagination({ filter: filterQuery, page: 1 });
          }}
          apiRef={apiRef}
          sx={{ border: 'none' }}
          disableColumnMenu
        />
      </Paper>
    </Stack>
  );
}
