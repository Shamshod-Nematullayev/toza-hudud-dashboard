import React from 'react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography
} from '@mui/material';
import { CalculateOutlined, Clear, TableChartOutlined } from '@mui/icons-material';
import { DatePicker } from '@mui/x-date-pickers';
import { Dayjs } from 'dayjs';
import { CalculationAuditResult } from '../../utils/arizaAuditUtils';

interface ArizaCalculatorDialogsProps {
  calcOpen: boolean;
  onCloseCalc: () => void;
  calcStartMonth: Dayjs | null;
  onChangeStartMonth: (val: Dayjs | null) => void;
  calcEndMonth: Dayjs | null;
  onChangeEndMonth: (val: Dayjs | null) => void;
  calcInhabitants: number;
  onChangeInhabitants: (val: number) => void;
  calcResult: CalculationAuditResult | null;
  onRunCalculator: () => void;
  showTariffGuide: boolean;
  onOpenTariffGuide: () => void;
  onCloseTariffGuide: () => void;
}

export const ArizaCalculatorDialogs: React.FC<ArizaCalculatorDialogsProps> = ({
  calcOpen,
  onCloseCalc,
  calcStartMonth,
  onChangeStartMonth,
  calcEndMonth,
  onChangeEndMonth,
  calcInhabitants,
  onChangeInhabitants,
  calcResult,
  onRunCalculator,
  showTariffGuide,
  onOpenTariffGuide,
  onCloseTariffGuide
}) => {
  return (
    <>
      <Dialog open={calcOpen} onClose={onCloseCalc} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <CalculateOutlined color="primary" />
            <Typography variant="h4" sx={{ fontWeight: 800 }}>
              Qayta hisob-kitob tekshiruv kalkulyatori
            </Typography>
          </Stack>
          <IconButton size="small" onClick={onCloseCalc}>
            <Clear fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Typography variant="body2" color="text.secondary">
            Istagan davr va yashovchilar sonini kiritib, qonuniy tariflarga mosligini tekshiring:
          </Typography>

          <Grid container spacing={1.5}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <DatePicker
                views={['year', 'month']}
                format="MM.YYYY"
                label="Boshlanish oyi"
                value={calcStartMonth}
                onChange={onChangeStartMonth}
                slotProps={{ textField: { size: 'small', fullWidth: true } }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <DatePicker
                views={['year', 'month']}
                format="MM.YYYY"
                label="Tugash oyi"
                value={calcEndMonth}
                onChange={onChangeEndMonth}
                slotProps={{ textField: { size: 'small', fullWidth: true } }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                type="number"
                size="small"
                fullWidth
                label="Aholi soni (kishi)"
                value={calcInhabitants}
                onChange={(e) => onChangeInhabitants(Math.max(1, Number(e.target.value) || 1))}
              />
            </Grid>
          </Grid>

          <Button variant="contained" color="primary" onClick={onRunCalculator} sx={{ fontWeight: 700 }}>
            Hisoblash
          </Button>

          {calcResult && (
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, bgcolor: 'action.hover' }}>
              <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary' }}>
                Hisoblangan jami summa:
              </Typography>
              <Typography variant="h3" sx={{ fontWeight: 800, color: 'primary.main', my: 0.5 }}>
                {calcResult.total.toLocaleString()} so&apos;m
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Qamrab olingan oylar: {calcResult.monthsCount} ta oy · Yashovchilar: {calcResult.inhabitants} kishi
              </Typography>
            </Paper>
          )}

          <Button
            size="small"
            variant="text"
            startIcon={<TableChartOutlined />}
            onClick={onOpenTariffGuide}
            sx={{ textTransform: 'none', fontWeight: 600, alignSelf: 'flex-start' }}
          >
            Viloyat rasmiy tariflari ma‘lumotnomasi
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog open={showTariffGuide} onClose={onCloseTariffGuide} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 800 }}>Viloyat bo‘yicha rasmiy chiqindi tariflari ma‘lumotnomasi</DialogTitle>
        <DialogContent dividers>
          <TableContainer component={Paper} elevation={0} variant="outlined" sx={{ borderRadius: 2 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Davr</TableCell>
                  <TableCell sx={{ fontWeight: 700, textAlign: 'right' }}>1 kishi uchun tarif (oylik)</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>2020-yil va undan oldingi davrlar</TableCell>
                  <TableCell sx={{ textAlign: 'right', fontFamily: 'monospace' }}>2 000 so&apos;m</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>2021-yil — 2022-yil (31.12.2022 gacha)</TableCell>
                  <TableCell sx={{ textAlign: 'right', fontFamily: 'monospace' }}>2 600 so&apos;m</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>2023-yil (01.01.2023 — 31.12.2023)</TableCell>
                  <TableCell sx={{ textAlign: 'right', fontFamily: 'monospace' }}>3 500 so&apos;m</TableCell>
                </TableRow>
                <TableRow>
                  <TableCell sx={{ fontWeight: 600 }}>2024-yil — 2026-yil (joriy tarif)</TableCell>
                  <TableCell sx={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: 'primary.main' }}>
                    4 000 so&apos;m
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </TableContainer>
        </DialogContent>
      </Dialog>
    </>
  );
};
