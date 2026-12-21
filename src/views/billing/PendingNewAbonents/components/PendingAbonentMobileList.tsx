import React from 'react';
import { Avatar, Box, Button, Chip, Divider, IconButton, Paper, Skeleton, Stack, Tooltip, Typography, useTheme } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { IconCheck, IconCopy, IconEye, IconPrinter, IconUser, IconUsers, IconX } from '@tabler/icons-react';
import { INewAbonentItem } from '../types';

export function AbonentStatusChip({ row, compact = false }: { row: INewAbonentItem; compact?: boolean }) {
  const sx = compact ? { height: 22, fontWeight: 700, fontSize: '0.7rem' } : { fontWeight: 700, minWidth: 85 };

  if (row.status === 'pending') {
    return <Chip label="Kutilmoqda" size="small" color="warning" variant={compact ? undefined : 'filled'} sx={sx} />;
  }
  if (row.status === 'document_created') {
    return (
      <Chip
        label={`Hujjat № ${row.document_number || ''}`}
        size="small"
        color="info"
        variant={compact ? undefined : 'filled'}
        sx={sx}
      />
    );
  }
  if (row.status === 'approved' || row.status === 'compaleted') {
    return <Chip label="Tasdiqlangan" size="small" color="success" variant={compact ? undefined : 'filled'} sx={sx} />;
  }
  if (row.status === 'rejected') {
    return <Chip label="Rad etilgan" size="small" color="error" variant={compact ? undefined : 'filled'} sx={sx} />;
  }
  return null;
}

interface PendingAbonentMobileListProps {
  loading: boolean;
  items: INewAbonentItem[];
  rowActionLoading: string | null;
  getFullName: (item: INewAbonentItem) => string;
  onCopy: (text?: string, label?: string) => void;
  onOpenReview: (item: INewAbonentItem) => void;
  onOpenPrint: (item: INewAbonentItem) => void;
  onApprove: (id: string) => void;
  onReject: (item: INewAbonentItem) => void;
}

