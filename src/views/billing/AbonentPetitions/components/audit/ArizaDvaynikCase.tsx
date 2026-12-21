import React from 'react';
import {
  Card,
  Chip,
  Grid,
  Paper,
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

interface ArizaDvaynikCaseProps {
  ariza: any;
  isActEntered: boolean;
  isConfirmed: boolean;
  isCancelled: boolean;
  aktAmount: number;
  getActStatusLabel: (status?: string, fallback?: string) => string;
  onOpenAbonentActs: (licshet?: string, ownerName?: string) => void;
  onOpenActDetail: (title: string, actId?: number | string | null, cachedData?: any) => void;
}

export const ArizaDvaynikCase: React.FC<ArizaDvaynikCaseProps> = ({
  ariza,
  isActEntered,
  isConfirmed,
  isCancelled,
  aktAmount,
  getActStatusLabel,
  onOpenAbonentActs,
  onOpenActDetail
}) => {
  const theme = useTheme();

  const relatedActs = ariza?.relatedActsInfo || {};
  const mainActId = ariza.akt_id || ariza.aktInfo?.id;
  const mainActData = (mainActId && relatedActs[String(mainActId)]) || ariza.aktInfo;
  const mainActStatus =
    mainActData?.actStatus || ariza.actStatus || (isCancelled ? 'CANCELLED' : isConfirmed ? 'CONFIRMED' : isActEntered ? 'NEW' : undefined);

  const transferIds: number[] = Array.isArray(ariza.moneyTransferActIds)
    ? ariza.moneyTransferActIds
    : ariza.transfer_akt_id
      ? [Number(ariza.transfer_akt_id)]
      : [];
  const transferActsData = transferIds.map((id) => relatedActs[String(id)] || null);
  const transferStatuses = transferActsData.map((d) => d?.actStatus).filter(Boolean) as string[];
  const transferAggregatedStatus = (() => {
    if (!ariza.shouldBeMoneyTransfer && transferIds.length === 0) return 'NOT_REQUIRED';
    if (
      transferStatuses.some((s) =>
        ['CANCELLED', 'CONFIRMED_CANCELLED', 'WARNED_CANCELLED', 'CANCELED', 'REJECTED', 'MISSING'].includes(String(s).toUpperCase())
      )
    ) {
      return 'CANCELLED';
    }
    if (transferStatuses.length > 0 && transferStatuses.every((s) => ['CONFIRMED', 'APPROVED'].includes(String(s).toUpperCase()))) {
      return 'CONFIRMED';
    }
    if (transferIds.length > 0 || (ariza.shouldBeMoneyTransfer && isActEntered)) return 'NEW';
    if (isCancelled) return 'CANCELLED';
    return undefined;
  })();

  const renderStatusMark = (status?: string) => {
    if (status === 'NOT_REQUIRED') {
      return (
        <Typography variant="caption" color="text.secondary">
          —
        </Typography>
      );
    }
    const s = String(status || '').toUpperCase();
    if (s === 'CONFIRMED' || s === 'APPROVED') {
      return (
        <Tooltip title="Tasdiqlangan">
          <Typography component="span" sx={{ fontSize: '14px', fontWeight: 700, letterSpacing: 1 }}>
            ✅✅
          </Typography>
        </Tooltip>
      );
    }
    if (['CANCELLED', 'CONFIRMED_CANCELLED', 'WARNED_CANCELLED', 'CANCELED', 'REJECTED', 'MISSING'].includes(s)) {
      return (
        <Tooltip title={s === 'MISSING' ? 'Billingda topilmadi' : 'Bekor qilingan'}>
          <Typography component="span" sx={{ fontSize: '14px', fontWeight: 700 }}>
            ❌
          </Typography>
        </Tooltip>
      );
    }
    if (['NEW', 'WARNED', 'CORRECTED'].includes(s)) {
      return (
        <Tooltip title="Akt kiritilgan (tasdiqlanishi kutilmoqda)">
          <Typography component="span" sx={{ fontSize: '14px', fontWeight: 700 }}>
            ✅
          </Typography>
        </Tooltip>
      );
    }
    return (
      <Typography variant="caption" color="text.secondary">
        ⏳
      </Typography>
    );
  };

  const renderStatusChip = (status?: string, defaultEnteredLabel?: string) => {
    if (status === 'NOT_REQUIRED') {
      return <Chip label="Talab etilmaydi" size="small" variant="outlined" sx={{ height: 20, fontSize: '11px' }} />;
    }
    const s = String(status || '').toUpperCase();
    const label = getActStatusLabel(s, defaultEnteredLabel || 'Kutilmoqda');
    if (s === 'CONFIRMED' || s === 'APPROVED') {
      return <Chip label={label} size="small" color="success" sx={{ height: 20, fontSize: '11px', fontWeight: 700 }} />;
    }
    if (['CANCELLED', 'CONFIRMED_CANCELLED', 'WARNED_CANCELLED', 'CANCELED', 'REJECTED', 'MISSING'].includes(s)) {
      return <Chip label={label} size="small" color="error" sx={{ height: 20, fontSize: '11px', fontWeight: 700 }} />;
    }
    if (s === 'WARNED') {
      return <Chip label={label} size="small" color="warning" sx={{ height: 20, fontSize: '11px', fontWeight: 700 }} />;
    }
    if (s === 'NEW' || s === 'CORRECTED' || s === 'ACCEPTED') {
      return <Chip label={label} size="small" color="primary" sx={{ height: 20, fontSize: '11px', fontWeight: 700 }} />;
    }
    return <Chip label="Kutilmoqda" size="small" color="default" sx={{ height: 20, fontSize: '11px', fontWeight: 600 }} />;
  };

  return (
    <>
      <Card elevation={0} sx={{ p: 2, borderRadius: 2.5, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
        <Typography variant="h4" sx={{ fontWeight: 800, mb: 1.5 }}>
          Dvaynik: Qoladigan va O‘chadigan hisob raqamlar
        </Typography>

        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Paper
              elevation={0}
              sx={{
                p: 2,
                borderRadius: 2,
                border: '1.5px solid',
                borderColor: 'success.main',
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(34, 197, 94, 0.08)' : '#f0fdf4'
              }}
            >
              <Stack spacing={1}>
                <Chip label="Qoladigan asosiy hisob raqam" size="small" color="success" sx={{ fontWeight: 800, width: 'fit-content' }} />
                <Tooltip title="Ushbu hisob raqamining tizimdagi barcha aktlarini ko‘rish">
                  <Typography
                    variant="h3"
                    onClick={() => onOpenAbonentActs(ariza.licshet, ariza.fullName || ariza.fio)}
                    sx={{
                      fontWeight: 800,
                      fontFamily: 'monospace',
                      color: 'success.dark',
                      cursor: 'pointer',
                      textDecoration: 'underline',
                      textUnderlineOffset: 4,
                      width: 'fit-content',
                      '&:hover': { opacity: 0.8 }
                    }}
                  >
                    {ariza.licshet}
                  </Typography>
                </Tooltip>
                <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                  {ariza.fullName || ariza.fio || '—'}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Manzil: {ariza.address || ariza.mahalla || '—'}
                </Typography>
                <Typography variant="caption" sx={{ fontWeight: 600 }}>
                  Yashovchilar: {ariza.current_prescribed_cnt ?? '—'} kishi
                </Typography>
              </Stack>
            </Paper>
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <Paper
              elevation={0}
              sx={{
                p: 2,
                borderRadius: 2,
                border: '1.5px solid',
                borderColor: 'error.main',
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(239, 68, 68, 0.08)' : '#fef2f2'
              }}
            >
              <Stack spacing={1}>
                <Chip label="O‘chadigan / Bekor bo‘luvchi hisob" size="small" color="error" sx={{ fontWeight: 800, width: 'fit-content' }} />
                {ariza.ikkilamchi_licshet ? (
                  <Tooltip title="Ushbu hisob raqamining tizimdagi barcha aktlarini ko‘rish">
                    <Typography
                      variant="h3"
                      onClick={() => onOpenAbonentActs(ariza.ikkilamchi_licshet, ariza.ikkilamchi_fio || ariza.ikkilamchi_fullName)}
                      sx={{
                        fontWeight: 800,
                        fontFamily: 'monospace',
                        color: 'error.dark',
                        cursor: 'pointer',
                        textDecoration: 'underline',
                        textUnderlineOffset: 4,
                        width: 'fit-content',
                        '&:hover': { opacity: 0.8 }
                      }}
                    >
                      {ariza.ikkilamchi_licshet}
                    </Typography>
                  </Tooltip>
                ) : (
                  <Typography variant="h3" sx={{ fontWeight: 800, fontFamily: 'monospace', color: 'error.dark' }}>
                    —
                  </Typography>
                )}
                <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                  {ariza.ikkilamchi_fio || ariza.ikkilamchi_fullName || '—'}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Manzil: {ariza.ikkilamchi_manzil || '—'}
                </Typography>
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'error.main' }}>
                  Holati: {isActEntered ? 'Shartnoma bekor qilingan va balans 0 ga keltirilgan' : 'Shartnoma bekor qilinishi kutilmoqda'}
                </Typography>
              </Stack>
            </Paper>
          </Grid>
        </Grid>
      </Card>

      <Card elevation={0} sx={{ p: 2, borderRadius: 2.5, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.5, flexWrap: 'wrap' }}>
          <Typography variant="h4" sx={{ fontWeight: 800 }}>
            {isActEntered
              ? 'Dvaynik bo‘yicha rasmiylashtirilgan aktlar (1-2 ta akt)'
              : 'Dvaynik bo‘yicha kutilayotgan / rejalashtirilgan aktlar (1-2 ta akt)'}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Ma‘lumotni ko‘rish uchun qator ustiga bosing
          </Typography>
        </Stack>

        <TableContainer component={Paper} elevation={0} variant="outlined" sx={{ borderRadius: 2 }}>
          <Table size="small">
            <TableHead sx={{ bgcolor: theme.palette.mode === 'dark' ? 'action.hover' : 'grey.100' }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700 }}>Akt maqsadi / Turi</TableCell>
                <TableCell sx={{ fontWeight: 700 }}>Akt ID raqami</TableCell>
                <TableCell sx={{ fontWeight: 700, textAlign: 'right' }}>Akt summasi</TableCell>
                <TableCell sx={{ fontWeight: 700, textAlign: 'center' }}>Tasdiq</TableCell>
                <TableCell sx={{ fontWeight: 700, textAlign: 'center' }}>Holati</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <TableRow
                hover
                onClick={() => onOpenActDetail('1. Asosiy ikkilamchi kod dalolatnomasi', mainActId, mainActData)}
                sx={{ cursor: mainActId || mainActData ? 'pointer' : 'default' }}
              >
                <TableCell sx={{ fontWeight: 600 }}>1. Asosiy ikkilamchi kod dalolatnomasi</TableCell>
                <TableCell
                  sx={{
                    fontFamily: 'monospace',
                    fontWeight: 700,
                    color: mainActId ? 'primary.main' : 'text.secondary',
                    textDecoration: mainActId ? 'underline' : 'none'
                  }}
                >
                  {mainActId ? `#${mainActId}` : isActEntered ? 'Mavjud emas' : 'Kiritilmagan'}
                </TableCell>
                <TableCell sx={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700 }}>
                  {(mainActData?.amount ?? aktAmount) ? `${Number(mainActData?.amount ?? aktAmount).toLocaleString()} so'm` : "0 so'm"}
                </TableCell>
                <TableCell sx={{ textAlign: 'center' }}>{renderStatusMark(mainActStatus)}</TableCell>
                <TableCell sx={{ textAlign: 'center' }}>{renderStatusChip(mainActStatus, 'Akt kiritilgan')}</TableCell>
              </TableRow>

              <TableRow
                hover
                onClick={() => {
                  if (transferIds.length > 0) {
                    onOpenActDetail('2. Qoldiq mablag‘ni asosiy hisobga o‘tkazish', transferIds[0], transferActsData[0]);
                  }
                }}
                sx={{ cursor: transferIds.length > 0 ? 'pointer' : 'default' }}
              >
                <TableCell sx={{ fontWeight: 600 }}>2. Qoldiq mablag‘ni asosiy hisobga o‘tkazish</TableCell>
                <TableCell sx={{ fontFamily: 'monospace' }}>
                  {transferIds.length > 0 ? (
                    <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', gap: 0.5 }}>
                      {transferIds.map((tId, tIdx) => {
                        const tInfo = relatedActs[String(tId)];
                        const tStat = String(tInfo?.actStatus || '').toUpperCase();
                        const tCancelled = ['CANCELLED', 'CONFIRMED_CANCELLED', 'WARNED_CANCELLED', 'CANCELED', 'REJECTED', 'MISSING'].includes(
                          tStat
                        );
                        const tConfirmed = tStat === 'CONFIRMED' || tStat === 'APPROVED';
                        return (
                          <Chip
                            key={tId}
                            label={`#${tId} ${tCancelled ? '❌' : tConfirmed ? '✅✅' : tStat ? '✅' : ''}`}
                            size="small"
                            color={tCancelled ? 'error' : tConfirmed ? 'success' : 'primary'}
                            variant="outlined"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenActDetail(`2. Pul ko‘chirish akti (${tIdx === 0 ? 'Yechish' : 'Tushirish'})`, tId, tInfo);
                            }}
                            sx={{ height: 22, fontFamily: 'monospace', fontWeight: 700, cursor: 'pointer' }}
                          />
                        );
                      })}
                    </Stack>
                  ) : ariza.shouldBeMoneyTransfer ? (
                    isActEntered ? (
                      'Kiritilgan'
                    ) : (
                      'Kutilmoqda'
                    )
                  ) : (
                    'Talab etilmadi'
                  )}
                </TableCell>
                <TableCell sx={{ textAlign: 'right', fontFamily: 'monospace' }}>
                  {transferActsData[0]?.amount !== undefined
                    ? `${Number(transferActsData[0].amount).toLocaleString()} so'm`
                    : ariza.shouldBeMoneyTransfer
                      ? `${aktAmount.toLocaleString()} so'm`
                      : '—'}
                </TableCell>
                <TableCell sx={{ textAlign: 'center' }}>{renderStatusMark(transferAggregatedStatus)}</TableCell>
                <TableCell sx={{ textAlign: 'center' }}>{renderStatusChip(transferAggregatedStatus, 'O‘tkazildi')}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </>
  );
};
