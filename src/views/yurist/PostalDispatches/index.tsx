import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Box, Button, Chip, Grid, IconButton, MenuItem, Stack, TextField, Tooltip, Typography, alpha, useTheme } from '@mui/material';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import {
  Add as AddIcon,
  DescriptionOutlined as DocIcon,
  EditOutlined as EditIcon,
  Link as LinkIcon,
  ReceiptLongOutlined as ReceiptIcon,
  RefreshOutlined as RefreshIcon
} from '@mui/icons-material';
import dayjs from 'dayjs';
import { useSearchParams } from 'react-router-dom';
import MainCard from 'ui-component/cards/MainCard';
import { FetchParams, useServerDataGrid } from 'hooks/useServerDataGrid';
import {
  MONO_FONT,
  POSTAL_CATEGORIES,
  POSTAL_CATEGORY_LABELS,
  POSTAL_CHANNELS,
  POSTAL_CHANNEL_LABELS,
  POSTAL_STATUSES,
  POSTAL_STATUS_META,
  PostalDispatchItem,
  listPostalDispatchesApi,
  openStoredDocument
} from 'services/courtPostalTarget.service';
import { CreatePostalDispatchModal, LinkDispatchToCourtModal, UpdatePostalDispatchModal } from './PostalModals';

export default function PostalDispatchesPage() {
  const theme = useTheme();
  const [searchParams, setSearchParams] = useSearchParams();

  const [channelFilter, setChannelFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [accountNumberFilter, setAccountNumberFilter] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  const [createOpen, setCreateOpen] = useState(false);
  const [initialSessionParams, setInitialSessionParams] = useState<{
    sessionId?: string;
    abonentId?: string;
    accountNumber?: string;
  }>({});
  const [editingDispatch, setEditingDispatch] = useState<PostalDispatchItem | null>(null);
  const [linkingDispatch, setLinkingDispatch] = useState<PostalDispatchItem | null>(null);

  useEffect(() => {
    const sessionId = searchParams.get('sessionId');
    const accountNumber = searchParams.get('accountNumber');
    const abonentId = searchParams.get('abonentId');
    if (sessionId) {
      setInitialSessionParams({
        sessionId,
        abonentId: abonentId || undefined,
        accountNumber: accountNumber || undefined
      });
      if (accountNumber) setAccountNumberFilter(accountNumber);
      setCreateOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('sessionId');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const filters = useMemo(
    () => ({
      channel: channelFilter || undefined,
      category: categoryFilter || undefined,
      status: statusFilter || undefined,
      accountNumber: accountNumberFilter.trim() || undefined,
      refreshTick
    }),
    [channelFilter, categoryFilter, statusFilter, accountNumberFilter, refreshTick]
  );

  const fetchDispatches = useCallback(async ({ page, limit, filters: f, signal }: FetchParams) => {
    return listPostalDispatchesApi(
      {
        page,
        limit,
        ...(f?.channel && { channel: f.channel }),
        ...(f?.category && { category: f.category }),
        ...(f?.status && { status: f.status }),
        ...(f?.accountNumber && { accountNumber: f.accountNumber })
      },
      signal
    );
  }, []);

  const { dataGridProps } = useServerDataGrid<PostalDispatchItem>(fetchDispatches, [], 20, filters);

  const handleRefresh = () => setRefreshTick((t) => t + 1);

  const columns = useMemo<GridColDef<PostalDispatchItem>[]>(
    () => [
      {
        field: 'letterNumber',
        headerName: 'Xat raqami / Treking',
        width: 175,
        renderCell: ({ row }) => (
          <Stack sx={{ justifyContent: 'center', height: '100%' }}>
            <Typography variant="body2" sx={{ fontFamily: MONO_FONT, fontWeight: 700, color: 'primary.main' }}>
              {row.letterNumber}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontFamily: MONO_FONT, lineHeight: 1.1 }}>
              {row.trackingNumber || 'Treking kiritilmagan'}
            </Typography>
          </Stack>
        )
      },
      {
        field: 'recipientName',
        headerName: 'Qabul qiluvchi va manzil',
        flex: 1,
        minWidth: 220,
        renderCell: ({ row }) => (
          <Stack sx={{ justifyContent: 'center', height: '100%' }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
              {row.recipientName}
            </Typography>
            <Tooltip title={row.recipientAddress}>
              <Typography variant="caption" color="text.secondary" noWrap>
                {row.recipientAddress}
              </Typography>
            </Tooltip>
          </Stack>
        )
      },
      {
        field: 'accountNumber',
        headerName: 'Hisob raqami',
        width: 135,
        renderCell: ({ row }) => (
          <Typography variant="caption" sx={{ fontFamily: MONO_FONT }}>
            {row.accountNumber || '—'}
          </Typography>
        )
      },
      {
        field: 'category',
        headerName: 'Kategoriya',
        width: 180,
        renderCell: ({ row }) => (
          <Chip
            size="small"
            label={POSTAL_CATEGORY_LABELS[row.category] || row.category}
            color={row.category === 'DEBT_WARNING' ? 'warning' : 'default'}
            variant="outlined"
          />
        )
      },
      {
        field: 'channel',
        headerName: 'Kanal',
        width: 145,
        renderCell: ({ row }) => <Typography variant="body2">{POSTAL_CHANNEL_LABELS[row.channel] || row.channel}</Typography>
      },
      {
        field: 'status',
        headerName: 'Holati',
        width: 150,
        renderCell: ({ row }) => {
          const meta = POSTAL_STATUS_META[row.status] || POSTAL_STATUS_META.DRAFT;
          return <Chip size="small" label={meta.label} color={meta.color} variant={row.status === 'DELIVERED' ? 'filled' : 'outlined'} />;
        }
      },
      {
        field: 'dates',
        headerName: 'Yuborildi / Yetkazildi',
        width: 150,
        sortable: false,
        renderCell: ({ row }) => (
          <Stack sx={{ justifyContent: 'center', height: '100%' }}>
            <Typography variant="caption" sx={{ fontFamily: MONO_FONT }}>
              {row.sentAt ? dayjs(row.sentAt).format('DD.MM.YYYY') : dayjs(row.createdAt).format('DD.MM.YYYY')}
            </Typography>
            {row.deliveredAt && (
              <Typography variant="caption" color="success.main" sx={{ fontFamily: MONO_FONT, fontSize: '0.68rem' }}>
                ✓ {dayjs(row.deliveredAt).format('DD.MM.YYYY')}
              </Typography>
            )}
          </Stack>
        )
      },
      {
        field: 'actions',
        headerName: 'Amallar',
        width: 245,
        sortable: false,
        filterable: false,
        renderCell: ({ row }) => (
          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
            <Button
              size="small"
              variant="outlined"
              startIcon={<EditIcon fontSize="small" />}
              onClick={() => setEditingDispatch(row)}
              sx={{ textTransform: 'none', fontSize: '0.75rem', px: 1 }}
            >
              Status / Chek
            </Button>

            {row.category === 'DEBT_WARNING' && (
              <Tooltip title="Sud sessiyasiga (CourtSession) bog‘lash">
                <IconButton size="small" color="primary" onClick={() => setLinkingDispatch(row)}>
                  <LinkIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}

            {row.documentUrl && (
              <Tooltip title="Xat hujjatini ochish">
                <IconButton size="small" color="info" onClick={() => openStoredDocument(row.documentUrl!, `xat_${row.letterNumber}.pdf`)}>
                  <DocIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}

            {row.deliveryReceiptUrl && (
              <Tooltip title="Yetkazilganlik chekini ochish">
                <IconButton
                  size="small"
                  color="success"
                  onClick={() => openStoredDocument(row.deliveryReceiptUrl!, `chek_${row.letterNumber}.pdf`)}
                >
                  <ReceiptIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
          </Stack>
        )
      }
    ],
    []
  );

  return (
    <MainCard
      border
      title={
        <Box>
          <Typography variant="h3" sx={{ fontWeight: 700, letterSpacing: '-0.015em' }}>
            Umumiy pochta jo‘natmalari (PostalDispatch)
          </Typography>
          <Typography variant="caption" color="text.secondary">
            An’anaviy va gibrid pochta reestri: ogohlantirish xatlari, sud xabarnomalari, shartnomalar va yetkazilganlik cheklari
          </Typography>
        </Box>
      }
      secondary={
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Tooltip title="Yangilash">
            <IconButton onClick={handleRefresh} size="small">
              <RefreshIcon fontSize="small" />
            </IconButton>
          </Tooltip>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => {
              setInitialSessionParams({});
              setCreateOpen(true);
            }}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            Yangi jo‘natma yaratish
          </Button>
        </Stack>
      }
    >
      <Stack spacing={2}>
        {/* Filterlar */}
        <Grid container spacing={1.5} sx={{ alignItems: 'center' }}>
          <Grid size={{ xs: 12, sm: 3 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Kanal (channel)"
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
            >
              <MenuItem value="">Barcha kanallar</MenuItem>
              {POSTAL_CHANNELS.map((ch) => (
                <MenuItem key={ch} value={ch}>
                  {POSTAL_CHANNEL_LABELS[ch]}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 3 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Kategoriya (category)"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <MenuItem value="">Barcha kategoriyalar</MenuItem>
              {POSTAL_CATEGORIES.map((cat) => (
                <MenuItem key={cat} value={cat}>
                  {POSTAL_CATEGORY_LABELS[cat]}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 3 }}>
            <TextField
              select
              fullWidth
              size="small"
              label="Holati (status)"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <MenuItem value="">Barcha holatlar</MenuItem>
              {POSTAL_STATUSES.map((st) => (
                <MenuItem key={st} value={st}>
                  {POSTAL_STATUS_META[st].label}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 3 }}>
            <TextField
              fullWidth
              size="small"
              label="Hisob raqami bo‘yicha"
              placeholder="Masalan: 1144007001"
              value={accountNumberFilter}
              onChange={(e) => setAccountNumberFilter(e.target.value)}
              slotProps={{ input: { sx: { fontFamily: MONO_FONT } } }}
            />
          </Grid>
        </Grid>

        {/* Jadval */}
        <Box sx={{ width: '100%', minHeight: 470 }}>
          <DataGrid
            {...dataGridProps}
            columns={columns}
            rowHeight={58}
            disableRowSelectionOnClick
            pageSizeOptions={[10, 20, 50]}
            sx={{
              borderRadius: 2,
              borderColor: 'divider',
              '& .MuiDataGrid-columnHeaders': {
                bgcolor: theme.palette.mode === 'dark' ? alpha(theme.palette.common.white, 0.03) : alpha(theme.palette.primary.main, 0.03),
                fontWeight: 700
              }
            }}
          />
        </Box>
      </Stack>

      <CreatePostalDispatchModal
        open={createOpen}
        initialSessionParams={initialSessionParams}
        onClose={() => setCreateOpen(false)}
        onCreated={handleRefresh}
      />

      <UpdatePostalDispatchModal dispatch={editingDispatch} onClose={() => setEditingDispatch(null)} onUpdated={handleRefresh} />

      <LinkDispatchToCourtModal dispatch={linkingDispatch} onClose={() => setLinkingDispatch(null)} onLinked={handleRefresh} />
    </MainCard>
  );
}
