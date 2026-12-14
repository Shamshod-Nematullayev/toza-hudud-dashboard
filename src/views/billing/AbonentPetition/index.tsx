import {
  ArrowBack,
  AutoFixHigh,
  PublishedWithChanges,
  RestartAlt,
  SearchOutlined,
  CollectionsOutlined,
  AddPhotoAlternateOutlined
} from '@mui/icons-material';
import {
  Badge,
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  IconButton,
  InputAdornment,
  Stack,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
  useTheme
} from '@mui/material';
import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from 'utils/api';
import { toast } from 'react-toastify';
import useLoaderStore from 'store/loaderStore';
import { isMahallaBlockedForPetition, BLOCKED_MAHALLA_PETITION_MESSAGE } from 'store/constant';
import useArizaStore from './useStore';
import DHJTable from './DHJTable';
import AktInfoCard from './AktInfoCard';
import InspectorReviewCard from './InspectorReviewCard';
import AktChangerModal from './AktChangerModal';
import Recalculate from '../../../ui-component/cards/RecalculatorAbonent';
import PDFViewer from './PDFViewer';
import PasteImageDialog from './PasteImageDialog';
import AttachedImagesModal from './AttachedImagesModal';
import { useTranslation } from 'react-i18next';
import ArizaAuditBreakdown from '../AbonentPetitions/components/ArizaAuditBreakdown';
import AuditDHJTable from '../AbonentPetitions/components/AuditDHJTable';
import RejectPetitionDialog from '../AbonentPetitions/RejectPetitionDialog';
import PrintSection from '../CreateAbonentPetition.jsx/PrintSection';

