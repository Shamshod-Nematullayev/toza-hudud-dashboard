import { Button, FormControl, Grid, InputLabel, MenuItem, Select, TextField } from '@mui/material';
import { Dispatch, SetStateAction, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from 'utils/api';
import { QarzdorFilters } from '.';

interface MahallaItem {
  id: number | string;
  name: string;
}

interface SideBarProps {
  filters: QarzdorFilters;
  setFilters: Dispatch<SetStateAction<QarzdorFilters>>;
  setRefreshState: Dispatch<SetStateAction<boolean>>;
}

function SideBar({ filters, setFilters, setRefreshState }: SideBarProps) {
  const { t } = useTranslation();
  const [mahallas, setMahallas] = useState<MahallaItem[]>([]);
  const handleReset = () => {
    setFilters({ balanceFrom: 50000, balanceTo: '', sudAkt: '', warning: '', mahalla: '' });
    setRefreshState((state) => !state);
  };
  const handleRefresh = () => setRefreshState((state) => !state);
  useEffect(() => {
    api.get<{ data: MahallaItem[] }>('/billing/get-all-active-mfy').then(({ data }) => setMahallas(data.data));
  }, []);
  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, md: 6 }}>
        <TextField
          label={t('tableHeaders.debitorFrom')}
          value={filters.balanceFrom}
          type="number"
          InputProps={{ inputProps: { step: 50000 } }}
          onChange={(e) => setFilters({ ...filters, balanceFrom: e.target.value })}
        />
      </Grid>
      <Grid size={{ xs: 12, md: 6 }}>
        <TextField
          label={t('tableHeaders.debitorTo')}
          value={filters.balanceTo}
          type="number"
          InputProps={{ inputProps: { step: 50000 } }}
          onChange={(e) => setFilters({ ...filters, balanceTo: e.target.value })}
        />
      </Grid>
      <Grid size={{ xs: 12 }}>
        <FormControl fullWidth>
          <InputLabel id="mfy">{t('tableHeaders.mfy')}</InputLabel>
          <Select
            labelId="mfy"
            value={filters.mahallaId ?? ''}
            onChange={(e) => setFilters({ ...filters, mahallaId: e.target.value })}
            label={t('tableHeaders.mfy')}
          >
            <MenuItem value={''}>{t('all')}</MenuItem>
            {mahallas.map((mfy) => (
              <MenuItem key={mfy.id} value={mfy.id}>
                {mfy.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Grid>
      <Grid size={{ xs: 12 }}>
        <FormControl fullWidth>
          <InputLabel id="sudAkt">{t('tableHeaders.sudAkt')}</InputLabel>
          <Select
            labelId="sudAkt"
            value={filters.sudAkt}
            onChange={(e) => setFilters({ ...filters, sudAkt: e.target.value })}
            label={t('tableHeaders.sudAkt')}
          >
            <MenuItem value={''}>{t('all')}</MenuItem>
            <MenuItem value={'true'}>{t("qarzdorAbonentlarPage.Sudga o'tgan")}</MenuItem>
            <MenuItem value={'false'}>{t("qarzdorAbonentlarPage.Sudga o'tmagan")}</MenuItem>
          </Select>
        </FormControl>
      </Grid>
      <Grid size={{ xs: 12 }}>
        <FormControl fullWidth>
          <InputLabel id="warning">{t('tableHeaders.warning')}</InputLabel>
          <Select
            labelId="warning"
            value={filters.warning}
            onChange={(e) => setFilters({ ...filters, warning: e.target.value })}
            label={t('tableHeaders.warning')}
          >
            <MenuItem value={''}>{t('all')}</MenuItem>
            <MenuItem value={'true'}>{t('qarzdorAbonentlarPage.Ogohlantirilgan')}</MenuItem>
            <MenuItem value={'false'}>{t('qarzdorAbonentlarPage.Ogohlantirilmagan')}</MenuItem>
          </Select>
        </FormControl>
      </Grid>
      <Grid size={{ xs: 6 }}>
        <Button color="info" variant="outlined" fullWidth onClick={handleReset}>
          {t('buttons.clear')}
        </Button>
      </Grid>
      <Grid size={{ xs: 6 }}>
        <Button variant="contained" fullWidth onClick={handleRefresh}>
          {t('buttons.refresh')}
        </Button>
      </Grid>
    </Grid>
  );
}

export default SideBar;