export default function PendingAbonentMobileList({
  loading,
  items,
  rowActionLoading,
  getFullName,
  onCopy,
  onOpenReview,
  onOpenPrint,
  onApprove,
  onReject
}: PendingAbonentMobileListProps) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  return (
    <Box sx={{ display: { xs: 'block', md: 'none' }, p: { xs: 1, sm: 1.5 } }}>
      {loading ? (
        <Stack spacing={1.5}>
          {Array.from(new Array(4)).map((_, idx) => (
            <Paper key={idx} sx={{ p: 2, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 1.5 }}>
                <Skeleton variant="circular" width={40} height={40} />
                <Box sx={{ flex: 1 }}>
                  <Skeleton width="60%" height={20} />
                  <Skeleton width="40%" height={16} />
                </Box>
              </Stack>
              <Skeleton width="100%" height={40} sx={{ mb: 1 }} />
              <Skeleton width="80%" height={30} />
            </Paper>
          ))}
        </Stack>
      ) : items.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 2, border: '1px dashed', borderColor: 'divider' }}>
          <IconUser size={40} stroke={1.5} color={theme.palette.text.secondary} />
          <Typography variant="subtitle1" sx={{ fontWeight: 700, mt: 1, color: 'text.secondary' }}>
            So&apos;rovlar topilmadi
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.disabled', mt: 0.5, display: 'block' }}>
            Tanlangan parametrlar bo&apos;yicha hech qanday ariza mavjud emas
          </Typography>
        </Paper>
      ) : (
        <Stack spacing={1.5}>
          {items.map((row) => {
            const isRowPending = row.status === 'pending';
            const isRowDocCreated = row.status === 'document_created';
            const isCurrentRowLoading = rowActionLoading === row._id;
            const rowFullName = getFullName(row);

            return (
              <Paper
                key={row._id}
                elevation={0}
                sx={{
                  p: 1.5,
                  borderRadius: 2,
                  border: '1px solid',
                  borderColor: isRowPending ? alpha(theme.palette.warning.main, 0.4) : 'divider',
                  bgcolor: isDark
                    ? isRowPending || isRowDocCreated
                      ? alpha(theme.palette.background.paper, 0.9)
                      : alpha(theme.palette.background.default, 0.4)
                    : isRowPending || isRowDocCreated
                      ? 'background.paper'
                      : alpha(theme.palette.background.default, 0.5),
                  boxShadow: isRowPending ? `0 2px 8px ${alpha(theme.palette.warning.main, 0.1)}` : 'none'
                }}
              >
                <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', justifyContent: 'space-between', mb: 1 }}>
                  <Stack direction="row" spacing={1.2} sx={{ alignItems: 'center', minWidth: 0, flex: 1 }}>
                    <Avatar
                      src={row.citizen?.photo || undefined}
                      sx={{
                        width: 40,
                        height: 40,
                        bgcolor: isDark ? alpha(theme.palette.primary.main, 0.2) : '#e0f2fe',
                        color: theme.palette.primary.main,
                        fontWeight: 700,
                        fontSize: '0.9rem',
                        flexShrink: 0
                      }}
                    >
                      {rowFullName.charAt(0).toUpperCase()}
                    </Avatar>
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Typography
                        variant="subtitle2"
                        sx={{ fontWeight: 700, color: 'text.primary', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                      >
                        {rowFullName}
                      </Typography>
                      <Stack direction="row" spacing={0.6} sx={{ alignItems: 'center', mt: 0.2 }}>
                        <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                          PINFL: {row.citizen?.pnfl || '—'}
                        </Typography>
                        {row.citizen?.pnfl && (
                          <Tooltip title="Nusxalash">
                            <IconButton size="small" onClick={() => onCopy(row.citizen?.pnfl, 'PINFL')} sx={{ p: 0.2 }}>
                              <IconCopy size={12} />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Stack>
                    </Box>
                  </Stack>
                  <Box sx={{ flexShrink: 0 }}>
                    <AbonentStatusChip row={row} compact />
                  </Box>
                </Stack>

                <Divider sx={{ my: 1, borderColor: 'divider' }} />

                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, mb: 1 }}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: '0.68rem' }}>
                      Manzil
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: 600,
                        color: 'text.primary',
                        fontSize: '0.78rem',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      {row.mahallaName}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{
                        color: 'text.secondary',
                        display: 'block',
                        fontSize: '0.7rem',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      {row.streetName}
                    </Typography>
                  </Box>

                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: '0.68rem' }}>
                      Kadastr
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: 700,
                        color: 'text.primary',
                        fontSize: '0.78rem',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      {row.cadastr || 'Mavjud emas'}
                    </Typography>
                    {row.kadastr_baza_not_worked && (
                      <Chip
                        label="Baza ishlamagan"
                        size="small"
                        color="warning"
                        variant="outlined"
                        sx={{ height: 16, fontSize: '0.6rem', fontWeight: 700, mt: 0.2 }}
                      />
                    )}
                  </Box>
                </Box>

                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1.2 }}>
                  <Chip
                    icon={<IconUsers size={12} />}
                    label={`${row.inhabitant_cnt} nafar yashovchi`}
                    size="small"
                    sx={{
                      height: 22,
                      fontWeight: 700,
                      fontSize: '0.7rem',
                      bgcolor: isDark ? alpha(theme.palette.secondary.main, 0.2) : '#f3e8ff',
                      color: theme.palette.secondary.main
                    }}
                  />
                  <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.7rem' }}>
                    {row.inspector_name || 'Nazoratchi'} • {row.createdAt ? new Date(row.createdAt).toLocaleDateString('uz-UZ') : ''}
                  </Typography>
                </Stack>

                <Stack direction="row" spacing={1} sx={{ pt: 0.5, borderTop: '1px solid', borderColor: 'divider' }}>
                  <Button
                    size="small"
                    variant="outlined"
                    fullWidth
                    startIcon={<IconEye size={15} />}
                    onClick={() => onOpenReview(row)}
                    sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.75rem', py: 0.5 }}
                  >
                    Batafsil
                  </Button>

                  {(isRowPending || isRowDocCreated) && (
                    <>
                      <IconButton
                        size="small"
                        onClick={() => onOpenPrint(row)}
                        disabled={isCurrentRowLoading}
                        sx={{
                          border: '1px solid',
                          borderColor: theme.palette.divider,
                          color: 'info.main',
                          bgcolor: isDark ? alpha(theme.palette.info.main, 0.15) : '#f0f9ff'
                        }}
                      >
                        <IconPrinter size={16} />
                      </IconButton>

                      <Button
                        size="small"
                        variant="contained"
                        color="success"
                        fullWidth
                        startIcon={<IconCheck size={15} />}
                        onClick={() => onApprove(row._id)}
                        disabled={isCurrentRowLoading}
                        sx={{ textTransform: 'none', fontWeight: 700, fontSize: '0.75rem', py: 0.5 }}
                      >
                        Tasdiqlash
                      </Button>

                      <IconButton
                        size="small"
                        onClick={() => onReject(row)}
                        disabled={isCurrentRowLoading}
                        sx={{
                          border: '1px solid',
                          borderColor: theme.palette.divider,
                          color: 'error.main',
                          bgcolor: isDark ? alpha(theme.palette.error.main, 0.15) : '#fef2f2'
                        }}
                      >
                        <IconX size={16} />
                      </IconButton>
                    </>
                  )}
                </Stack>
              </Paper>
            );
          })}
        </Stack>
      )}
    </Box>
  );
}
