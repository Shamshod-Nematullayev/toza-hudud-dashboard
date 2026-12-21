import React from 'react';
import {
  Avatar,
  Box,
  Chip,
  IconButton,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
  useTheme
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { IconCheck, IconCopy, IconEye, IconMapPin, IconPrinter, IconUser, IconUsers, IconX } from '@tabler/icons-react';
import { INewAbonentItem } from '../types';
import { AbonentStatusChip } from './PendingAbonentMobileList';

interface PendingAbonentTableProps {
  loading: boolean;
  items: INewAbonentItem[];
  page: number;
  rowsPerPage: number;
  rowActionLoading: string | null;
  getFullName: (item: INewAbonentItem) => string;
  onCopy: (text?: string, label?: string) => void;
  onOpenReview: (item: INewAbonentItem) => void;
  onOpenPrint: (item: INewAbonentItem) => void;
  onApprove: (id: string) => void;
  onReject: (item: INewAbonentItem) => void;
}

export default function PendingAbonentTable({
  loading,
  items,
  page,
  rowsPerPage,
  rowActionLoading,
  getFullName,
  onCopy,
  onOpenReview,
  onOpenPrint,
  onApprove,
  onReject
}: PendingAbonentTableProps) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  return (
    <TableContainer sx={{ display: { xs: 'none', md: 'block' } }}>
      <Table sx={{ minWidth: 900 }}>
        <TableHead sx={{ bgcolor: isDark ? alpha(theme.palette.background.default, 0.6) : '#f8fafc' }}>
          <TableRow>
            <TableCell sx={{ fontWeight: 700, color: 'text.secondary', width: 60 }}>#</TableCell>
            <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Fuqaro (F.I.O / PINFL)</TableCell>
            <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Manzil (Mahalla, Ko&apos;cha)</TableCell>
            <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Kadastr raqami</TableCell>
            <TableCell sx={{ fontWeight: 700, color: 'text.secondary', textAlign: 'center' }}>Odam soni</TableCell>
            <TableCell sx={{ fontWeight: 700, color: 'text.secondary' }}>Nazoratchi / Sana</TableCell>
            <TableCell sx={{ fontWeight: 700, color: 'text.secondary', textAlign: 'center' }}>Holati</TableCell>
            <TableCell sx={{ fontWeight: 700, color: 'text.secondary', textAlign: 'right', pr: 3 }}>Amallar</TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {loading ? (
            Array.from(new Array(rowsPerPage)).map((_, idx) => (
              <TableRow key={idx}>
                <TableCell><Skeleton width={20} /></TableCell>
                <TableCell><Skeleton width={180} /><Skeleton width={120} /></TableCell>
                <TableCell><Skeleton width={140} /><Skeleton width={100} /></TableCell>
                <TableCell><Skeleton width={120} /></TableCell>
                <TableCell align="center"><Skeleton width={40} /></TableCell>
                <TableCell><Skeleton width={120} /><Skeleton width={80} /></TableCell>
                <TableCell align="center"><Skeleton width={80} /></TableCell>
                <TableCell align="right"><Skeleton width={100} /></TableCell>
              </TableRow>
            ))
          ) : items.length === 0 ? (
            <TableRow>
              <TableCell colSpan={8} sx={{ textAlign: 'center', py: 8 }}>
                <Box sx={{ color: 'text.secondary', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <IconUser size={48} stroke={1.5} />
                  <Typography variant="h4" sx={{ fontWeight: 700, mt: 1, color: 'text.secondary' }}>
                    So&apos;rovlar topilmadi
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'text.disabled', mt: 0.5 }}>
                    Tanlangan filtr yoki qidiruv bo&apos;yicha hech qanday ariza mavjud emas
                  </Typography>
                </Box>
              </TableCell>
            </TableRow>
          ) : (
            items.map((row, index) => {
              const isRowPending = row.status === 'pending';
              const isRowDocCreated = row.status === 'document_created';
              const isCurrentRowLoading = rowActionLoading === row._id;
              const rowFullName = getFullName(row);

              return (
                <TableRow
                  key={row._id}
                  hover
                  sx={{
                    '&:last-child td, &:last-child th': { border: 0 },
                    bgcolor: isDark
                      ? isRowPending || isRowDocCreated
                        ? alpha(theme.palette.background.paper, 0.9)
                        : alpha(theme.palette.background.default, 0.4)
                      : isRowPending || isRowDocCreated
                        ? 'background.paper'
                        : alpha(theme.palette.background.default, 0.5)
                  }}
                >
                  <TableCell sx={{ color: 'text.secondary', fontWeight: 600 }}>{page * rowsPerPage + index + 1}</TableCell>

                  <TableCell>
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                      <Avatar
                        src={row.citizen?.photo || undefined}
                        sx={{
                          width: 38,
                          height: 38,
                          bgcolor: isDark ? alpha(theme.palette.primary.main, 0.2) : '#e0f2fe',
                          color: theme.palette.primary.main,
                          fontWeight: 700,
                          fontSize: '0.875rem'
                        }}
                      >
                        {rowFullName.charAt(0).toUpperCase()}
                      </Avatar>
                      <Box>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                          {rowFullName}
                        </Typography>
                        <Stack direction="row" spacing={0.8} sx={{ alignItems: 'center', mt: 0.2 }}>
                          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600 }}>
                            PINFL: {row.citizen?.pnfl || '—'}
                          </Typography>
                          {row.citizen?.pnfl && (
                            <Tooltip title="PINFL nusxalash">
                              <IconButton size="small" onClick={() => onCopy(row.citizen?.pnfl, 'PINFL')} sx={{ p: 0.2 }}>
                                <IconCopy size={13} />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Stack>
                      </Box>
                    </Stack>
                  </TableCell>

                  <TableCell>
                    <Stack direction="row" spacing={0.6} sx={{ alignItems: 'center' }}>
                      <IconMapPin size={16} color={theme.palette.primary.main} />
                      <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                        {row.mahallaName}
                      </Typography>
                    </Stack>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', pl: 2.8 }}>
                      {row.streetName}
                    </Typography>
                  </TableCell>

                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                      {row.cadastr || 'Mavjud emas'}
                    </Typography>
                    {row.kadastr_baza_not_worked && (
                      <Chip
                        label="Baza ishlamagan"
                        size="small"
                        color="warning"
                        variant="outlined"
                        sx={{ height: 18, fontSize: '0.65rem', fontWeight: 700, mt: 0.3 }}
                      />
                    )}
                  </TableCell>

                  <TableCell align="center">
                    <Chip
                      icon={<IconUsers size={14} />}
                      label={`${row.inhabitant_cnt} ta`}
                      size="small"
                      sx={{
                        fontWeight: 700,
                        bgcolor: isDark ? alpha(theme.palette.secondary.main, 0.2) : '#f3e8ff',
                        color: theme.palette.secondary.main,
                        border: '1px solid',
                        borderColor: isDark ? alpha(theme.palette.secondary.main, 0.35) : '#e9d5ff'
                      }}
                    />
                  </TableCell>

                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
                      {row.inspector_name || row.nazoratchi_id || 'Noma’lum'}
                    </Typography>
                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                      {row.createdAt ? new Date(row.createdAt).toLocaleDateString('uz-UZ') : '-'}
                    </Typography>
                  </TableCell>

                  <TableCell align="center">
                    <AbonentStatusChip row={row} />
                  </TableCell>

                  <TableCell align="right" sx={{ pr: 3 }}>
                    <Stack direction="row" spacing={0.8} sx={{ justifyContent: 'flex-end', alignItems: 'center' }}>
                      <Tooltip title="Batafsil ko'rish">
                        <IconButton
                          size="small"
                          onClick={() => onOpenReview(row)}
                          sx={{
                            color: 'primary.main',
                            bgcolor: isDark ? alpha(theme.palette.primary.main, 0.15) : '#f0f9ff',
                            '&:hover': { bgcolor: isDark ? alpha(theme.palette.primary.main, 0.25) : '#e0f2fe' }
                          }}
                        >
                          <IconEye size={18} />
                        </IconButton>
                      </Tooltip>

                      {(isRowPending || isRowDocCreated) && (
                        <>
                          <Tooltip title={isRowDocCreated ? 'Hujjatni qayta chop etish' : 'Asoslantiruvchi hujjat chiqarish'}>
                            <span>
                              <IconButton
                                size="small"
                                onClick={() => onOpenPrint(row)}
                                disabled={isCurrentRowLoading}
                                sx={{
                                  color: 'info.main',
                                  bgcolor: isDark ? alpha(theme.palette.info.main, 0.15) : '#f0f9ff',
                                  '&:hover': { bgcolor: isDark ? alpha(theme.palette.info.main, 0.25) : '#e0f2fe' }
                                }}
                              >
                                <IconPrinter size={18} />
                              </IconButton>
                            </span>
                          </Tooltip>

                          <Tooltip title="Tezkor tasdiqlash va Abonent Ochish">
                            <span>
                              <IconButton
                                size="small"
                                onClick={() => onApprove(row._id)}
                                disabled={isCurrentRowLoading}
                                sx={{
                                  color: 'success.main',
                                  bgcolor: isDark ? alpha(theme.palette.success.main, 0.15) : '#f0fdf4',
                                  '&:hover': { bgcolor: isDark ? alpha(theme.palette.success.main, 0.25) : '#dcfce7' }
                                }}
                              >
                                <IconCheck size={18} />
                              </IconButton>
                            </span>
                          </Tooltip>

                          <Tooltip title="Rad etish">
                            <span>
                              <IconButton
                                size="small"
                                onClick={() => onReject(row)}
                                disabled={isCurrentRowLoading}
                                sx={{
                                  color: 'error.main',
                                  bgcolor: isDark ? alpha(theme.palette.error.main, 0.15) : '#fef2f2',
                                  '&:hover': { bgcolor: isDark ? alpha(theme.palette.error.main, 0.25) : '#fee2e2' }
                                }}
                              >
                                <IconX size={18} />
                              </IconButton>
                            </span>
                          </Tooltip>
                        </>
                      )}
                    </Stack>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
