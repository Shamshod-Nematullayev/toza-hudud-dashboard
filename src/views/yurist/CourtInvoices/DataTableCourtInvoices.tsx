import { Chip, useMediaQuery, useTheme } from '@mui/material';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import { t } from 'i18next';
import { Dispatch, SetStateAction } from 'react';
import { IRow } from '.';
import { getCourtInvoices } from 'services/getCourtInvoices';
import { FetchData, useServerDataGrid } from 'hooks/useServerDataGrid';
import MobileDataCardList from 'ui-component/MobileDataCardList';

function DataTableCourtInvoices({
  status,
  checked,
  setChecked
}: {
  rows: IRow[];
  setRows: Dispatch<SetStateAction<IRow[]>>;
  checked: string[];
  setChecked: Dispatch<SetStateAction<string[]>>;
  loaderState: boolean;
  status: 'All' | 'CREATED' | 'PAID';
}) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const columns: GridColDef[] = [
    { field: 'id', headerName: 'ID', width: 50, sortable: false },
    { field: 'number', headerName: t('documentNumber'), flex: 1 },
    { field: 'amount', headerName: t('recalculator.sum'), type: 'number' },
    { field: 'mustPayAmount', headerName: t('tableHeaders.mustPayAmount'), type: 'number' },
    {
      field: 'issued',
      headerName: t('tableHeaders.createdDate'),
      type: 'date',
      valueGetter: (params) => new Date(params)
    },
    { field: 'overdue', headerName: t('tableHeaders.expiresDate'), type: 'date', valueGetter: (params) => new Date(params) },
    { field: 'invoiceStatus', headerName: t('tableHeaders.status') },
    { field: 'court', headerName: t('tableHeaders.court'), flex: 1 },
    { field: 'payer', headerName: t('tableHeaders.payer'), flex: 1 },
    { field: 'forAccount', headerName: t('tableHeaders.forAccount'), flex: 1 }
  ];

  const fetchFunc: FetchData = async ({ page, limit, sortField, sortDirection, filters }) => {
    const res = await getCourtInvoices({
      page,
      limit,
      invoiceStatus: (filters?.status === 'All' ? undefined : filters?.status) as 'CREATED' | 'PAID' | undefined,
      sortField: sortField as any,
      sortDirection
    });

    return {
      data: res.invoices.map((i: any) => ({
        ...i,
        issued: new Date(i.issued),
        amount: i.amount / 100,
        mustPayAmount: i.mustPayAmount / 100
      })),
      meta: res.meta
    };
  };

  const { dataGridProps, rows } = useServerDataGrid(fetchFunc, [], 15, { status });
  const paginationModel = dataGridProps.paginationModel ?? { page: 0, pageSize: 15 };

  const formatDate = (value: unknown) => {
    if (!value) return '-';
    const d = new Date(value as string | number | Date);
    return Number.isNaN(d.getTime()) ? '-' : d.toLocaleDateString('uz-UZ');
  };

  const handleToggleSelect = (id: string | number) => {
    const strId = String(id);
    setChecked((prev) => (prev.includes(strId) ? prev.filter((item) => item !== strId) : [...prev, strId]));
  };

  if (isMobile) {
    return (
      <MobileDataCardList
        rows={rows as any[]}
        loading={Boolean(dataGridProps.loading)}
        selectable
        selectedIds={checked}
        onToggleSelect={(id) => handleToggleSelect(id)}
        renderTitle={(row: any) => row.number || `#${row.id}`}
        renderSubtitle={(row: any) => row.payer || '-'}
        renderBadge={(row: any) => (
          <Chip
            label={row.invoiceStatus || '-'}
            size="small"
            color={row.invoiceStatus === 'PAID' ? 'success' : 'warning'}
            sx={{ fontWeight: 600 }}
          />
        )}
        getFields={(row: any) => [
          {
            label: t('recalculator.sum'),
            value: row.amount != null ? `${Number(row.amount).toLocaleString('uz-UZ')} so‘m` : '-'
          },
          {
            label: t('tableHeaders.mustPayAmount'),
            value: row.mustPayAmount != null ? `${Number(row.mustPayAmount).toLocaleString('uz-UZ')} so‘m` : '-'
          },
          { label: t('tableHeaders.createdDate'), value: formatDate(row.issued) },
          { label: t('tableHeaders.expiresDate'), value: formatDate(row.overdue) },
          { label: t('tableHeaders.court'), value: row.court || '-', fullWidth: true },
          { label: t('tableHeaders.forAccount'), value: row.forAccount || '-', fullWidth: true }
        ]}
        pagination={{
          page: paginationModel.page,
          pageSize: paginationModel.pageSize,
          total: dataGridProps.rowCount ?? 0,
          pageSizeOptions: [15, 30, 50, 100],
          onPageChange: (newPage) => dataGridProps.onPaginationModelChange?.({ ...paginationModel, page: newPage }, {} as any),
          onPageSizeChange: (newSize) => dataGridProps.onPaginationModelChange?.({ page: 0, pageSize: newSize }, {} as any)
        }}
      />
    );
  }

  return (
    <div style={{ height: 'calc(100vh - 200px)', width: '100%' }}>
      <DataGrid
        {...dataGridProps}
        columns={columns}
        rows={rows}
        checkboxSelection
        pageSizeOptions={[15, 30, 50, 100]}
        onRowSelectionModelChange={(rowSelectionModel: any) => setChecked(Array.from(rowSelectionModel).map((id: any) => id.toString()))}
      />
    </div>
  );
}

export default DataTableCourtInvoices;
