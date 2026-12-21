import React from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography
} from '@mui/material';
import { Clear, PictureAsPdfOutlined, ReceiptLongOutlined } from '@mui/icons-material';
import dayjs from 'dayjs';
import { toast } from 'react-toastify';
import api from 'utils/api';

interface ArizaActsModalsProps {
  actDetailOpen: boolean;
  onCloseActDetail: () => void;
  actDetailLoading: boolean;
  selectedActDetail: { title: string; actId?: number | string | null; data?: any } | null;
  abonentActsOpen: boolean;
  onCloseAbonentActs: () => void;
  abonentActsLoading: boolean;
  abonentActsLicshet: string;
  abonentActsTitle: string;
  abonentActsRows: any[];
  getActStatusLabel: (status?: string, fallback?: string) => string;
  onSelectPdfUrl: (url: string) => void;
}

export const ArizaActsModals: React.FC<ArizaActsModalsProps> = ({
  actDetailOpen,
  onCloseActDetail,
  actDetailLoading,
  selectedActDetail,
  abonentActsOpen,
  onCloseAbonentActs,
  abonentActsLoading,
  abonentActsLicshet,
  abonentActsTitle,
  abonentActsRows,
  getActStatusLabel,
  onSelectPdfUrl
}) => {
  return (
    <>
      <Dialog open={actDetailOpen} onClose={onCloseActDetail} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <ReceiptLongOutlined color="primary" />
            <Typography variant="h4" sx={{ fontWeight: 800 }}>
              {selectedActDetail?.title || 'Akt ma‘lumotlari'}
            </Typography>
          </Stack>
          <IconButton size="small" onClick={onCloseActDetail}>
            <Clear fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {actDetailLoading && !selectedActDetail?.data ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress size={32} />
            </Box>
          ) : (
            <Stack spacing={1.5}>
              {actDetailLoading && (
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', color: 'text.secondary' }}>
                  <CircularProgress size={14} />
                  <Typography variant="caption">Billingdan yangi ma‘lumotlar yuklanmoqda...</Typography>
                </Stack>
              )}
              <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                <Stack spacing={1}>
                  <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                    <Typography variant="body2" color="text.secondary">
                      Akt ID:
                    </Typography>
                    <Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 800 }}>
                      {selectedActDetail?.actId || selectedActDetail?.data?.id
                        ? `#${selectedActDetail?.actId || selectedActDetail?.data?.id}`
                        : '—'}
                    </Typography>
                  </Stack>
                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="body2" color="text.secondary">
                      Holati:
                    </Typography>
                    <Chip
                      label={getActStatusLabel(selectedActDetail?.data?.actStatus, '—')}
                      size="small"
                      color={
                        ['CONFIRMED', 'APPROVED'].includes(String(selectedActDetail?.data?.actStatus || '').toUpperCase())
                          ? 'success'
                          : ['CANCELLED', 'CONFIRMED_CANCELLED', 'WARNED_CANCELLED', 'CANCELED', 'REJECTED', 'MISSING'].includes(
                                String(selectedActDetail?.data?.actStatus || '').toUpperCase()
                              )
                            ? 'error'
                            : 'primary'
                      }
                      sx={{ fontWeight: 700 }}
                    />
                  </Stack>
                  <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                    <Typography variant="body2" color="text.secondary">
                      Summa:
                    </Typography>
                    <Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 800 }}>
                      {Number(selectedActDetail?.data?.amount || 0).toLocaleString()} so&apos;m
                    </Typography>
                  </Stack>
                  {selectedActDetail?.data?.amountWithQQS !== undefined && (
                    <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">
                        QQS bilan / QQS siz:
                      </Typography>
                      <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                        {Number(selectedActDetail.data.amountWithQQS || 0).toLocaleString()} /{' '}
                        {Number(selectedActDetail.data.amountWithoutQQS || 0).toLocaleString()} so&apos;m
                      </Typography>
                    </Stack>
                  )}
                  {(selectedActDetail?.data?.startPeriod || selectedActDetail?.data?.endPeriod) && (
                    <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">
                        Davr:
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {selectedActDetail.data.startPeriod || '—'} — {selectedActDetail.data.endPeriod || '—'}
                      </Typography>
                    </Stack>
                  )}
                  {selectedActDetail?.data?.currentInhabitantCount !== undefined && (
                    <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">
                        Yashovchilar soni:
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {selectedActDetail.data.currentInhabitantCount} kishi
                      </Typography>
                    </Stack>
                  )}
                  {selectedActDetail?.data?.createdAt && (
                    <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">
                        Yaratilgan sana:
                      </Typography>
                      <Typography variant="body2">{dayjs(selectedActDetail.data.createdAt).format('DD.MM.YYYY HH:mm')}</Typography>
                    </Stack>
                  )}
                  {selectedActDetail?.data?.description && (
                    <Box sx={{ pt: 0.5 }}>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                        Izoh:
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {selectedActDetail.data.description}
                      </Typography>
                    </Box>
                  )}
                  {(selectedActDetail?.data?.cancellationConclusion ||
                    selectedActDetail?.data?.warningConclusion ||
                    selectedActDetail?.data?.warningMessage) && (
                    <Alert
                      severity={selectedActDetail.data.cancellationConclusion ? 'error' : 'warning'}
                      variant="outlined"
                      sx={{ mt: 1, borderRadius: 1.5 }}
                    >
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {selectedActDetail.data.cancellationConclusion ||
                          selectedActDetail.data.warningConclusion ||
                          selectedActDetail.data.warningMessage}
                      </Typography>
                    </Alert>
                  )}
                </Stack>
              </Paper>

              {(selectedActDetail?.actId || selectedActDetail?.data?.id) && (
                <Button
                  variant="outlined"
                  color="primary"
                  startIcon={<PictureAsPdfOutlined />}
                  onClick={async () => {
                    const targetActId = selectedActDetail?.actId || selectedActDetail?.data?.id;
                    try {
                      const res = await api.get(`/billing/get-act-file/${targetActId}`);
                      if (res.data?.file) {
                        onSelectPdfUrl(res.data.file);
                        onCloseActDetail();
                        toast.success(`#${targetActId} akt PDF fayli ochildi`);
                      } else {
                        toast.warn('Ushbu aktga PDF fayl biriktirilmagan');
                      }
                    } catch (err: any) {
                      toast.error(err?.response?.data?.message || 'PDF faylni yuklashda xatolik');
                    }
                  }}
                  sx={{ textTransform: 'none', fontWeight: 700, alignSelf: 'flex-start' }}
                >
                  Akt PDF faylini chap/o‘ng oynada ochish
                </Button>
              )}
            </Stack>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={abonentActsOpen} onClose={onCloseAbonentActs} maxWidth="lg" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <ReceiptLongOutlined color="primary" />
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 800 }}>
                Tizimga kiritilgan barcha aktlar
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                {abonentActsTitle || abonentActsLicshet}
              </Typography>
            </Box>
          </Stack>
          <IconButton size="small" onClick={onCloseAbonentActs}>
            <Clear fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {abonentActsLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 5 }}>
              <CircularProgress size={32} />
            </Box>
          ) : abonentActsRows.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 5, color: 'text.secondary' }}>
              <Typography variant="body1" sx={{ fontWeight: 600 }}>
                Ushbu hisob raqami bo‘yicha tizimda aktlar topilmadi
              </Typography>
            </Box>
          ) : (
            <TableContainer component={Paper} elevation={0} variant="outlined" sx={{ borderRadius: 2, maxHeight: 460 }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Akt ID</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Holati</TableCell>
                    <TableCell sx={{ fontWeight: 700, textAlign: 'right' }}>Summa</TableCell>
                    <TableCell sx={{ fontWeight: 700, textAlign: 'center', whiteSpace: 'nowrap' }}>Odam soni</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Davr</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Izoh</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Sana</TableCell>
                    <TableCell sx={{ fontWeight: 700, textAlign: 'center' }}>Fayl</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {abonentActsRows.map((act: any) => {
                    const s = String(act.actStatus || '').toUpperCase();
                    const isConf = s === 'CONFIRMED' || s === 'APPROVED';
                    const isCanc = ['CANCELLED', 'CONFIRMED_CANCELLED', 'WARNED_CANCELLED', 'CANCELED', 'REJECTED'].includes(s);
                    const isWarn = s === 'WARNED';
                    const mark = isConf ? '✅✅' : isCanc ? '❌' : '✅';
                    const inhabitantVal = act.currentInhabitantCount ?? act.inhabitantCnt ?? act.inhabitantCount;

                    const handleViewActPdf = async (e?: React.MouseEvent) => {
                      if (e) e.stopPropagation();
                      try {
                        if (act.fileId) {
                          const cleanId = String(act.fileId).includes('*') ? String(act.fileId).split('*').pop() : String(act.fileId);
                          const fileRes = await api.get('/billing/get-file/', { params: { file_id: cleanId } });
                          if (fileRes.data?.file) {
                            onSelectPdfUrl(fileRes.data.file);
                            onCloseAbonentActs();
                            toast.success(`#${act.id} akt PDF fayli ochildi`);
                            return;
                          }
                        }
                        const res = await api.get(`/billing/get-act-file/${act.id}`);
                        if (res.data?.file) {
                          onSelectPdfUrl(res.data.file);
                          onCloseAbonentActs();
                          toast.success(`#${act.id} akt PDF fayli ochildi`);
                        } else {
                          toast.warn('Ushbu aktga PDF fayl biriktirilmagan');
                        }
                      } catch (err: any) {
                        toast.error(err?.response?.data?.message || 'Akt faylini yuklashda xatolik');
                      }
                    };

                    return (
                      <TableRow key={act.id} hover onClick={() => handleViewActPdf()} sx={{ cursor: 'pointer' }}>
                        <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700, color: 'primary.main' }}>#{act.id}</TableCell>
                        <TableCell>
                          <Chip
                            label={`${mark} ${getActStatusLabel(act.actStatus)}`}
                            size="small"
                            color={isConf ? 'success' : isCanc ? 'error' : isWarn ? 'warning' : 'primary'}
                            sx={{ height: 22, fontSize: '11px', fontWeight: 700 }}
                          />
                        </TableCell>
                        <TableCell sx={{ textAlign: 'right', fontFamily: 'monospace', fontWeight: 700 }}>
                          {Number(act.amount || 0).toLocaleString()} so&apos;m
                        </TableCell>
                        <TableCell sx={{ textAlign: 'center', fontFamily: 'monospace', fontWeight: 700, whiteSpace: 'nowrap' }}>
                          {inhabitantVal !== undefined && inhabitantVal !== null ? `${inhabitantVal} kishi` : '—'}
                        </TableCell>
                        <TableCell sx={{ fontSize: '12px', whiteSpace: 'nowrap' }}>
                          {act.startPeriod || '—'} — {act.endPeriod || '—'}
                        </TableCell>
                        <TableCell sx={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          <Tooltip title={act.description || ''}>
                            <span>{act.description || '—'}</span>
                          </Tooltip>
                        </TableCell>
                        <TableCell sx={{ fontSize: '12px', whiteSpace: 'nowrap' }}>
                          {act.createdAt ? dayjs(act.createdAt).format('DD.MM.YYYY') : '—'}
                        </TableCell>
                        <TableCell sx={{ textAlign: 'center' }}>
                          <Tooltip title="Akt faylini ochish">
                            <IconButton size="small" color="primary" onClick={handleViewActPdf}>
                              <PictureAsPdfOutlined fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};
