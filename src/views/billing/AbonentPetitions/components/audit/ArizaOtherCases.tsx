import React from 'react';
import { Card, Chip, Grid, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';

interface ArizaOtherCasesProps {
  ariza: any;
  isMoneyTransfer: boolean;
  isResidentTransfer: boolean;
  isCancelContract: boolean;
  isActEntered: boolean;
  isCancelled: boolean;
  aktAmount: number;
  cleanComment: string | null;
}

export const ArizaOtherCases: React.FC<ArizaOtherCasesProps> = ({
  ariza,
  isMoneyTransfer,
  isResidentTransfer,
  isCancelContract,
  isActEntered,
  isCancelled,
  aktAmount,
  cleanComment
}) => {
  return (
    <>
      {isMoneyTransfer && (
        <Card elevation={0} sx={{ p: 2, borderRadius: 2.5, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
          <Typography variant="h4" sx={{ fontWeight: 800, mb: 1.5 }}>
            Mablag‘ ko‘chirish yo‘nalishi va aktlari
          </Typography>

          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Paper elevation={0} sx={{ p: 2, borderRadius: 2, border: '1px solid', borderColor: 'divider', bgcolor: 'action.hover' }}>
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                  Chiquvchi hisob raqam (Yechilgan):
                </Typography>
                <Typography variant="h3" sx={{ fontWeight: 800, fontFamily: 'monospace', color: 'error.main', my: 0.5 }}>
                  {ariza.licshet}
                </Typography>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  {ariza.fullName || ariza.fio}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 800, color: 'error.main', mt: 1 }}>
                  -{Math.abs(aktAmount).toLocaleString()} so&apos;m
                </Typography>
              </Paper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <Paper elevation={0} sx={{ p: 2, borderRadius: 2, border: '1px solid', borderColor: 'divider', bgcolor: 'action.hover' }}>
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                  Kiruvchi hisob raqam (Tushirilgan):
                </Typography>
                <Typography variant="h3" sx={{ fontWeight: 800, fontFamily: 'monospace', color: 'success.main', my: 0.5 }}>
                  {ariza.ikkilamchi_licshet || ariza.target_licshet || '—'}
                </Typography>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  {ariza.ikkilamchi_fio || ariza.target_fio || '—'}
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 800, color: 'success.main', mt: 1 }}>
                  +{Math.abs(aktAmount).toLocaleString()} so&apos;m
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1 }}>
            {isActEntered ? 'Mablag‘ o‘tkazish bo‘yicha rasmiylashtirilgan aktlar:' : 'Mablag‘ o‘tkazish bo‘yicha kutilayotgan aktlar:'}
          </Typography>
          <TableContainer component={Paper} elevation={0} variant="outlined" sx={{ borderRadius: 2 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Akt maqsadi</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Akt ID</TableCell>
                  <TableCell sx={{ fontWeight: 700, textAlign: 'right' }}>Summa</TableCell>
                  <TableCell sx={{ fontWeight: 700, textAlign: 'center' }}>Holat</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>Mablag‘ yechish akti (Debitor/Kreditor kamayishi)</TableCell>
                  <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700 }}>
                    {ariza.akt_id || ariza.aktInfo?.id ? `#${ariza.akt_id || ariza.aktInfo?.id}` : isActEntered ? '—' : 'Kiritilmagan'}
                  </TableCell>
                  <TableCell sx={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: 'error.main' }}>
                    -{Math.abs(aktAmount).toLocaleString()} so&apos;m
                  </TableCell>
                  <TableCell sx={{ textAlign: 'center' }}>
                    {isActEntered ? (
                      <Chip label="Bajarildi" size="small" color="success" sx={{ height: 20, fontSize: '11px', fontWeight: 700 }} />
                    ) : isCancelled ? (
                      <Chip label="Bekor qilingan" size="small" color="error" sx={{ height: 20, fontSize: '11px' }} />
                    ) : (
                      <Chip label="Kutilmoqda" size="small" color="warning" sx={{ height: 20, fontSize: '11px', fontWeight: 600 }} />
                    )}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>Mablag‘ni hisobga olish akti (Qabul qiluvchi abonentda)</TableCell>
                  <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700 }}>
                    {ariza.incoming_akt_id ? `#${ariza.incoming_akt_id}` : isActEntered ? 'Avtomatik' : 'Kutilmoqda'}
                  </TableCell>
                  <TableCell sx={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: 'success.main' }}>
                    +{Math.abs(aktAmount).toLocaleString()} so&apos;m
                  </TableCell>
                  <TableCell sx={{ textAlign: 'center' }}>
                    {isActEntered ? (
                      <Chip label="Bajarildi" size="small" color="success" sx={{ height: 20, fontSize: '11px', fontWeight: 700 }} />
                    ) : isCancelled ? (
                      <Chip label="Bekor qilingan" size="small" color="default" sx={{ height: 20, fontSize: '11px' }} />
                    ) : (
                      <Chip label="Kutilmoqda" size="small" color="default" sx={{ height: 20, fontSize: '11px', fontWeight: 600 }} />
                    )}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      {isResidentTransfer && (
        <Card elevation={0} sx={{ p: 2, borderRadius: 2.5, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
          <Typography variant="h4" sx={{ fontWeight: 800, mb: 1.5 }}>
            Yashovchini boshqa hisob raqamga ko‘chirish
          </Typography>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Paper elevation={0} sx={{ p: 2, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                  Chiquvchi abonent (Aholi kamayadi):
                </Typography>
                <Typography variant="h3" sx={{ fontWeight: 800, fontFamily: 'monospace', mt: 0.5 }}>
                  {ariza.licshet}
                </Typography>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  {ariza.fullName}
                </Typography>
                <Chip label={`-${ariza.next_prescribed_cnt ?? 1} kishi`} color="error" size="small" sx={{ mt: 1, fontWeight: 700 }} />
              </Paper>
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Paper elevation={0} sx={{ p: 2, borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
                <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                  Kiruvchi abonent (Aholi ko‘payadi):
                </Typography>
                <Typography variant="h3" sx={{ fontWeight: 800, fontFamily: 'monospace', mt: 0.5 }}>
                  {ariza.ikkilamchi_licshet || '—'}
                </Typography>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  {ariza.ikkilamchi_fio || '—'}
                </Typography>
                <Chip label={`+${ariza.next_prescribed_cnt ?? 1} kishi`} color="success" size="small" sx={{ mt: 1, fontWeight: 700 }} />
              </Paper>
            </Grid>
          </Grid>
        </Card>
      )}

      {isCancelContract && (
        <Card elevation={0} sx={{ p: 2, borderRadius: 2.5, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
          <Typography variant="h4" sx={{ fontWeight: 800, mb: 1.5 }}>
            Shartnomani bekor qilish
          </Typography>
          <Paper
            elevation={0}
            sx={{ p: 2, borderRadius: 2, border: '1.5px solid', borderColor: 'error.light', bgcolor: 'background.default' }}
          >
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.5 }}>
              Hisob raqami: <b>{ariza.licshet}</b> ({ariza.fullName})
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Bekor qilish asosi: {ariza.canceling_description || cleanComment || 'Ko‘rsatilmagan'}
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>
              Akt ID: {ariza.akt_id || ariza.aktInfo?.id ? `#${ariza.akt_id || ariza.aktInfo?.id}` : isActEntered ? '—' : 'Kiritilmagan'} ·
              Balans: {isActEntered ? "0 so'mga keltirildi" : "Bekor qilinganda 0 so'mga keltiriladi"} · Holati:{' '}
              {isCancelled ? 'Bekor qilingan' : isActEntered ? 'Shartnoma bekor qilingan' : 'Kutilmoqda'}
            </Typography>
          </Paper>
        </Card>
      )}
    </>
  );
};
