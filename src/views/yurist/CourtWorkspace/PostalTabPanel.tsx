import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, Chip, Grid, IconButton, MenuItem, Stack, TextField, Tooltip, Typography } from '@mui/material';
import {
  Add as AddIcon,
  DescriptionOutlined as DocIcon,
  EditOutlined as EditIcon,
  Link as LinkIcon,
  LocalPostOfficeOutlined as EmptyMailIcon,
  ReceiptLongOutlined as ReceiptIcon,
  RefreshOutlined as RefreshIcon
} from '@mui/icons-material';
import dayjs from 'dayjs';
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
import { CreatePostalDispatchModal, LinkDispatchToCourtModal, UpdatePostalDispatchModal } from '../PostalDispatches/PostalModals';
import CleanDataTable, { CleanColumn } from './CleanDataTable';
import type { OpenPostalIntent } from './types';

interface PostalTabPanelProps {
  openIntent?: OpenPostalIntent | null;
  onConsumeIntent?: () => void;
  onCountChange?: (count: number) => void;
}

export default function PostalTabPanel({ openIntent, onConsumeIntent, onCountChange }: PostalTabPanelProps) {
  const [channelFilter, setChannelFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [accountNumberFilter, setAccountNumberFilter] = useState('');

  const [rows, setRows] = useState<PostalDispatchItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [loading, setLoading] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const [createOpen, setCreateOpen] = useState(false);
  const [initialSessionParams, setInitialSessionParams] = useState<OpenPostalIntent>({});
  const [editingDispatch, setEditingDispatch] = useState<PostalDispatchItem | null>(null);
  const [linkingDispatch, setLinkingDispatch] = useState<PostalDispatchItem | null>(null);
  const onCountChangeRef = useRef(onCountChange);
  onCountChangeRef.current = onCountChange;

  useEffect(() => {
    if (openIntent?.sessionId || openIntent?.accountNumber) {
      setInitialSessionParams(openIntent);
      if (openIntent.accountNumber) setAccountNumberFilter(openIntent.accountNumber);
      setCreateOpen(true);
      onConsumeIntent?.();
    }
  }, [openIntent, onConsumeIntent]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listPostalDispatchesApi({
        page: page + 1,
        limit: rowsPerPage,
        ...(channelFilter && { channel: channelFilter }),
        ...(categoryFilter && { category: categoryFilter }),
        ...(statusFilter && { status: statusFilter }),
        ...(accountNumberFilter.trim() && { accountNumber: accountNumberFilter.trim() })
      });
      setRows(res.data || []);
      const count = res.meta?.total ?? 0;
      setTotal(count);
      if (!channelFilter && !categoryFilter && !statusFilter && !accountNumberFilter.trim()) {
        onCountChangeRef.current?.(count);
      }
    } catch {
      setRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, rowsPerPage, channelFilter, categoryFilter, statusFilter, accountNumberFilter]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshTick]);

  const handleRefresh = () => setRefreshTick((t) => t + 1);

  const columns = useMemo<CleanColumn<PostalDispatchItem>[]>(
    () => [
      {
        id: 'letterNumber',
        label: 'Xat raqami / Treking',
        minWidth: 185,
        render: (row) => (
          <Stack spacing={0.25}>
            <Typography variant="body2" sx={{ fontFamily: MONO_FONT, fontWeight: 700, color: 'primary.main' }}>
              {row.letterNumber}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontFamily: MONO_FONT }}>
              {row.trackingNumber || 'Treking kiritilmagan'}
            </Typography>
          </Stack>
        )
      },
      {
        id: 'recipient',
        label: 'Qabul qiluvchi va manzil',
        minWidth: 230,
        render: (row) => (
          <Stack spacing={0.25}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {row.recipientName}
            </Typography>
            <Tooltip title={row.recipientAddress}>
              <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 290, display: 'block' }}>
                {row.recipientAddress}
              </Typography>
            </Tooltip>
          </Stack>
        )
      },
      {
        id: 'accountNumber',
        label: 'Hisob raqami',
        minWidth: 125,
        render: (row) => (
          <Typography variant="caption" sx={{ fontFamily: MONO_FONT }}>
            {row.accountNumber || '—'}
          </Typography>
        )
      },
      {
        id: 'category',
        label: 'Turi',
        minWidth: 170,
        render: (row) => (
          <Chip
            size="small"
            label={POSTAL_CATEGORY_LABELS[row.category] || row.category}
            color={row.category === 'DEBT_WARNING' ? 'warning' : 'default'}
            variant="outlined"
          />
        )
      },
      {
        id: 'channel',
        label: 'Kanal',
        minWidth: 135,
        render: (row) => (
          <Typography variant="body2" color="text.secondary">
            {POSTAL_CHANNEL_LABELS[row.channel] || row.channel}
          </Typography>
        )
      },
      {
        id: 'status',
        label: 'Holati',
        minWidth: 140,
        render: (row) => {
          const meta = POSTAL_STATUS_META[row.status] || POSTAL_STATUS_META.DRAFT;
          return <Chip size="small" label={meta.label} color={meta.color} variant={row.status === 'DELIVERED' ? 'filled' : 'outlined'} />;
        }
      },
      {
        id: 'dates',
        label: 'Sana',
        minWidth: 115,
        render: (row) => (
          <Stack spacing={0.2}>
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
        id: 'actions',
        label: 'Amallar',
        align: 'right',
        minWidth: 230,
        render: (row) => (
          <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'flex-end', alignItems: 'center' }}>
            <Button
              size="small"
              variant="outlined"
              startIcon={<EditIcon fontSize="small" />}
              onClick={() => setEditingDispatch(row)}
              sx={{ textTransform: 'none', fontSize: '0.76rem', px: 1.1, whiteSpace: 'nowrap' }}
            >
              Status / Chek
            </Button>

            {row.category === 'DEBT_WARNING' && (
              <Tooltip title="Sud sessiyasiga bog‘lash">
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
    <Stack spacing={2.5}>
      {/* Boshqaruv va filtrlar */}
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="body2" color="text.secondary">
          Ogohlantirish xatlari, sud xabarnomalari, shartnomalar va yetkazilganlik cheklarining yagona reestri
        </Typography>

        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Tooltip title="Ro‘yxatni yangilash">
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
            sx={{ textTransform: 'none', fontWeight: 600, whiteSpace: 'nowrap' }}
          >
            Yangi jo‘natma
          </Button>
        </Stack>
      </Stack>

      <Grid container spacing={1.5}>
        <Grid size={{ xs: 12, sm: 3 }}>
          <TextField
            select
            fullWidth
            size="small"
            label="Yuborish kanali"
            value={channelFilter}
            onChange={(e) => {
              setChannelFilter(e.target.value);
              setPage(0);
            }}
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
            label="Jo‘natma turi"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(0);
            }}
          >
            <MenuItem value="">Barcha turlar</MenuItem>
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
            label="Holati"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(0);
            }}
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
            label="Hisob raqami"
            placeholder="Masalan: 1144007001"
            value={accountNumberFilter}
            onChange={(e) => {
              setAccountNumberFilter(e.target.value);
              setPage(0);
            }}
            slotProps={{ input: { sx: { fontFamily: MONO_FONT } } }}
          />
        </Grid>
      </Grid>

      <CleanDataTable
        columns={columns}
        rows={rows}
        loading={loading}
        total={total}
        page={page}
        rowsPerPage={rowsPerPage}
        onPageChange={setPage}
        onRowsPerPageChange={setRowsPerPage}
        emptyIcon={<EmptyMailIcon />}
        emptyTitle="Hozircha pochta jo‘natmalari yo‘q"
        emptyDescription="Qarzdorlik ogohlantirishi, sud xabarnomasi yoki umumiy xat yuborish uchun yangi jo‘natma yarating."
        emptyActionLabel="+ Yangi jo‘natma"
        onEmptyAction={() => {
          setInitialSessionParams({});
          setCreateOpen(true);
        }}
      />

      <CreatePostalDispatchModal
        open={createOpen}
        initialSessionParams={initialSessionParams}
        onClose={() => setCreateOpen(false)}
        onCreated={handleRefresh}
      />
      <UpdatePostalDispatchModal dispatch={editingDispatch} onClose={() => setEditingDispatch(null)} onUpdated={handleRefresh} />
      <LinkDispatchToCourtModal dispatch={linkingDispatch} onClose={() => setLinkingDispatch(null)} onLinked={handleRefresh} />
    </Stack>
  );
}
