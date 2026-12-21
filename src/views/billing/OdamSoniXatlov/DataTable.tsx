import React, { useEffect, useState } from 'react';
import { DataGrid, GridToolbarContainer, useGridApiRef } from '@mui/x-data-grid';
import { Chip, FormControl, IconButton, InputLabel, MenuItem, Select, Toolbar, Tooltip, useMediaQuery, useTheme } from '@mui/material';
import FilterListOutlinedIcon from '@mui/icons-material/FilterListOutlined';

import useOdamSoniXatlovStore from './odamSoniXatlovStore'; // Store importi
import api from 'utils/api';
import XatlovActionsToolbar from './XatlovActionsToolbar';
import { lotinga } from 'helpers/lotinKiril';
import MobileDataCardList from 'ui-component/MobileDataCardList';

function XatlovTable() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const apiRef = useGridApiRef();
  const [mahallaOptions, setMahallaOptions] = useState([]);
  const [statusOptions, setStatusOptions] = useState(['yangi', 'xujjat yaratilgan']);

  // Store'dan kerakli qiymatlar va actionlarni olish
  const { rows, total, pagination, ui, fetchRows, updatePagination } = useOdamSoniXatlovStore();

  // 1. Ma'lumotlarni yuklash (Fetch)
  useEffect(() => {
    fetchRows();
  }, [pagination.page, pagination.limit, pagination.filter, ui.refreshToggle]);

  // 2. Mahalla variantlarini yuklash
  useEffect(() => {
    api.get('/yashovchi-soni-xatlov/mahallas').then(({ data }) => {
      const options = data.data.map((mfy: any) => ({
        mahallaId: mfy.mahallaId,
        mahallaName: lotinga(mfy.mahallaName)
      }));
      setMahallaOptions(options);
    });
  }, [ui.refreshToggle]);

  // Filter o'zgarganda store'ni yangilash
  const handleChangeFilterModel = (newModel: any) => {
    if (!newModel.items[0] || !newModel.items[0].value) {
      updatePagination({ filter: {}, page: 1 });
      return;
    }

    const { field, value } = newModel.items[0];
    let filterQuery = {};

    switch (field) {
      case 'status':
        filterQuery = {
          document_id: value === 'yangi' ? { $exists: false } : { $exists: true }
        };
        break;
      case 'mahallaId':
        filterQuery = { mahallaId: value };
        break;
      default:
        filterQuery = {};
    }

    updatePagination({ filter: filterQuery, page: 1 });
  };

  const columns = [
    { field: 'id', headerName: '№', width: 60, filterable: false },
    { field: 'accountNumber', headerName: 'Hisob raqam', width: 130, filterable: false },
    { field: 'fio', headerName: 'F.I.O', width: 200, filterable: false },
    { field: 'currentInhabitantCount', headerName: 'Joriy soni', width: 120, filterable: false },
    { field: 'YASHOVCHILAR', headerName: 'Aniqlandi', width: 100, filterable: false },
    {
      field: 'mahallaId',
      headerName: 'Manzil',
      width: 180,
      renderCell: (params: any) => params.value?.mahallaName || '',
      filterOperators: [
        {
          label: 'Mahalla',
          value: 'mahallaFilter',
          InputComponent: ({ item, applyValue }: any) => (
            <FormControl variant="standard" fullWidth>
              <InputLabel>Mahalla</InputLabel>
              <Select value={item.value || ''} onChange={(e) => applyValue({ ...item, value: e.target.value })}>
                <MenuItem value="">
                  <em>Barchasi</em>
                </MenuItem>
                {mahallaOptions.map((opt: any) => (
                  <MenuItem key={opt.mahallaId} value={opt.mahallaId}>
                    {opt.mahallaName}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          ),
          getApplyFilterFn: (filterItem: any) => {
            if (!filterItem.value) return null;
            return (params: any) => params.mahallaId === filterItem.value;
          }
        }
      ]
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 150,
      filterOperators: [
        {
          label: 'Saralash',
          value: 'statusFilter',
          InputComponent: ({ item, applyValue }: any) => (
            <FormControl variant="standard" fullWidth>
              <InputLabel>Status</InputLabel>
              <Select value={item.value || ''} onChange={(e) => applyValue({ ...item, value: e.target.value })}>
                <MenuItem value="">
                  <em>Barchasi</em>
                </MenuItem>
                {statusOptions.map((opt) => (
                  <MenuItem key={opt} value={opt}>
                    {opt}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          ),
          getApplyFilterFn: (filterItem: any) => {
            if (!filterItem.value) return null;
            return (params: any) => params === filterItem.value;
          }
        }
      ]
    }
  ];

  return (
    <div style={{ height: isMobile ? 'auto' : '80vh', width: '100%' }}>
      <Toolbar sx={{ flexWrap: 'wrap', gap: 1, px: { xs: 0.5, sm: 2 } }}>
        <XatlovActionsToolbar />
        {!isMobile && (
          <Tooltip title="Filtrlash paneli">
            <IconButton onClick={() => apiRef.current?.showFilterPanel()} color="primary">
              <FilterListOutlinedIcon />
            </IconButton>
          </Tooltip>
        )}
      </Toolbar>
      {isMobile ? (
        <MobileDataCardList
          rows={rows}
          loading={ui.loading}
          renderTitle={(row: any) => row.fio || '-'}
          renderSubtitle={(row: any) => `№ ${row.id ?? '-'} • ${row.accountNumber || '-'}`}
          renderBadge={(row: any) => (
            <Chip
              label={row.status || '-'}
              size="small"
              color={row.status === 'yangi' ? 'warning' : 'success'}
              sx={{ fontWeight: 600 }}
            />
          )}
          getFields={(row: any) => [
            { label: 'Joriy soni', value: row.currentInhabitantCount ?? '-' },
            { label: 'Aniqlandi', value: row.YASHOVCHILAR ?? '-' },
            { label: 'Manzil', value: row.mahallaId?.mahallaName || '-', fullWidth: true }
          ]}
          pagination={{
            page: Math.max(0, pagination.page - 1),
            pageSize: pagination.limit,
            total,
            onPageChange: (newPage) => updatePagination({ page: newPage + 1 }),
            onPageSizeChange: (newSize) => updatePagination({ page: 1, limit: newSize })
          }}
        />
      ) : (
        <DataGrid
          rows={rows}
          columns={columns}
          rowCount={total}
          loading={ui.loading}
          paginationMode="server"
          filterMode="server"
          sortingMode="server"
          paginationModel={{
            page: pagination.page - 1,
            pageSize: pagination.limit
          }}
          onPaginationModelChange={(model) => {
            updatePagination({
              page: model.page + 1,
              limit: model.pageSize
            });
          }}
          onFilterModelChange={handleChangeFilterModel}
          apiRef={apiRef}
          sx={{
            '& .MuiDataGrid-filterFormOperatorInput': { display: 'none' },
            border: 'none',
            backgroundColor: 'background.paper'
          }}
          disableColumnMenu
          disableColumnSorting
        />
      )}
    </div>
  );
}

export default XatlovTable;
