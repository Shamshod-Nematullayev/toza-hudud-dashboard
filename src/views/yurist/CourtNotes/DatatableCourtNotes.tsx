import { confirmDialog } from 'ui-component/ConfirmDialog';
import { Chip, IconButton, Tooltip, useMediaQuery, useTheme } from '@mui/material';
import { DataGrid, GridColDef, GridDeleteIcon, GridPaginationModel, GridRowSelectionModel } from '@mui/x-data-grid';
import { useEffect, useState } from 'react';
import api from 'utils/api';
import useStore, { ICourtNoteRow } from './useStore';
import { toast } from 'react-toastify';
import useLoaderStore from 'store/loaderStore';
import MobileDataCardList from 'ui-component/MobileDataCardList';

function DatatableCourtNotes() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const { filters, selectedRows, setSelectedRows } = useStore();
  const [rows, setRows] = useState<ICourtNoteRow[]>([]);
  const [page, setPage] = useState<number>(1);
  const [totalRows, setTotalRows] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(30);
  const { setIsLoading } = useLoaderStore();
  // ===========EFFECTS=============
  useEffect(() => {
    api
      .get('/targets', {
        params: {
          page: page,
          limit: pageSize,
          status: 'yangi',
          ...filters
        }
      })
      .then(({ data }) => {
        setRows(data.data.map((row: Omit<ICourtNoteRow, 'id'>, i: number) => ({ id: i + 1, ...row })));
        setTotalRows(data.meta.total);
      });
  }, [page, pageSize, filters]);
  const handleClickDeleteButton = async (row: ICourtNoteRow) => {
    if (
      await confirmDialog({
        message: `Haqiqatdan ham ${row.fullName} (${row.accountNumber})ni bekor qilmoqchimisiz?`,
        confirmText: 'Ha, bekor qilish',
        color: 'warning'
      })
    ) {
      setIsLoading(true);
      try {
        await api.patch('/targets/cancel/' + row._id);
        setRows(
          rows.map((r) => {
            if (r.id === row.id) {
              return { ...r, status: 'bekor_qilingan' };
            } else {
              return r;
            }
          })
        );
        toast.success('Amaliyot bajarildi!');
      } catch (error) {
        console.error(error);
        toast.error('Xatolik yuz berdi!');
      } finally {
        setIsLoading(false);
      }
    }
  };
  const columns: GridColDef<ICourtNoteRow>[] = [
    {
      field: 'id',
      headerName: 'ID',
      width: 50
    },
    {
      field: 'fullName',
      headerName: 'F. I. O.',
      width: 200
    },
    {
      field: 'inspector_name',
      headerName: 'Nazoratchi',
      width: 200
    },
    {
      field: 'status',
      headerName: 'status'
    },
    {
      field: 'actions',
      headerName: 'Harakatlar',
      width: 100,
      renderCell: ({ row }) => (
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <IconButton onClick={() => handleClickDeleteButton(row)} sx={{ color: 'error.main' }}>
            <GridDeleteIcon />
          </IconButton>
        </div>
      ),
      filterable: false,
      editable: false
    }
  ];
  const handleToggleSelect = (row: ICourtNoteRow) => {
    const exists = selectedRows.some((r) => r.id === row.id);
    setSelectedRows(exists ? selectedRows.filter((r) => r.id !== row.id) : [...selectedRows, row]);
  };

  if (isMobile) {
    return (
      <MobileDataCardList
        rows={rows}
        selectable
        selectedIds={selectedRows.map((r) => r.id)}
        onToggleSelect={(_, row) => handleToggleSelect(row)}
        renderTitle={(row) => row.fullName || '-'}
        renderSubtitle={(row) => `№ ${row.id}${row.accountNumber ? ` • ${row.accountNumber}` : ''}`}
        renderBadge={(row) => (
          <Chip
            label={row.status || '-'}
            size="small"
            color={row.status === 'bekor_qilingan' ? 'error' : 'info'}
            sx={{ fontWeight: 600 }}
          />
        )}
        getFields={(row) => [{ label: 'Nazoratchi', value: row.inspector_name || '-', fullWidth: true }]}
        renderActions={(row) => (
          <Tooltip title="Bekor qilish">
            <IconButton size="small" onClick={() => handleClickDeleteButton(row)} sx={{ color: 'error.main' }}>
              <GridDeleteIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        )}
        pagination={{
          page: Math.max(0, page),
          pageSize,
          total: totalRows,
          pageSizeOptions: [15, 30, 50],
          onPageChange: (newPage) => setPage(newPage),
          onPageSizeChange: (newSize) => {
            setPage(0);
            setPageSize(newSize);
          }
        }}
      />
    );
  }

  return (
    <>
      <DataGrid
        columns={columns}
        rows={rows}
        checkboxSelection
        disableColumnSorting
        disableColumnMenu
        paginationMode="server"
        initialState={{ pagination: { paginationModel: { page: 0, pageSize } } }}
        rowCount={totalRows}
        onRowSelectionModelChange={(rowSelectionModel: GridRowSelectionModel) => {
          if (rowSelectionModel.type === 'exclude') {
            setSelectedRows(rows.filter((row) => !rowSelectionModel.ids.has(row.id)));
          } else {
            setSelectedRows(rows.filter((row) => rowSelectionModel.ids.has(row.id)));
          }
        }}
        onPaginationModelChange={(newPaginationModel: GridPaginationModel) => {
          setPage(newPaginationModel.page);
          setPageSize(newPaginationModel.pageSize);
        }}
      />
    </>
  );
}

export default DatatableCourtNotes;
