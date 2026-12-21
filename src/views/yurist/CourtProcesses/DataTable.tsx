import type { Dispatch, SetStateAction } from 'react';
import { useEffect, useRef, useState } from 'react';
import { DataGrid, GridColDef, GridPaginationModel, GridRenderCellParams, GridRowSelectionModel } from '@mui/x-data-grid';
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import useStore, { CourtProcessRow, MalumotnomaData } from './useStore';
import { toast } from 'react-toastify';
import { useReactToPrint } from 'react-to-print';
import PrintSection from './PrintSection';
import api from 'utils/api';
import { Chip, IconButton, Tooltip, useMediaQuery, useTheme } from '@mui/material';
import { reactToPrintDefaultOptions } from 'store/constant';
import MobileDataCardList from 'ui-component/MobileDataCardList';

interface DataTableProps {
  setShowMalumotnomaModal: Dispatch<SetStateAction<boolean>>;
}

interface CourtCaseApiRow {
  _id: string;
  licshet: string;
  warningDate: string | Date;
  status: string;
  claimAmount: number;
}

interface CourtCaseListResponse {
  data: CourtCaseApiRow[];
  meta: {
    total: number;
  };
}

function DataTable({ setShowMalumotnomaModal }: DataTableProps) {
  const columns: GridColDef<CourtProcessRow>[] = [
    { field: 'id', headerName: 'ID', width: 70, filterable: false },
    { field: 'licshet', headerName: 'licshet', width: 120, filterable: false },
    { field: 'claimAmount', headerName: 'Davo summasi', width: 100, align: 'right', filterable: false },
    {
      field: 'warningDate',
      headerName: 'Ogohlantirilgan sanasi',
      width: 150,
      align: 'right',
      type: 'date',
      filterable: false
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 150
    },
    { field: 'bildirish_xati', headerName: 'Bildirgi', width: 150 },
    {
      field: 'actions',
      headerName: 'Harakatlar',
      width: 100,
      renderCell: (cell: GridRenderCellParams<CourtProcessRow>) => (
        <div style={{ display: 'flex' }}>
          <Tooltip title="Ma'lumotnoma chop etish">
            <IconButton onClick={() => handleClickMalumotnomaIcon(cell.row)}>
              <AssignmentTurnedInOutlinedIcon />
            </IconButton>
          </Tooltip>
        </div>
      ),
      filterable: false
    }
  ];

  // ================================|STATES|==================================================

  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const { selectedRows, setSelectedRows, rowsForPrint, setRowsForPrint, filter, setMalumotnomaData } = useStore();
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(50);
  const [rows, setRows] = useState<CourtProcessRow[]>([]);
  const [totalRows, setTotalRows] = useState<number>(0);

  // ================================|HANDLE FUNCTIONS|==================================================

  const handleClickMalumotnomaIcon = async (row: CourtProcessRow) => {
    try {
      // Bugungi kundagi qarzdorlikni tekshirish
      const saldo: number = (await api.get('/billing/get-abonent-data-by-licshet/' + row.licshet)).data.abonentData.balance.kSaldo;
      if (saldo > 0) {
        return toast.error("Ushbu abonentda bugungi kunda qarzdorlik mavjud, avval qarzdorlik to'lansin!");
      }
      // Ma'lumotnoma chiqarish
      const data: MalumotnomaData = (await api.get('/court-service/court-case-by-id/' + row._id)).data.data;
      setMalumotnomaData({ ...data, claimAmount: row.claimAmount, accountNumber: row.licshet });
      setShowMalumotnomaModal(true);
    } catch (error) {
      console.error(error);
      toast.error('Xatolik kuzatildi');
    }
  };

  const fetchData = async () => {
    try {
      const { data } = await api.get<CourtCaseListResponse>('/court-service/', {
        params: { page: page + 1, limit: pageSize, ...filter }
      });
      const mappedRows: CourtProcessRow[] = data.data.map((row, i) => ({
        id: i + 1,
        _id: row._id,
        licshet: row.licshet,
        warningDate: new Date(row.warningDate) || null,
        status: row.status,
        claimAmount: row.claimAmount
      }));
      setRows(mappedRows);
      setTotalRows(data.meta.total);
    } catch (error) {
      toast.error('Xatolik kuzatildi');
      console.error('Error fetching data:', error);
    }
  };

  const printContentRef = useRef<HTMLDivElement>(null);
  const printFunc = useReactToPrint({
    ...reactToPrintDefaultOptions,
    documentTitle: 'Printing',
    contentRef: printContentRef,
    onAfterPrint: () => setRowsForPrint([])
  });
  //   =================|EFFECTS| =================
  useEffect(() => {
    fetchData();
  }, [page, pageSize, filter]);

  useEffect(() => {
    if (rowsForPrint.length > 0) {
      printFunc();
      fetchData();
    }
  }, [rowsForPrint]);
  const handleToggleSelect = (row: CourtProcessRow) => {
    const exists = selectedRows.some((r) => r.id === row.id);
    setSelectedRows(exists ? selectedRows.filter((r) => r.id !== row.id) : [...selectedRows, row]);
  };

  return (
    <>
      {isMobile ? (
        <MobileDataCardList
          rows={rows}
          selectable
          selectedIds={selectedRows.map((r) => r.id)}
          onToggleSelect={(_, row) => handleToggleSelect(row)}
          renderTitle={(row) => row.licshet || '-'}
          renderSubtitle={(row) => `№ ${row.id}`}
          renderBadge={(row) => <Chip label={row.status || '-'} size="small" color="primary" variant="outlined" sx={{ fontWeight: 600 }} />}
          getFields={(row) => [
            {
              label: 'Davo summasi',
              value: row.claimAmount != null ? `${Number(row.claimAmount).toLocaleString('uz-UZ')} so‘m` : '-'
            },
            {
              label: 'Ogohlantirilgan sana',
              value: row.warningDate ? new Date(row.warningDate).toLocaleDateString('uz-UZ') : '-'
            },
            ...((row as any).bildirish_xati ? [{ label: 'Bildirgi', value: (row as any).bildirish_xati, fullWidth: true }] : [])
          ]}
          renderActions={(row) => (
            <Tooltip title="Ma'lumotnoma chop etish">
              <IconButton size="small" color="primary" onClick={() => handleClickMalumotnomaIcon(row)}>
                <AssignmentTurnedInOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
          pagination={{
            page: Math.max(0, page),
            pageSize,
            total: totalRows,
            pageSizeOptions: [15, 30, 50, 100],
            onPageChange: (newPage) => setPage(newPage),
            onPageSizeChange: (newSize) => {
              setPage(0);
              setPageSize(newSize);
            }
          }}
        />
      ) : (
        <DataGrid
          checkboxSelection
          rows={rows}
          rowCount={totalRows}
          columns={columns}
          onPaginationModelChange={(newPaginationModel: GridPaginationModel) => {
            setPage(newPaginationModel.page);
            setPageSize(newPaginationModel.pageSize);
          }}
          onRowSelectionModelChange={(rowSelectionModel: GridRowSelectionModel) =>
            setSelectedRows(
              rows.filter((row) =>
                rowSelectionModel.type === 'exclude' ? !rowSelectionModel.ids.has(row.id) : rowSelectionModel.ids.has(row.id)
              )
            )
          }
          initialState={{ pagination: { paginationModel: { pageSize: pageSize } } }}
          sortingMode="server"
          paginationMode="server"
          filterMode="server"
          disableColumnMenu
          disableColumnSorting
          sx={{
            height: '70vh'
          }}
        />
      )}

      <PrintSection printContentRef={printContentRef} />
    </>
  );
}

export default DataTable;
