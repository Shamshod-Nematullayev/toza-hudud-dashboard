import React from 'react';
import { alpha, Box, Card, Chip, IconButton, Paper, Skeleton, Stack, TablePagination, Typography, useTheme } from '@mui/material';
import { EditOutlined, ElectricBoltOutlined, PhoneAndroidOutlined, VisibilityOutlined } from '@mui/icons-material';
import { fmtMoney, OperationalQueue, QUEUE_CFG, SUBSTATUS_MAP } from '../constants';
import { DebitorStatus, HET_ACCOUNT_CFG, HetAccountStatus, PHONE_CFG, PhoneStatus, STATUS_CFG } from '../types';

interface DebitorMobileListProps {
  loading: boolean;
  rows: any[];
  rowCount: number;
  currentPage: number;
  currentPageSize: number;
  onShow: (id: string) => void;
  onPaginationModelChange?: (model: { page: number; pageSize: number }, details: any) => void;
}

export default function DebitorMobileList({
  loading,
  rows,
  rowCount,
  currentPage,
  currentPageSize,
  onShow,
  onPaginationModelChange
}: DebitorMobileListProps) {
  const theme = useTheme();

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
      {loading ? (
        Array.from({ length: 5 }).map((_, idx) => <Skeleton key={idx} variant="rounded" height={148} sx={{ borderRadius: 2.5 }} />)
      ) : !rows || rows.length === 0 ? (
        <Card
          elevation={0}
          sx={{
            p: 4,
            textAlign: 'center',
            borderRadius: 2.5,
            bgcolor: 'background.paper',
            border: '1px solid',
            borderColor: 'divider'
          }}
        >
          <Typography variant="subtitle1" sx={{ fontWeight: 600, color: 'text.secondary' }}>
            Debitorlar topilmadi
          </Typography>
          <Typography variant="caption" color="text.disabled" sx={{ display: 'block', mt: 0.5 }}>
            Qidiruv so&apos;zini yoki filtrlarni o&apos;zgartirib ko&apos;ring
          </Typography>
        </Card>
      ) : (
        <Stack spacing={1.25}>
          {rows.map((row, idx) => {
            const orderNum = currentPage * currentPageSize + idx + 1;
            const hetStatus = row.hetAccountStatus || 'new';
            const hetCfg = HET_ACCOUNT_CFG[hetStatus as HetAccountStatus] || HET_ACCOUNT_CFG.new;
            const pStatus = row.phoneStatus || 'new';
            const phoneCfg = PHONE_CFG[pStatus as PhoneStatus] || PHONE_CFG.new;
            const qKey = row.operationalQueue as OperationalQueue;
            const qCfg = qKey && QUEUE_CFG[qKey] ? QUEUE_CFG[qKey] : null;
            const sKey = row.status as DebitorStatus;
            const sCfg = STATUS_CFG[sKey] || STATUS_CFG.data_needs_attention;
            const subLabel = row.subStatus ? SUBSTATUS_MAP[row.subStatus] || row.subStatus : null;

            return (
              <Card
                key={row._id}
                elevation={0}
                onClick={() => onShow(row._id)}
                sx={{
                  p: 1.5,
                  borderRadius: 2.5,
                  bgcolor: 'background.paper',
                  border: '1px solid',
                  borderColor: 'divider',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  '&:active': { transform: 'scale(0.995)', borderColor: 'primary.main' }
                }}
              >
                <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', justifyContent: 'space-between', mb: 1 }}>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', mb: 0.25 }}>
                      <Chip
                        size="small"
                        label={`#${orderNum}`}
                        sx={{
                          height: 18,
                          fontSize: 10,
                          fontWeight: 700,
                          bgcolor: alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.2 : 0.1),
                          color: 'primary.main'
                        }}
                      />
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: 11 }}>
                        Hisob: <strong style={{ color: theme.palette.text.primary }}>{row.accountNumber || '-'}</strong>
                      </Typography>
                    </Stack>
                    <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'text.primary', lineHeight: 1.25, wordBreak: 'break-word' }}>
                      {row.fullName}
                    </Typography>
                  </Box>

                  <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
                    <Typography variant="subtitle2" sx={{ fontWeight: 800, color: 'error.main', lineHeight: 1.2 }}>
                      {fmtMoney(row.debtAmount)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: 10.5, display: 'block', mt: 0.2 }}>
                      {row.debtMonths > 0 ? `${row.debtMonths} oylik qarz` : 'Yangi'}
                    </Typography>
                  </Box>
                </Stack>

                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 1,
                    p: 1,
                    mb: 1,
                    borderRadius: 2,
                    bgcolor: alpha(theme.palette.text.primary, theme.palette.mode === 'dark' ? 0.04 : 0.025),
                    border: '1px solid',
                    borderColor: 'divider'
                  }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Stack direction="row" spacing={0.4} sx={{ alignItems: 'center', mb: 0.3 }}>
                      <ElectricBoltOutlined sx={{ fontSize: 13, color: 'warning.main' }} />
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: 10.5 }}>
                        Elektr (ETK):
                      </Typography>
                    </Stack>
                    <Typography variant="body2" sx={{ fontWeight: 700, fontFamily: 'monospace', fontSize: 12, mb: 0.4 }} noWrap>
                      {row.accountNumberEtk || '-'}
                    </Typography>
                    <Chip
                      label={hetCfg.label}
                      size="small"
                      color={hetCfg.color as any}
                      variant="outlined"
                      sx={{ height: 18, fontSize: 9.5, maxWidth: '100%' }}
                    />
                  </Box>

                  <Box sx={{ minWidth: 0, borderLeft: '1px solid', borderColor: 'divider', pl: 1 }}>
                    <Stack direction="row" spacing={0.4} sx={{ alignItems: 'center', mb: 0.3 }}>
                      <PhoneAndroidOutlined sx={{ fontSize: 13, color: 'info.main' }} />
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: 10.5 }}>
                        Telefon:
                      </Typography>
                    </Stack>
                    <Typography variant="body2" sx={{ fontWeight: 700, fontSize: 12, mb: 0.4 }} noWrap>
                      {row.primaryPhone ? `+998 ${row.primaryPhone}` : "Raqam yo'q"}
                    </Typography>
                    <Chip
                      label={phoneCfg.label}
                      size="small"
                      color={phoneCfg.color as any}
                      variant="outlined"
                      sx={{ height: 18, fontSize: 9.5, maxWidth: '100%' }}
                    />
                  </Box>
                </Box>

                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                  <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', flexWrap: 'wrap', minWidth: 0, flex: 1 }}>
                    {qCfg ? (
                      <Chip label={qCfg.label} size="small" color={qCfg.color as any} sx={{ height: 20, fontSize: 10.5, fontWeight: 700 }} />
                    ) : (
                      <Chip label={sCfg.label} size="small" color={sCfg.color as any} variant="outlined" sx={{ height: 20, fontSize: 10.5 }} />
                    )}
                    {subLabel && (
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: 10.5 }}>
                        • {subLabel}
                      </Typography>
                    )}
                  </Stack>

                  <Stack direction="row" spacing={0.5} onClick={(e) => e.stopPropagation()} sx={{ flexShrink: 0 }}>
                    <IconButton size="small" onClick={() => onShow(row._id)} color="primary">
                      <VisibilityOutlined fontSize="small" />
                    </IconButton>
                    <IconButton size="small" onClick={() => onShow(row._id)}>
                      <EditOutlined fontSize="small" />
                    </IconButton>
                  </Stack>
                </Stack>
              </Card>
            );
          })}
        </Stack>
      )}

      <Paper
        elevation={0}
        sx={{
          borderRadius: 2,
          border: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
          overflow: 'hidden'
        }}
      >
        <TablePagination
          component="div"
          count={rowCount || 0}
          page={currentPage}
          rowsPerPage={currentPageSize}
          rowsPerPageOptions={[10, 25, 50, 100]}
          labelRowsPerPage="Qator:"
          onPageChange={(_, newPage) => {
            onPaginationModelChange?.({ page: newPage, pageSize: currentPageSize }, {} as any);
          }}
          onRowsPerPageChange={(e) => {
            const newSize = parseInt(e.target.value, 10);
            onPaginationModelChange?.({ page: 0, pageSize: newSize }, {} as any);
          }}
          sx={{
            '.MuiTablePagination-toolbar': { px: 1, minHeight: 44 },
            '.MuiTablePagination-selectLabel, .MuiTablePagination-displayedRows': { fontSize: 12 }
          }}
        />
      </Paper>
    </Box>
  );
}
