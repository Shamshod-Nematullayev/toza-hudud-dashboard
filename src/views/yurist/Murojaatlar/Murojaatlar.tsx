import { confirmDialog } from 'ui-component/ConfirmDialog';
import React, { useEffect, useMemo, useState } from 'react';
import { Grid } from '@mui/material';
import MainCard from 'ui-component/cards/MainCard';
import SideBar from './MurojaatlarSideBar';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import { useServerDataGrid } from 'hooks/useServerDataGrid';
import api from 'utils/api';
import dayjs from 'dayjs';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import { Formik, FormikHelpers } from 'formik';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import CloseIcon from '@mui/icons-material/Close';
import PrintIcon from '@mui/icons-material/Print';
import { InspectorOption, MurojaatFormValues, MurojaatRow } from './types';
import { CloseMurojaatDialog } from './modals/CloseMurojaatDialog';
import { EditMurojaatDialog } from './modals/EditMurojaatDialog';
import { CreateMurojaatDialog } from './modals/CreateMurojaatDialog';
import { PrintMurojaatDalolatnomaDialog } from './modals/PrintMurojaatDalolatnomaDialog';
import { MurojaatReportDialog } from './modals/MurojaatReportDialog';
import { ROLES } from 'constants/roles';
import useCustomizationStore from 'store/customizationStore';
import DownloadIcon from '@mui/icons-material/Download';
import VisibilityIcon from '@mui/icons-material/Visibility';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import AssessmentIcon from '@mui/icons-material/Assessment';
import { toast } from 'react-toastify';
import useLoaderStore from 'store/loaderStore';