function AbonentPetition() {
  const { ariza_id } = useParams<{ ariza_id: string }>();
  const navigate = useNavigate();
  const theme = useTheme();
  const { t } = useTranslation();
  const { setIsLoading } = useLoaderStore();
  const {
    ariza,
    setAriza,
    aktFileURL,
    setAktFileURL,
    showModal,
    setShowModal,
    pasteImgModalOpen,
    setPasteImgModalOpen,
    attachedImagesModalOpen,
    setAttachedImagesModalOpen
  } = useArizaStore();

  const [davriyHarakatlarJadvali, setDavriyHarakatlarJadvali] = useState<any[]>([]);
  const [currentTab, setCurrentTab] = useState<'audit' | 'dhj' | 'aktInfo' | 'calculator'>('audit');
  const [searchDocNumber, setSearchDocNumber] = useState('');
  const [isUpdatingFromBilling, setIsUpdatingFromBilling] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [selectedRowForReject, setSelectedRowForReject] = useState<any>(null);
  const [printingId, setPrintingId] = useState<string | null>(null);
  const [showPrintSection, setShowPrintSection] = useState(false);
  const [printAriza, setPrintAriza] = useState<any>(null);
  const [printAbonentData, setPrintAbonentData] = useState<any>(null);
  const [printAbonentData2, setPrintAbonentData2] = useState<any>(null);
  const [printMahalla, setPrintMahalla] = useState<any>(null);
  const [printMahalla2, setPrintMahalla2] = useState<any>(null);

  const fetchData = useCallback(async () => {
    if (!ariza_id) return;
    setIsLoading(true);
    try {
      const arizaRes = (await api.get(`/arizalar/${ariza_id}`)).data.ariza;
      setAriza(arizaRes);

      try {
        if (arizaRes?.aktInfo?.fileId) {
          const base64File = (
            await api.get('/billing/get-file/', {
              params: { file_id: arizaRes.aktInfo.fileId },
              headers: { 'hide-error': true }
            })
          ).data.file;
          setAktFileURL(base64File);
        } else {
          setAktFileURL(null);
        }
      } catch (error) {
        setAktFileURL(null);
      }

      if (arizaRes?.abonentId) {
        const dxjRes = await api.get('/billing/get-abonent-dxj-by-id', {
          params: {
            residentId: arizaRes.abonentId
          },
          headers: { 'hide-error': true }
        });

        setDavriyHarakatlarJadvali(
          (dxjRes.data?.rows || []).map((row: any, i: number) => ({
            id: i + 1,
            hisoblandi: row.accrual,
            davr: row.period,
            tushum: row.allPaymentsSum,
            act: row.actAmount,
            saldo_oxiri: row.kSaldo
          }))
        );
      }
    } catch (error) {
      console.error(error);
      toast.error(t('messages.error', 'Xatolik kuzatildi'));
    } finally {
      setIsLoading(false);
    }
  }, [ariza_id, setIsLoading, setAriza, setAktFileURL, t]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleMoveToInbox = useCallback(
    async (_id: string) => {
      try {
        await api.put('/arizalar/move-to-inbox/' + _id);
        toast.success(t('messages.success', 'Muvaffaqiyatli qabul qilindi'));
        fetchData();
      } catch (err: any) {
        toast.error(err?.response?.data?.message || t('messages.error', 'Xatolik kuzatildi'));
      }
    },
    [fetchData, t]
  );

  const handleOpenRejectDialog = useCallback((row: any) => {
    setSelectedRowForReject(row);
    setRejectDialogOpen(true);
  }, []);

  const handleConfirmReject = async (canceling_description: string) => {
    if (!selectedRowForReject?._id) return;
    try {
      await api.post('/arizalar/cancel', {
        _id: selectedRowForReject._id,
        canceling_description
      });
      toast.success(t('messages.success', 'Ariza bekor qilindi'));
      fetchData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || t('messages.error', 'Xatolik kuzatildi'));
      throw err;
    }
  };

  const handlePrint = useCallback(
    async (_id: string) => {
      try {
        setPrintingId(_id);
        setPrintAbonentData2(null);
        setPrintMahalla2(null);
        const res = await api.get('/arizalar/' + _id);
        const targetAriza = res.data?.ariza;
        if (!targetAriza) throw new Error('Ariza topilmadi');

        const abonentRes = await api.get('/billing/get-abonent-data-by-licshet/' + targetAriza.licshet);
        const primaryAbonent = abonentRes.data?.abonentData;
        if (isMahallaBlockedForPetition(primaryAbonent?.mahallaId)) {
          toast.error(BLOCKED_MAHALLA_PETITION_MESSAGE);
          return;
        }
        setPrintAbonentData(primaryAbonent);

        const mahallaPromise = primaryAbonent?.mahallaId
          ? api.get('/billing/get-mfy-by-id/' + primaryAbonent.mahallaId).then((r) => setPrintMahalla(r.data))
          : Promise.resolve(setPrintMahalla(null));

        let dublicatPromise = Promise.resolve();
        if (
          (targetAriza.document_type === 'dvaynik' || targetAriza.document_type === 'yashovchi_kuchirish') &&
          targetAriza.ikkilamchi_licshet
        ) {
          dublicatPromise = api.get('/billing/get-abonent-data-by-licshet/' + targetAriza.ikkilamchi_licshet).then(async (dubRes) => {
            const dubAbonent = dubRes.data?.abonentData;
            setPrintAbonentData2(dubAbonent);
            if (dubAbonent?.mahallaId) {
              const dubMahalla = await api.get('/billing/get-mfy-by-id/' + dubAbonent.mahallaId);
              setPrintMahalla2(dubMahalla.data);
            }
          });
        }

        await Promise.all([mahallaPromise, dublicatPromise]);
        setPrintAriza(targetAriza);
        setShowPrintSection(true);
      } catch (error: any) {
        console.error(error);
        toast.error(error?.response?.data?.message || t('messages.error', 'Xatolik kuzatildi'));
      } finally {
        setPrintingId(null);
      }
    },
    [t]
  );

  const handleUpdateFromBilling = async () => {
    if (!ariza_id) return;
    try {
      setIsUpdatingFromBilling(true);
      const newAriza = (await api.put('/arizalar/update-from-billing/' + ariza_id)).data.ariza;
      try {
        if (newAriza?.aktInfo?.fileId) {
          const base64File = (
            await api.get('/billing/get-file/', {
              params: { file_id: newAriza.aktInfo.fileId }
            })
          ).data.file;
          setAktFileURL(base64File);
        }
      } catch (e) {}
      setAriza(newAriza);
      toast.success(t('messages.success', 'Yangilandi!'));
    } catch (error) {
      console.error(error);
      toast.error(t('messages.error', 'Xatolik yuz berdi!'));
    } finally {
      setIsUpdatingFromBilling(false);
    }
  };

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchDocNumber.trim()) return;

    try {
      setIsLoading(true);
      const res = (
        await api.get('/arizalar', {
          params: { document_number: searchDocNumber.trim() }
        })
      ).data?.data;

      if (!res || res.length === 0) {
        toast.error(t('recalculationDetailPage.notFound', 'Ariza topilmadi'));
      } else {
        navigate(`/billing/recalculation/${res[0]._id}`);
        setSearchDocNumber('');
      }
    } catch (error) {
      toast.error(t('messages.error', 'Xatolik yuz berdi'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {/* Top Header Card */}
      <Card
        sx={{
          p: 1.5,
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 2,
          boxShadow: 'none',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5
        }}
      >
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <Tooltip title={t('tableActions.back', 'Ortga')}>
            <IconButton onClick={() => navigate('/billing/recalculation')} color="primary" size="small">
              <ArrowBack />
            </IconButton>
          </Tooltip>

          <Divider orientation="vertical" flexItem sx={{ height: 24, alignSelf: 'center' }} />

          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Typography variant="h4" sx={{ fontWeight: 700 }}>
              #{ariza?.document_number || '---'}
            </Typography>

            {ariza?.status && (
              <Chip
                label={String(t(`petitionStatus.${ariza.status}`, ariza.status))}
                color={ariza.status === 'tasdiqlangan' ? 'success' : ariza.status === 'bekor qilindi' ? 'error' : 'primary'}
                size="small"
                sx={{ fontWeight: 600 }}
              />
            )}

            {ariza?.licshet && (
              <Chip
                label={ariza.licshet}
                size="small"
                variant="outlined"
                sx={{ fontFamily: 'monospace', fontWeight: 600 }}
              />
            )}
          </Stack>
        </Stack>

        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
          <Tooltip title={t('recalculationDetailPage.updateFromTozamakon', 'Tozamakon tizimidan yangilash')}>
            <span>
              <Button
                variant="outlined"
                color="success"
                size="small"
                startIcon={isUpdatingFromBilling ? <CircularProgress size={16} /> : <RestartAlt />}
                onClick={handleUpdateFromBilling}
                disabled={isUpdatingFromBilling}
              >
                {t('buttons.update', 'Yangilash')}
              </Button>
            </span>
          </Tooltip>

          <Button
            variant="contained"
            color="primary"
            size="small"
            startIcon={<PublishedWithChanges />}
            onClick={() => setShowModal(true)}
          >
            {t('recalculationDetailPage.reAct', 'Qayta akt qilish')}
          </Button>

          <Tooltip title={t('recalculationDetailPage.viewImages', 'Biriktirilgan rasmlar')}>
            <Badge
              badgeContent={(ariza?.tempPhotos || []).length}
              color="error"
              showZero={false}
              sx={{
                '& .MuiBadge-badge': {
                  fontWeight: 700,
                  fontSize: '0.75rem'
                }
              }}
            >
              <Button
                variant="outlined"
                color="secondary"
                size="small"
                startIcon={<CollectionsOutlined />}
                onClick={() => setAttachedImagesModalOpen(true)}
              >
                {t('recalculationDetailPage.images', 'Rasmlar')}
              </Button>
            </Badge>
          </Tooltip>

          <Button
            variant="outlined"
            size="small"
            startIcon={<AddPhotoAlternateOutlined />}
            onClick={() => setPasteImgModalOpen(true)}
          >
            {t('recalculationDetailPage.attachImage', 'Rasm biriktirish')}
          </Button>

          <Box component="form" onSubmit={handleSearchSubmit}>
            <TextField
              placeholder={t('recalculationDetailPage.searchAnother', 'Boshqa ariza №')}
              value={searchDocNumber}
              onChange={(e) => setSearchDocNumber(e.target.value)}
              size="small"
              type="number"
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchOutlined fontSize="small" color="action" />
                    </InputAdornment>
                  )
                }
              }}
              sx={{ width: { xs: 130, sm: 160 } }}
            />
          </Box>
        </Stack>
      </Card>

      {(ariza?.inspectorReview || ariza?.inspectorConfirmation) && (
        <Box sx={{ mb: 2 }}>
          <InspectorReviewCard review={ariza.inspectorReview} confirmation={ariza.inspectorConfirmation} />
        </Box>
      )}

      {/* Tabs Switcher */}
      <Box sx={{ borderBottom: '1px solid', borderColor: 'divider' }}>
        <Tabs
          value={currentTab}
          onChange={(e, val) => setCurrentTab(val)}
          sx={{
            minHeight: 44,
            '& .MuiTab-root': {
              minHeight: 44,
              py: 1,
              fontWeight: 700,
              fontSize: '0.9rem'
            }
          }}
        >
          <Tab value="audit" label="Viloyat tekshiruvi & Hisob-kitob auditi" />
          <Tab value="dhj" label={t('recalculationDetailPage.tabDhj', 'Davriy Harakatlar (DHJ)')} />
          <Tab value="aktInfo" label={t('recalculationDetailPage.tabInfo', 'Akt Ma‘lumotlari')} />
          <Tab value="calculator" label={t('recalculationDetailPage.tabCalc', 'Kalkulyator')} />
        </Tabs>
      </Box>

      {/* Main Content Layout */}
      {currentTab === 'audit' ? (
        <ArizaAuditBreakdown
          ariza={ariza}
          aktFileURL={aktFileURL}
          onOpenRejectDialog={handleOpenRejectDialog}
          onMoveToInbox={handleMoveToInbox}
          onPrint={handlePrint}
          printingId={printingId}
          onReloadList={fetchData}
          onOpenActChanger={() => setShowModal(true)}
          onOpenImageModal={() => setAttachedImagesModalOpen(true)}
        />
      ) : (
        <Grid container spacing={2}>
          {/* Left Section (DHJ Table / Akt Info / Calculator) */}
          <Grid size={{ xs: 12, lg: 5 }}>
            <Card
              sx={{
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 2,
                boxShadow: 'none',
                height: 'calc(100vh - 260px)',
                minHeight: 520,
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden'
              }}
            >
              <Box sx={{ flex: 1, p: currentTab === 'dhj' ? 0 : 1.5, overflowY: currentTab === 'dhj' ? 'hidden' : 'auto', display: 'flex', flexDirection: 'column' }}>
                {currentTab === 'dhj' && <AuditDHJTable ariza={ariza} maxHeight="calc(100vh - 360px)" />}
                {currentTab === 'aktInfo' && <AktInfoCard />}
                {currentTab === 'calculator' && <Recalculate />}
              </Box>
            </Card>
          </Grid>

          {/* Right Section (Full PDF Document Viewer) */}
          <Grid size={{ xs: 12, lg: 7 }}>
            <Box sx={{ height: 'calc(100vh - 260px)', minHeight: 520 }}>
              <PDFViewer base64String={aktFileURL} />
            </Box>
          </Grid>
        </Grid>
      )}

      {/* Modals */}
      {showModal && <AktChangerModal onClose={() => setShowModal(false)} />}
      <PasteImageDialog open={pasteImgModalOpen} setOpen={setPasteImgModalOpen} />
      {attachedImagesModalOpen && (
        <AttachedImagesModal
          open={attachedImagesModalOpen}
          onClose={() => setAttachedImagesModalOpen(false)}
        />
      )}
      <RejectPetitionDialog
        open={rejectDialogOpen}
        onClose={() => setRejectDialogOpen(false)}
        onConfirm={handleConfirmReject}
        documentNumber={selectedRowForReject?.document_number || selectedRowForReject?.documentNumber}
      />
      <PrintSection
        show={showPrintSection}
        setShowPrintSection={setShowPrintSection}
        aniqlanganYashovchiSoni={parseInt(printAriza?.next_prescribed_cnt || '0')}
        documentType={printAriza?.document_type}
        ariza={printAriza}
        muzlatiladi={printAriza?.muzlatiladi}
        recalculationPeriods={printAriza?.recalculationPeriods}
        abonentData={printAbonentData}
        abonentData2={printAbonentData2}
        mahalla={printMahalla}
        mahalla2={printMahalla2}
      />
    </Box>
  );
}

export default AbonentPetition;
