import { Grid, useMediaQuery, useTheme } from '@mui/material';
import { DataGrid, GridColDef, GridPaginationModel } from '@mui/x-data-grid';
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import useLoaderStore from 'store/loaderStore';
import api from 'utils/api';
import Toolbar from './Toolbar';
import { QarzdorFilters } from '.';
import MobileDataCardList from 'ui-component/MobileDataCardList';

interface DebitorAbonentRow {
  id: number | string;
  i: number;
  fio?: string;
  licshet?: string;
  mahalla_name?: string;
  ksaldo?: number;
  sudAkt?: {
    createdDate?: string;
  };
  warningLetter?: {
    createdDate?: string;
  };
  [key: string]: unknown;
}

interface DataTableProps {
  filters: QarzdorFilters;
  refreshState: boolean;
  lastUpdateDate: Date | null;
}

function DataTable({ filters, refreshState, lastUpdateDate }: DataTableProps) {
  const [rows, setRows] = useState<DebitorAbonentRow[]>([]);
  const [page, setPage] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(15);
  const [totalRows, setTotalRows] = useState<number>(0);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const { isLoading, setIsLoading } = useLoaderStore();
  const { t } = useTranslation();

  const columns: GridColDef<DebitorAbonentRow>[] = [
    { field: 'id', headerName: 'ID', width: 50, renderCell: (row) => row.row.i + 1 + page * pageSize },
    { field: 'fio', headerName: t('tableHeaders.fullName'), width: 200, flex: 1 },
    { field: 'licshet', headerName: t('tableHeaders.accountNumber'), width: 130 },
    { field: 'mahalla_name', headerName: t('tableHeaders.mfy'), width: 200 },
    { field: 'ksaldo', headerName: t('tableHeaders.debit'), width: 100, type: 'number' },
    {
      field: 'sudAktDate',
      headerName: t('tableHeaders.sudAkt'),
      width: 100,
      type: 'date',
      renderCell: (params) => {
        const dateStr = params.row.sudAkt?.createdDate;
        if (!dateStr) return '';
        const date = new Date(dateStr);
        const day = date.getDate().toString().padStart(2, '0');
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const year = date.getFullYear();
        return `${day}.${month}.${year}`;
      }
    },
    {
      field: 'Ogohlantish',
      headerName: t('tableHeaders.warning'),
      width: 100,
      type: 'date',
      renderCell: (params) => {
        const dateStr = params.row.warningLetter?.createdDate;
        if (!dateStr) return '';
        const date = new Date(dateStr);
        const day = date.getDate().toString().padStart(2, '0');
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const year = date.getFullYear();
        return `${day}.${month}.${year}`;
      }
    }
  ];

  useEffect(() => {
    setIsLoading(true);
    api
      .get<{ rows: Omit<DebitorAbonentRow, 'i'>[]; total: number }>('/court-service/debitor-abonents', {
        params: {
          page,
          size: pageSize,
          ...filters
        }
      })
      .then(({ data }) => {
        setRows(data.rows.map((row, i) => ({ ...row, i })));
        setTotalRows(data.total);
      })
      .finally(() => setIsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize, refreshState]);
  const handlePageChange = (newPage: number) => {
    setPage(newPage);
  };
  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize);
    setPage(0);
  };
  const handlePaginationChange = (model: GridPaginationModel) => {
    if (model.page !== page) handlePageChange(model.page);
    if (model.pageSize !== pageSize) handlePageSizeChange(model.pageSize);
  };
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}.${month}.${year}`;
  };

  return (
    <Grid container spacing={1}>
      <Grid size={{ xs: 12 }} sx={{ display: 'flex', justifyContent: 'flex-end' }}></Grid>
      <Grid size={{ xs: 12 }}>
        {isMobile ? (
          <>
            <Toolbar filters={filters} lastUpdateDate={lastUpdateDate} />
            <MobileDataCardList
              rows={rows}
              loading={isLoading}
              renderTitle={(row) => row.fio || '-'}
              renderSubtitle={(row) => `№ ${row.i + 1 + page * pageSize} • ${row.licshet || '-'}`}
              getFields={(row) => [
                {
                  label: t('tableHeaders.debit'),
                  value: row.ksaldo != null ? `${Number(row.ksaldo).toLocaleString('uz-UZ')} so‘m` : '-'
                },
                { label: t('tableHeaders.mfy'), value: row.mahalla_name || '-' },
                { label: t('tableHeaders.sudAkt'), value: formatDate(row.sudAkt?.createdDate) },
                { label: t('tableHeaders.warning'), value: formatDate(row.warningLetter?.createdDate) }
              ]}
              pagination={{
                page,
                pageSize,
                total: totalRows,
                pageSizeOptions: [15, 30, 50, 100],
                onPageChange: handlePageChange,
                onPageSizeChange: handlePageSizeChange
              }}
            />
          </>
        ) : (
          <DataGrid
            slots={{
              toolbar: () => <Toolbar filters={filters} lastUpdateDate={lastUpdateDate} />
            }}
            rows={rows}
            columns={columns}
            paginationMode="server"
            rowCount={totalRows}
            loading={isLoading}
            paginationModel={{ page, pageSize }}
            pageSizeOptions={[15, 30, 50, 100]}
            onPaginationModelChange={handlePaginationChange}
          />
        )}
      </Grid>
    </Grid>
  );
}

export default DataTable;
