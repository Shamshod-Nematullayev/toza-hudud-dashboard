import { Grid } from '@mui/material';
import { useEffect, useState } from 'react';
import MainCard from 'ui-component/cards/MainCard';
import SideBar from './SideBar';
import DataTable from './DataTable';
import api from 'utils/api';

export interface QarzdorFilters {
  balanceFrom: number | string;
  balanceTo: number | string;
  sudAkt: string;
  warning: string;
  mahalla?: string;
  mahallaId?: string | number;
}

function QarzdorAbonentlar() {
  const [filters, setFilters] = useState<QarzdorFilters>({
    balanceFrom: 50000,
    balanceTo: '',
    sudAkt: '',
    warning: '',
    mahalla: ''
  });
  const [refreshState, setRefreshState] = useState<boolean>(false);
  const [lastUpdateDate, setLastUpdateDate] = useState<Date | null>(null);
  useEffect(() => {
    api.get<{ lastUpdateDate: string }>('/statistics/lastUpdateDateAbonentsSaldo').then((res) => {
      setLastUpdateDate(new Date(res.data.lastUpdateDate));
    });
  }, []);
  return (
    <MainCard>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 9 }}>
          <DataTable filters={filters} refreshState={refreshState} lastUpdateDate={lastUpdateDate} />
        </Grid>
        <Grid size={{ xs: 12, sm: 3 }}>
          <SideBar filters={filters} setFilters={setFilters} setRefreshState={setRefreshState} />
        </Grid>
      </Grid>
    </MainCard>
  );
}

export default QarzdorAbonentlar;