function Murojaatlar() {
  const [filters, setFilters] = useState<Record<string, any>>({
    status: 'open'
  });
  const [inspectors, setInspectors] = useState<InspectorOption[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const [selectedRow, setSelectedRow] = useState<MurojaatRow | null>(null);

  const [createFile, setCreateFile] = useState<File | null>(null);
  const [closeFile, setCloseFile] = useState<File | null>(null);

  const { setIsLoading } = useLoaderStore();
  const { mahallalar, user } = useCustomizationStore();

  const roles = user?.roles || [];
  const hasMurojaatAccess =
    roles.some((role) =>
      ([ROLES.ADMIN, ROLES.YURIST, ROLES.RAHBAR, ROLES.MUROJAAT_NAZORATCHI, ROLES.PRODUCT_ADMIN] as string[]).includes(role)
    ) && !roles.every((role) => role === ROLES.DISPATCHER);

  if (!hasMurojaatAccess && roles.includes(ROLES.DISPATCHER)) {
    return (
      <MainCard title="Ruxsat etilmagan">
        <Typography variant="body1" color="error.main" sx={{ p: 2 }}>
          Ushbu bo'limga faqat mas'ul mutaxassislar (yurist, nazoratchi, admin) kirishi mumkin. Dispetcher uchun ushbu bo'lim yopiq.
        </Typography>
      </MainCard>
    );
  }

  const handleDownloadFile = async (fileId?: string, defaultFileName?: string) => {
    if (!fileId) {
      toast.error('Fayl ID topilmadi');
      return;
    }
    setIsLoading(true);
    try {
      const response = await api.get(`/fetchTelegram/${fileId}`, {
        responseType: 'blob'
      });

      const mimeType = response.headers['content-type'] || 'application/octet-stream';
      let fileName = defaultFileName || 'fayl';

      const contentDisposition = response.headers['content-disposition'];
      if (contentDisposition) {
        const fileNameMatch = contentDisposition.match(/filename="?([^";]+)"?/);
        if (fileNameMatch && fileNameMatch[1]) {
          fileName = decodeURIComponent(fileNameMatch[1]);
        }
      }

      const blob = new Blob([response.data], { type: mimeType as string });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);
      toast.success('Fayl yuklab olindi');
    } catch (error: any) {
      console.error('Faylni yuklab olishda xatolik:', error);
      let errorMsg = 'Faylni yuklab olishda xatolik yuz berdi';
      if (error?.response?.data instanceof Blob) {
        try {
          const text = await error.response.data.text();
          const parsed = JSON.parse(text);
          if (parsed?.message) errorMsg = parsed.message;
        } catch (e) {
          // ignore blob text parse failure
        }
      } else if (error?.response?.data?.message) {
        errorMsg = error.response.data.message;
      }
      toast.error(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const loadInspectors = async () => {
      const res = await api.get('/inspectors');
      setInspectors(res.data.rows ?? []);
    };

    loadInspectors();
  }, []);

  const { dataGridProps } = useServerDataGrid(
    async ({ limit, page, filters }) => {
      const { data } = await api.get('/murojaatlar', {
        params: {
          page,
          size: limit,
          ...filters
        }
      });

      return {
        data: data.data,
        meta: {
          page: data.meta.page,
          limit: data.meta.size,
          total: data.meta.total
        }
      };
    },
    [],
    25,
    {
      ...filters,
      refreshKey
    }
  );

  const refreshTable = () => setRefreshKey((prev) => prev + 1);

  const openCreate = () => {
    setCreateFile(null);
    setCreateOpen(true);
  };

  const openEdit = (row: MurojaatRow) => {
    setSelectedRow(row);
    setEditOpen(true);
  };

  const openClose = (row: MurojaatRow) => {
    setSelectedRow(row);
    setCloseFile(null);
    setCloseOpen(true);
  };

  const columns: GridColDef[] = useMemo(
    () => [
      {
        field: 'mahallaId',
        headerName: 'Mahalla',
        width: 180,
        valueFormatter: (value) => mahallalar.find((m) => m.id == value)?.name || (value ? String(value) : '-')
      },
      {
        field: 'residentId',
        headerName: 'Resident ID',
        width: 140,
        valueFormatter: (value) => (value ? String(value) : '-')
      },
      {
        field: 'fileName',
        headerName: 'Fayl nomi',
        flex: 1,
        minWidth: 220,
        renderCell: (params) => {
          const row = params.row as MurojaatRow;
          const fileName = row.fileName || 'Murojaat fayli';
          const fileId = row.murojaatFileId;

          return (
            <Stack direction="row" spacing={1} sx={{ height: '100%', alignItems: 'center', overflow: 'hidden' }}>
              <Typography
                variant="body2"
                sx={{
                  cursor: fileId ? 'pointer' : 'default',
                  color: fileId ? 'primary.main' : 'inherit',
                  textDecoration: fileId ? 'underline' : 'none',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}
                onClick={() => fileId && handleDownloadFile(fileId, fileName)}
              >
                {fileName}
              </Typography>
            </Stack>
          );
        }
      },
      {
        field: 'assignedTo',
        headerName: 'Inspektor',
        width: 220,
        valueFormatter: (value: any) => {
          if (!value) return '-';
          if (typeof value === 'string') return value;
          return (value as any)?.name || '-';
        },
        renderCell: (params) => {
          const value = params.row.assignedTo;
          if (!value) return '-';
          if (typeof value === 'string') return value;
          return value.name ?? '-';
        }
      },
      {
        field: 'status',
        headerName: 'Holati',
        width: 150,
        valueFormatter: (value) => (value === 'closed' ? 'Yopiq' : 'Ochiq'),
        renderCell: (params) => {
          if (params.value === 'closed') {
            return <Chip label="Yopiq" size="small" color="success" sx={{ fontWeight: 600 }} />;
          }
          const isOverdue = params.row.dueDate
            ? dayjs(params.row.dueDate).subtract(5, 'day').isBefore(dayjs().startOf('day'))
            : false;

          return isOverdue ? (
            <Chip label="Muddati o'tgan" size="small" color="error" sx={{ fontWeight: 700 }} />
          ) : (
            <Chip label="Ochiq" size="small" color="warning" sx={{ fontWeight: 600 }} />
          );
        }
      },
      {
        field: 'dueDate',
        headerName: 'Ijro muddati',
        width: 170,
        valueFormatter: (value) => (value ? dayjs(value).subtract(5, 'day').format('DD.MM.YYYY') : '-'),
        renderCell: (params) => {
          if (!params.value) return '-';
          const originalDate = dayjs(params.value).format('DD.MM.YYYY');
          const inspectorDate = dayjs(params.value).subtract(5, 'day').format('DD.MM.YYYY');
          const isOverdue = dayjs(params.value).subtract(5, 'day').isBefore(dayjs().startOf('day'));

          return (
            <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%' }}>
              <Typography
                variant="body2"
                sx={{
                  fontWeight: 700,
                  color: isOverdue && params.row.status === 'open' ? 'error.main' : 'text.primary'
                }}
              >
                {inspectorDate}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '10px' }}>
                Asl: {originalDate}
              </Typography>
            </Box>
          );
        }
      },
      {
        field: 'actions',
        headerName: 'Amallar',
        width: 260,
        sortable: false,
        filterable: false,
        disableColumnMenu: true,
        renderCell: (params) => {
          const row = params.row as MurojaatRow;

          return (
            <Stack direction="row" spacing={0.5}>
              <IconButton
                size="small"
                color="warning"
                title="Mas'ul xodimga bildirishnoma va eslatma yuborish"
                onClick={async () => {
                  const ok = await confirmDialog({
                    message: "Mas'ul xodimga Telegram orqali topshiriq bildirishnomasi va eslatma qayta yuborilsinmi?",
                    confirmText: 'Yuborish'
                  });
                  if (!ok) return;

                  try {
                    setIsLoading(true);
                    const res = await api.post(`/murojaatlar/send-notification/${row._id}`);
                    if (res.data.ok) {
                      toast.success(res.data.message || 'Bildirishnoma va eslatma muvaffaqiyatli yuborildi');
                      refreshTable();
                    }
                  } catch (err: any) {
                    toast.error(err?.response?.data?.message || err.message || 'Bildirishnoma yuborishda xatolik');
                  } finally {
                    setIsLoading(false);
                  }
                }}
              >
                <NotificationsActiveIcon fontSize="small" />
              </IconButton>

              {row.murojaatFileId && (
                <IconButton
                  size="small"
                  title="Murojaat faylini yuklab olish"
                  onClick={() => handleDownloadFile(row.murojaatFileId, row.fileName)}
                  color="primary"
                >
                  <DownloadIcon fontSize="small" />
                </IconButton>
              )}

              {row.yopishXujjatiFileId && (
                <IconButton
                  size="small"
                  title="Yopish hujjatini yuklab olish"
                  onClick={() => handleDownloadFile(row.yopishXujjatiFileId, 'yopish_xujjati.pdf')}
                  color="secondary"
                >
                  <VisibilityIcon fontSize="small" />
                </IconButton>
              )}

              <IconButton size="small" onClick={() => openEdit(row)}>
                <EditIcon fontSize="small" />
              </IconButton>

              {row.status === 'open' && (
                <IconButton size="small" onClick={() => openClose(row)}>
                  <CloseIcon fontSize="small" />
                </IconButton>
              )}

              <IconButton
                size="small"
                title="O'rganish dalolatnomasini chop etish"
                onClick={() => {
                  setSelectedRow(row);
                  setPrintOpen(true);
                }}
              >
                <PrintIcon fontSize="small" />
              </IconButton>

              <IconButton
                size="small"
                onClick={async () => {
                  const ok = await confirmDialog({ message: 'Shu murojaatni o‘chirasizmi?', color: 'error' });
                  if (!ok) return;

                  await api.delete(`/murojaatlar/${row._id}`);
                  refreshTable();
                }}
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Stack>
          );
        }
      }
    ],
    [mahallalar]
  );

  return (
    <MainCard>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          mb: 2
        }}
      >
        <Typography variant="h5">Murojaatlar</Typography>

        <Stack direction="row" spacing={1.5}>
          <Button variant="outlined" color="primary" startIcon={<AssessmentIcon />} onClick={() => setReportOpen(true)}>
            Hisobot
          </Button>

          <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
            Yangi murojaat
          </Button>
        </Stack>
      </Box>

      <Grid container spacing={1}>
        <Grid size={{ xs: 12, sm: 3 }}>
          <SideBar setFilters={setFilters} employees={inspectors.map((i) => ({ id: i._id, name: i.name }))} />
        </Grid>

        <Grid size={{ xs: 12, sm: 9 }}>
          <DataGrid
            columns={columns}
            disableColumnMenu
            filterMode="server"
            sortingMode="server"
            getRowId={(row) => row._id}
            sx={{ height: '100%' }}
            {...dataGridProps}
          />
        </Grid>
      </Grid>

      <CreateMurojaatDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        inspectors={inspectors}
        onSuccess={() => {
          setCreateOpen(false);
          refreshTable();
        }}
        file={createFile}
        setFile={setCreateFile}
      />

      <EditMurojaatDialog
        open={editOpen}
        row={selectedRow}
        inspectors={inspectors}
        onClose={() => {
          setEditOpen(false);
          setSelectedRow(null);
        }}
        onSuccess={() => {
          setEditOpen(false);
          setSelectedRow(null);
          refreshTable();
        }}
      />

      <CloseMurojaatDialog
        open={closeOpen}
        row={selectedRow}
        onClose={() => {
          setCloseOpen(false);
          setSelectedRow(null);
          setCloseFile(null);
        }}
        onSuccess={() => {
          setCloseOpen(false);
          setSelectedRow(null);
          setCloseFile(null);
          refreshTable();
        }}
        file={closeFile}
        setFile={setCloseFile}
      />

      <PrintMurojaatDalolatnomaDialog
        open={printOpen}
        row={selectedRow}
        inspectors={inspectors}
        onClose={() => {
          setPrintOpen(false);
          setSelectedRow(null);
        }}
      />

      <MurojaatReportDialog open={reportOpen} onClose={() => setReportOpen(false)} />
    </MainCard>
  );
}

export default Murojaatlar;
