import { useEffect, useState } from 'react';

import { DataGrid, GridColDef, GridPaginationModel, GridRowSelectionModel, GridSortItem, GridSortModel } from '@mui/x-data-grid';
import { toast } from 'react-toastify';

import { Chip, IconButton, Tooltip, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import EditIcon from '@mui/icons-material/Edit';
import EditModal, { WarningLetterRow } from './EditModal';
import api from 'utils/api';
import useWarningLettersStore from './useStore';
import { Preview } from '@mui/icons-material';
import PDFViewerModal from 'ui-component/PDFViewerModal';
import useLoaderStore from 'store/loaderStore';
import MobileDataCardList from 'ui-component/MobileDataCardList';

interface HybridMailApiRow {
  _id: string;
  licshet: string;
  isSent: boolean;
  receiver: string;
  isSavedBilling: boolean;
  hybridMailId: string | number;
  sentOn: Date;
  warning_amount: number;
  sud_process_id_billing: string | number;
}

interface HybridMailRow extends HybridMailApiRow {
  id: number;
}

function DataTableWarnings() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const { setIsLoading } = useLoaderStore();
  const { fromDate, toDate, filters, checked, setChecked, rows, setRows } = useWarningLettersStore();

  const [page, setPage] = useState<number>(0);
  const [pageSize, setPageSize] = useState<number>(50);
  const [totalRows, setTotalRows] = useState<number>(0);
  const [sortModel, setSortModel] = useState<Partial<GridSortItem>>({});
  const [activRow, setActivRow] = useState<WarningLetterRow>({});
  const [showBackdrop, setShowBackrop] = useState<boolean>(true);
  const [amount, setAmount] = useState<string | number | undefined>();
  const [openPDFDialogModal, setOpenPDFDialogModal] = useState<boolean>(false);
  const [pdfFileData, setPdfFileData] = useState<string | null>(null);

  const handleEdit = async (row: WarningLetterRow) => {
    setActivRow(row);
    setOpenEditDialog(true);
  };

  const handlePreviewPostCash = async (row: WarningLetterRow) => {
    setIsLoading(true);
    try {
      const checkPdfFile = (await api.get(`/court-service/hybrid-mail-chek/${row.hybridMailId}`)).data;

      setPdfFileData(checkPdfFile.file);
      setOpenPDFDialogModal(true);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const columns: GridColDef<HybridMailRow>[] = [
    { field: 'id', headerName: '№', width: 50 },
    { field: 'licshet', headerName: 'licshet', width: 150 },
    { field: 'receiver', headerName: 'F. I. O.', sortable: false, width: 300 },
    {
      field: 'isSent',
      headerName: 'yuborildi',
      width: 80,
      align: 'center',
      renderCell: (params) => (params.row.isSent ? '🟢' : '🟥')
    },
    { field: 'warning_amount', headerName: 'Qarzdorlik', width: 100, align: 'right' },
    {
      field: 'isSavedBilling',
      headerName: 'billingda',
      width: 80,
      align: 'center',
      renderCell: (params) => (params.row.isSavedBilling ? '🟢' : '🟥')
    },
    {
      field: 'hybridMailId',
      headerName: 'Hybrid ID',
      width: 100
    },
    {
      field: 'actions',
      headerName: 'Harakatlar',
      width: 200,
      sortable: false,
      filterable: false,
      renderCell: (params) => (
        <div style={{ display: 'flex' }}>
          <IconButton onClick={() => handleEdit(params.row)}>
            <EditIcon sx={{ color: isDark ? 'primary.200' : 'primary.main' }} />
          </IconButton>
          <Tooltip title="Pochta kvitansiyasini ko'rish">
            <IconButton
              onClick={() => handlePreviewPostCash(params.row)}
              disabled={!params.row.isSent}
              sx={{ color: isDark ? 'primary.200' : 'primary.main' }}
            >
              <Preview />
            </IconButton>
          </Tooltip>
        </div>
      )
    }
  ];
  const fetchData = async (page: number, pageSize: number, sortModel: Partial<GridSortItem>, filters?: Record<string, unknown>) => {
    setShowBackrop(true);
    try {
      const respond = await api.get(`/court-service/hybrid-mails`, {
        params: {
          page: page + 1, // DataGrid uses 0-indexing, but your server expects 1-indexing
          limit: pageSize,
          sortField: sortModel.field,
          sortDirection: sortModel.sort,
          fromDate,
          toDate,
          ...filters
        }
      });
      const data = respond.data.rows.map((item: HybridMailApiRow, i: number) => {
        const startIndex = page * pageSize;
        return {
          id: startIndex + i + 1,
          _id: item._id,
          licshet: item.licshet,
          isSent: item.isSent,
          receiver: item.receiver,
          isSavedBilling: item.isSavedBilling,
          hybridMailId: item.hybridMailId,
          sentOn: item.sentOn,
          warning_amount: item.warning_amount,
          sud_process_id_billing: item.sud_process_id_billing
        };
      });
      setTotalRows(respond.data.total); // Update total rows for pagination
      setRows(data);
    } catch (error) {
      toast.error('Failed to fetch data');
      console.error(error);
    } finally {
      setShowBackrop(false);
    }
  };
  useEffect(() => {
    fetchData(page, pageSize, sortModel, filters);
  }, [page, pageSize, filters]);

  const handleSelect = (selectionModel: GridRowSelectionModel) => {
    const selectedIds =
      selectionModel.type === 'exclude'
        ? rows.filter((row) => !selectionModel.ids.has(row.id)).map((row) => row._id)
        : Array.from(selectionModel.ids)
            .map((id) => {
              const selectedRow = rows.find((row) => row.id === id);
              return selectedRow ? selectedRow._id : null; // Check if row exists and return _id
            })
            .filter((id): id is string => Boolean(id)); // Remove nulls

    setChecked(selectedIds);
  };

  const [openEditDialog, setOpenEditDialog] = useState<boolean>(false);
  const handleCloseDialog = () => {
    fetchData(page, pageSize, sortModel);
    setOpenEditDialog(false);
  };
  const handleToggleSelect = (row: HybridMailRow) => {
    const exists = checked.includes(row._id);
    setChecked(exists ? checked.filter((id) => id !== row._id) : [...checked, row._id]);
  };

  return (
    <div>
      <EditModal handleCloseDialog={handleCloseDialog} open={openEditDialog} row={activRow} amount={amount} setAmount={setAmount} />
      {openPDFDialogModal && <PDFViewerModal handleClose={() => setOpenPDFDialogModal(false)} base64={pdfFileData ?? ''} />}
      {isMobile ? (
        <MobileDataCardList
          rows={rows as HybridMailRow[]}
          loading={showBackdrop}
          selectable
          selectedIds={rows.filter((r: any) => checked.includes(r._id)).map((r: any) => r.id)}
          onToggleSelect={(_, row) => handleToggleSelect(row)}
          renderTitle={(row) => row.receiver || '-'}
          renderSubtitle={(row) => `№ ${row.id} • ${row.licshet || '-'}`}
          renderBadge={(row) => (
            <Chip
              label={row.isSent ? 'Yuborildi' : 'Yuborilmagan'}
              size="small"
              color={row.isSent ? 'success' : 'error'}
              sx={{ fontWeight: 600 }}
            />
          )}
          getFields={(row) => [
            {
              label: 'Qarzdorlik',
              value: row.warning_amount != null ? `${Number(row.warning_amount).toLocaleString('uz-UZ')} so‘m` : '-'
            },
            { label: 'Billingda', value: row.isSavedBilling ? '🟢 Ha' : '🟥 Yo‘q' },
            { label: 'Hybrid ID', value: row.hybridMailId || '-', fullWidth: true }
          ]}
          renderActions={(row) => (
            <>
              <IconButton size="small" onClick={() => handleEdit(row)}>
                <EditIcon fontSize="small" sx={{ color: isDark ? 'primary.200' : 'primary.main' }} />
              </IconButton>
              <Tooltip title="Pochta kvitansiyasini ko'rish">
                <span>
                  <IconButton
                    size="small"
                    onClick={() => handlePreviewPostCash(row)}
                    disabled={!row.isSent}
                    sx={{ color: isDark ? 'primary.200' : 'primary.main' }}
                  >
                    <Preview fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
            </>
          )}
          pagination={{
            page,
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
          className="data-table card"
          columns={columns}
          rows={rows}
          checkboxSelection
          pagination
          loading={showBackdrop}
          paginationMode="server" // Server-side pagination
          paginationModel={{ page, pageSize }} // Add more options if needed
          initialState={{
            pagination: {
              paginationModel: { pageSize }
            }
          }}
          onPaginationModelChange={(newPaginationModel: GridPaginationModel) => {
            setPage(newPaginationModel.page);
            setPageSize(newPaginationModel.pageSize);
          }}
          onSortModelChange={(newSortModel: GridSortModel) => {
            fetchData(0, pageSize, newSortModel[0] || {});
            setSortModel(newSortModel[0] || {});
          }}
          rowCount={totalRows} // Set total row count (ideally from the server)
          onRowSelectionModelChange={handleSelect}
          sx={{
            height: 'calc(-260px + 100vh)'
          }}
          sortingMode="server"
          disableColumnFilter
          onRowClick={(e) => console.log(e)}
        />
      )}
    </div>
  );
}

export default DataTableWarnings;
