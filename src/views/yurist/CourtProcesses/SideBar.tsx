import { Button, FormControl, Grid, InputLabel, MenuItem, Select, SelectChangeEvent, TextField, Typography } from '@mui/material';
import { DatePicker, LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs, { Dayjs } from 'dayjs';
import React, { useState } from 'react';
import useStore from './useStore';
import AccountNumberInput from 'ui-component/AccountNumberInput';

function SideBar() {
  const { setFilter } = useStore();
  const [actStatus, setActStatus] = useState<string | null>(null);
  const [pinfl, setPinfl] = useState<string>('');
  const [accountNumber, setAccountNumber] = useState<string>('');
  const [caseNumber, setCaseNumber] = useState<string>('');
  const [warningFromDate, setWarningFromDate] = useState<Dayjs | null>(null);
  const [warningToDate, setWarningToDate] = useState<Dayjs | null>(null);
  const [claimAmountFrom, setClaimAmountFrom] = useState<string | null>(null);
  const [claimAmountTo, setClaimAmountTo] = useState<string | null>(null);

  const handleClickClearButton = () => {
    setActStatus(null);
    setWarningFromDate(null);
    setWarningToDate(null);
    setClaimAmountFrom(null);
    setClaimAmountTo(null);
    setAccountNumber('');
    setPinfl('');
    setCaseNumber('');
    setFilter({});
  };
  const handleClickSeachButton = () => {
    setFilter({
      status: actStatus,
      account_number: accountNumber,
      warning_date_from: warningFromDate ? warningFromDate.toDate() : null,
      warning_date_to: warningToDate ? warningToDate.toDate() : null,
      claim_amount_from: claimAmountFrom,
      claim_amount_to: claimAmountTo,
      case_number: caseNumber,
      pinfl: pinfl
    });
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Grid container spacing={1}>
        <Grid size={{ xs: 6 }}>
          <FormControl fullWidth>
            <InputLabel id="ariza-type-label">Akt holati</InputLabel>
            <Select
              label="Ariza turi"
              labelId="ariza-type-label"
              value={actStatus ?? ''}
              onChange={(e: SelectChangeEvent<string>) => setActStatus(e.target.value)}
            >
              <MenuItem value="">Hammasi</MenuItem>
              <MenuItem value="yangi">Yangi</MenuItem>
              <MenuItem value="ariza_yaratildi">Ariza yaratilgan</MenuItem>
              <MenuItem value="ariza_imzolandi">Ariza imzolangan</MenuItem>
              <MenuItem value="sudga_ariza_berildi">Sudga yuborilgan</MenuItem>
              <MenuItem value="sud_qarori_chiqorildi">Sud qarori chiqarilgan</MenuItem>
              <MenuItem value="rad_etildi">Rad etilgan</MenuItem>
            </Select>
          </FormControl>
        </Grid>
        <Grid size={{ xs: 6 }}>
          <TextField label="Pinfl" value={pinfl} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPinfl(e.target.value)} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <AccountNumberInput label="Hisob raqam" setFunc={setAccountNumber} value={accountNumber} sx={{ width: '100%' }} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField
            label="Sud ish raqami"
            value={caseNumber}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCaseNumber(e.target.value)}
            fullWidth
          />
        </Grid>
        <Grid size={{ xs: 12 }}>
          <Typography variant="h5">Ogohlantirilgan vaqti</Typography>
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <DatePicker
            views={['year', 'month', 'day']}
            minDate={dayjs('2023-01-01')}
            maxDate={dayjs()}
            label="dan"
            value={warningFromDate}
            onChange={(e: Dayjs | null) => setWarningFromDate(e)}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <DatePicker
            views={['year', 'month', 'day']}
            minDate={dayjs('2023-01-01')}
            maxDate={dayjs()}
            label="gacha"
            value={warningToDate}
            onChange={(e: Dayjs | null) => setWarningToDate(e)}
          />
        </Grid>
        <Grid size={{ xs: 12 }}>
          <Typography variant="h5">Da&apos;vo summasi</Typography>
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField
            label="dan"
            type="number"
            value={claimAmountFrom ?? ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setClaimAmountFrom(e.target.value)}
            fullWidth
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField
            label="gacha"
            type="number"
            value={claimAmountTo ?? ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setClaimAmountTo(e.target.value)}
            fullWidth
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Button color="info" variant="outlined" onClick={handleClickClearButton} fullWidth>
            Tozalash
          </Button>
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Button color="primary" variant="contained" onClick={handleClickSeachButton} fullWidth>
            Qidirish
          </Button>
        </Grid>
      </Grid>
    </LocalizationProvider>
  );
}

export default SideBar;
