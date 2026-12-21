import { promptDialog } from 'ui-component/ConfirmDialog';
import { DataGrid } from '@mui/x-data-grid';
import React, { useEffect, useState } from 'react';
import api from 'utils/api';
import DoDisturbAltOutlinedIcon from '@mui/icons-material/DoDisturbAltOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import PendingActionsOutlinedIcon from '@mui/icons-material/PendingActionsOutlined';
import { Chip, IconButton, Tooltip, useMediaQuery, useTheme } from '@mui/material';
import { toast } from 'react-toastify';
import { Print, Visibility } from '@mui/icons-material';
import { IMultiplyRequest, IXatlovDocument } from 'types/billing';
import { getRequestdocumentByIds } from 'services/getRequestdocumentByIds';
import { getXatlovDocumentById } from 'services/getXatlovDocumentById';
import odamSoniXatlovStore from '../OdamSoniXatlov/odamSoniXatlovStore';
import { getMahallaById } from 'services/getMahallaById';
import MobileDataCardList from 'ui-component/MobileDataCardList';

function DataTable({
  rows,
  paging,
  setPaging,
  rowsMeta = {},
  setRows,
  setCurrentDocument,
  setRequestDocuments,
  setOpenPreviewDialog
}: {
  rows: any[];
  paging: any;
  setPaging: any;
  rowsMeta?: any;
  setRows: any;
  setCurrentDocument: any;
  setRequestDocuments: (args0: any) => void;
  setOpenPreviewDialog: (args0: boolean) => void;
}) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mahallalar, setMahallalar] = useState<any[]>([]);
  const { setPrintModal } = odamSoniXatlovStore();

  useEffect(() => {
    api.get('/billing/get-all-active-mfy').then(({ data }) => {
      setMahallalar(data.data);
    });
  }, []);

  const handleClickCancelButton = async (document: any) => {
    try {
      const asos = await promptDialog({
        title: 'Dalolatnomani bekor qilish',
        message: `№ ${document.documentNumber} dalolatnoma bekor qilinadi.`,
        label: 'Bekor qilish sababi',
        required: true,
        multiline: true,
        confirmText: 'Bekor qilish',
        cancelText: 'Yopish',
        color: 'warning'
      });
      if (asos?.trim()) {
        await api.put('/yashovchi-soni-xatlov/cancel-document/' + document._id, {
          cancelDescription: asos.trim()
        });
        const newRows = rows.map((row) => {
          if (row._id === document._id) {
            row.isCancel = true;
          }
          return row;
        });
        setRows(newRows);
        toast.info('Bekor qilindi');
      }
    } catch (error) {
      console.log(error);
    }
  };

  const handleClickViewButton = async (document: IXatlovDocument) => {
    setCurrentDocument(document);
    console.log(document);
    const requestDocuments = await getRequestdocumentByIds(document.request_ids);
    setRequestDocuments(requestDocuments);
    setOpenPreviewDialog(true);
  };

  const handleClickPrintButton = async (document: IXatlovDocument) => {
    const dalolatnoma = await getXatlovDocumentById(document._id);
    const requestDocuments = await getRequestdocumentByIds(document.request_ids);
    const mahalla = await getMahallaById(document.mahallaId.toString());
    odamSoniXatlovStore.setState((state) => ({
      dalolatnoma: {
        ...state.dalolatnoma,
        data: dalolatnoma,
        mahalla: {
          ...mahalla.data,
          biriktirilganNazoratchi: {
            inspector_name: mahalla.data.biriktirilganNazoratchi?.inspector_name || ''
          },
          mfy_rais_name: mahalla.data.mfy_rais_name,
          name: mahalla.data.name
        },
        rows: requestDocuments.map((r) => ({ ...r, accountNumber: r.KOD.toString() })),
        _id: dalolatnoma._id,
        documentNumber: dalolatnoma.documentNumber,
        isPrinting: true
      }
    }));
    setPrintModal(true);
  };

  const renderStatusChip = (row: any) => {
    if (row.isCancel || row.status === 'bekor_qilingan') {
      return <Chip icon={<DoDisturbAltOutlinedIcon />} label="Bekor qilingan" color="error" size="small" />;
    }
    if (row.status === 'bajarildi' || row.isConfirmed) {
      return <Chip icon={<CheckCircleOutlinedIcon />} label="Bajarildi" color="success" size="small" />;
    }
    if (row.status === 'qisman_bajarildi') {
      return <Chip label={`Qisman (${row.confirmedCount || 0}/${row.totalCount || row.request_ids?.length || 0})`} color="info" size="small" />;
    }
    return <Chip icon={<PendingActionsOutlinedIcon />} label="Bajarilmadi" color="warning" size="small" />;
  };

  if (isMobile) {
    return (
      <MobileDataCardList
        rows={rows}
        renderTitle={(row: any) => mahallalar.find((m) => m.id === row.mahallaId)?.name || 'Mahalla'}
        renderSubtitle={(row: any) => `№ ${row.documentNumber ?? '-'}`}
        renderBadge={renderStatusChip}
        getFields={(row: any) => [
          {
            label: 'Xujjat sana',
            value: row.date ? new Date(row.date).toLocaleDateString('uz-UZ') : '-'
          },
          {
            label: 'Elementlar soni',
            value: row.request_ids?.length ?? 0
          }
        ]}
        renderActions={(row: any) => (
          <>
            <Tooltip title="Bekor qilish">
              <span>
                <IconButton size="small" color="error" onClick={() => handleClickCancelButton(row)} disabled={row.isCancel}>
                  <DoDisturbAltOutlinedIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
            <IconButton size="small" color="info" onClick={() => handleClickViewButton(row)}>
              <Visibility fontSize="small" />
            </IconButton>
            <IconButton size="small" color="primary" onClick={() => handleClickPrintButton(row)}>
              <Print fontSize="small" />
            </IconButton>
          </>
        )}
        pagination={{
          page: paging?.page ?? 0,
          pageSize: paging?.pageSize ?? 15,
          total: rowsMeta.rowCount ?? rows.length,
          pageSizeOptions: [15, 30, 50],
          onPageChange: (newPage) => setPaging({ ...paging, page: newPage }),
          onPageSizeChange: (newSize) => setPaging({ ...paging, page: 0, pageSize: newSize })
        }}
      />
    );
  }

  return (
    <DataGrid
      columns={[
        {
          field: 'documentNumber',
          headerName: '№',
          width: 50
        },
        {
          field: 'mahallaId',
          headerName: 'Mahalla nomi',
          width: 150,
          renderCell: ({ row }) => mahallalar.find((m) => m.id === row.mahallaId)?.name
        },
        {
          field: 'date',
          headerName: 'Xujjat sana',
          type: 'date'
        },
        {
          field: 'elements',
          headerName: 'Elementlar soni',
          renderCell: ({ row }) => row.request_ids.length
        },
        {
          field: 'status',
          headerName: 'Holat',
          width: 170,
          renderCell: ({ row }) => renderStatusChip(row)
        },
        {
          field: '_',
          headerName: 'Harakatlar',
          width: 150,
          renderCell: ({ row }) => (
            <>
              <Tooltip title={'Bekor qilish'}>
                <IconButton color={'error'} onClick={() => handleClickCancelButton(row)} disabled={row.isCancel}>
                  <DoDisturbAltOutlinedIcon />
                </IconButton>
              </Tooltip>
              <IconButton color="info" onClick={() => handleClickViewButton(row)}>
                <Visibility />
              </IconButton>
              <IconButton color="primary" onClick={() => handleClickPrintButton(row)}>
                <Print />
              </IconButton>
            </>
          )
        }
      ]}
      rows={rows}
      disableColumnFilter
      disableColumnSorting
      initialState={{
        pagination: {
          paginationModel: paging
        }
      }}
      onPaginationModelChange={(model) => setPaging(model)}
      pageSizeOptions={[15, 30, 50]}
      rowCount={rowsMeta.rowCount}
      paginationMode="server"
    />
  );
}

export default DataTable;
