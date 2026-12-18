import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  Box,
  Card,
  Grid,
  Tab,
  Tabs,
  Paper,
  Typography,
  Divider,
  Chip,
  IconButton,
  useTheme
} from '@mui/material';
import {
  CompareArrowsOutlined,
  PersonOutlineOutlined,
  GroupOutlined,
  DeleteOutlined as DeleteOutline,
  SwapHorizOutlined,
  NoteAddOutlined as NoteAddOutlinedIcon,
  UploadFileOutlined,
  ReceiptLongOutlined,
  FactCheckOutlined
} from '@mui/icons-material';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import dayjs from 'dayjs';
import { toast } from 'react-toastify';
import api from 'utils/api';

import { useStore } from './useStore';
import InputForm from './InputForm';
import DHJTable from './DHJTable';
import Recalculate from '../../../ui-component/cards/RecalculatorAbonent';
import RecalculationPeriodsList from './RecalculationPeriodsList';
import MultiStageRecalculator from './MultiStageRecalculator';
import { InhabitantTransferSummary } from './InhabitantTransfer';
import PrintSection from './PrintSection';
import PasteImageDialog from './PasteImageDialog';
import PrintAbonentCard from '../Abonent/modals/PrintAbonentCard';
import ViloyatTekshiruviView from '../AbonentPetitions/components/ViloyatTekshiruviView';
import RejectPetitionDialog from '../AbonentPetitions/RejectPetitionDialog';
import { usePageTour, getCreateAbonentPetitionSteps } from '../../../ui-component/tour';

function CreateAbonentPetition() {
  const navigate = useNavigate();
  const { startTour } = usePageTour({
    tourKey: 'create_abonent_petition',
    steps: getCreateAbonentPetitionSteps,
    autoStart: true,
    delayMs: 700
  });
  const {
    aktType,
    setAktType,
    abonentData,
    abonentData2,
    showPrintSection,
    setShowPrintSection,
    mahalla,
    mahallaDublicat,
    yashovchiSoniInput,
    setInitialState,
    ariza,
    muzlatiladi,
    recalculationPeriods,
    pasteImageDialogOpen,
    setPasteImageDialogOpen,
    setAbonentData,
    ui,
    setAbonentCardOpenState,
    dublicateRelation,
    moneyTransferAmount,
    shouldBeMoneyTransfer,
    transferCreditors,
    transferDebitorAmount,
    transferReason,
    removeTransferCreditor,
    recalcMode
  } = useStore();

  const theme = useTheme();
  const { t } = useTranslation();
  const location = useLocation();
  const data = location.state?.abonentData;

  // Dvoynik rejimidagi DHJ tab holati
  const [dvaynikTab, setDvaynikTab] = useState<'main' | 'dublicate' | 'both'>('main');
  // Pul ko'chirish rejimidagi markaziy tab holati
  const [moneyTransferCenterTab, setMoneyTransferCenterTab] = useState<'distribution' | 'dhj'>('distribution');

  const searchParams = new URLSearchParams(location.search);
  const isAuditTab = searchParams.get('tab') === 'audit';
  const editArizaId = searchParams.get('editArizaId');
  const activeNavTab = isAuditTab && !editArizaId ? 2 : 0;

  const isEditingRecalc = useStore((s) => s.isEditingRecalc);
  const editingAriza = useStore((s) => s.editingAriza);
  const startEditArizaRecalc = useStore((s) => s.startEditArizaRecalc);

  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [selectedRowForReject, setSelectedRowForReject] = useState<any>(null);
  const [auditPeriod, setAuditPeriod] = useState<string>(searchParams.get('period') || dayjs().format('YYYY-MM'));
  const [printingId, setPrintingId] = useState<string | null>(null);
  const [auditHeaderRightEl, setAuditHeaderRightEl] = useState<HTMLDivElement | null>(null);

  const handleOpenRejectDialog = (row: any) => {
    setSelectedRowForReject(row);
    setRejectDialogOpen(true);
  };

  const handleConfirmReject = async (canceling_description: string) => {
    if (!selectedRowForReject?._id) return;
    try {
      await api.post('/arizalar/cancel', {
        _id: selectedRowForReject._id,
        canceling_description
      });
      toast.success(t('messages.success', 'Ariza bekor qilindi'));
      setRejectDialogOpen(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || t('messages.error', 'Xatolik kuzatildi'));
    }
  };

  const handleMoveToInbox = async (_id: string) => {
    try {
      await api.put('/arizalar/move-to-inbox/' + _id);
      toast.success(t('messages.success', 'Muvaffaqiyatli qabul qilindi'));
    } catch (err: any) {
      toast.error(err?.response?.data?.message || t('messages.error', 'Xatolik kuzatildi'));
    }
  };

  const handlePrint = async (_id: string) => {
    try {
      setPrintingId(_id);
      const res = await api.get('/arizalar/' + _id);
      const a = res.data?.ariza;
      if (!a) throw new Error('Ariza topilmadi');

      const storeState = useStore.getState();
      storeState.setAriza?.(a);
      if (a.document_type) storeState.setAktType?.(a.document_type);
      storeState.setDublicateRelation?.(a.dublicateRelation || '');
      storeState.setMoneyTransferAmount?.(String(a.moneyTransferAmount ?? a.aktSummasi ?? 0));
      storeState.setShouldBeMoneyTransfer?.(Boolean(a.shouldBeMoneyTransfer));

      // Abonent va mahalla ma'lumotlarini to'liq yuklash (dalolatnoma maydonlari bo'sh chiqmasligi uchun)
      const fallbackAbonent: any = {
        id: a.abonentId,
        accountNumber: a.licshet,
        fullName: a.fullName || a.fio || '',
        address: a.address || a.manzil || '',
        mahallaId: a.mahallaId,
        house: { inhabitantCnt: a.current_prescribed_cnt }
      };
      let fullAbonent: any = null;
      try {
        if (a.abonentId) {
          const abRes = await api.get(`/billing/get-abonent-details/${a.abonentId}`, { headers: { 'hide-error': true } });
          if (abRes.data) fullAbonent = abRes.data;
        }
        if (!fullAbonent && a.licshet) {
          const abRes = await api.get(`/billing/get-abonent-data-by-licshet/${encodeURIComponent(a.licshet)}`, {
            headers: { 'hide-error': true }
          });
          if (abRes.data?.abonentData) fullAbonent = abRes.data.abonentData;
        }
      } catch {
        // ignore
      }
      const mergedAbonent = fullAbonent
        ? {
            ...fallbackAbonent,
            ...fullAbonent,
            house: { ...fallbackAbonent.house, ...fullAbonent.house }
          }
        : fallbackAbonent;
      storeState.setAbonentData?.(mergedAbonent);

      if (a.ikkilamchi_licshet) {
        let ab2: any = {
          id: a.ikkilamchi_abonent_id,
          accountNumber: a.ikkilamchi_licshet,
          fullName: a.ikkilamchi_fio || a.ikkilamchi_fullName || '',
          address: a.ikkilamchi_manzil || ''
        };
        try {
          const ab2Res = a.ikkilamchi_abonent_id
            ? await api.get(`/billing/get-abonent-details/${a.ikkilamchi_abonent_id}`, { headers: { 'hide-error': true } })
            : await api.get(`/billing/get-abonent-data-by-licshet/${encodeURIComponent(a.ikkilamchi_licshet)}`, {
                headers: { 'hide-error': true }
              });
          const resolvedAb2 = ab2Res.data?.abonentData || ab2Res.data;
          if (resolvedAb2?.fullName || resolvedAb2?.accountNumber) {
            ab2 = { ...ab2, ...resolvedAb2 };
          }
        } catch {
          // ignore
        }
        storeState.setAbonentData2?.(ab2);
      }

      const targetMahallaId = a.mahallaId || mergedAbonent?.mahallaId || mergedAbonent?.house?.mahallaId;
      if (targetMahallaId) {
        try {
          const mfyRes = await api.get(`/billing/get-mfy-by-id/${targetMahallaId}`, { headers: { 'hide-error': true } });
          if (mfyRes.data?.data) {
            storeState.setMahalla?.(mfyRes.data.data);
          }
        } catch {
          // ignore
        }
      }

      // setAbonentData yashovchiSoniInput va recalculationPeriods ni joriy holatga qaytarib qo'ymasligi uchun arizadagi qiymatlarni oxirida o'rnatamiz
      if (a.next_prescribed_cnt !== undefined && a.next_prescribed_cnt !== null) {
        storeState.setYashovchiSoniInput?.(String(a.next_prescribed_cnt));
      }
      if (Array.isArray(a.recalculationPeriods)) {
        storeState.setRecalculationPeriods?.(a.recalculationPeriods);
      }

      setShowPrintSection(true);
    } catch (err: any) {
      toast.error(err?.message || 'Xatolik yuz berdi');
    } finally {
      setPrintingId(null);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const eId = params.get('editArizaId');
    if (eId) {
      startEditArizaRecalc(eId);
    } else {
      setInitialState();
      if (data) {
        setAbonentData(data);
      }
      if (params.get('type') === 'pul_kuchirish') {
        setAktType('pul_kuchirish');
      }
    }
  }, [location.search]);

  const moneyTransferRows = [
    ...(abonentData.accountNumber
      ? [
          {
            id: 'debitor',
            accountNumber: abonentData.accountNumber,
            fullName: abonentData.fullName || '—',
            role: "Debitor (Mablag' beruvchi)",
            mahallaName: abonentData.mahallaName || '—',
            kSaldo: abonentData.balance?.kSaldo || 0,
            amount: Number(transferDebitorAmount) || 0,
            type: 'debitor'
          }
        ]
      : []),
    ...transferCreditors.map((c, i) => ({
      id: `creditor-${c.id || i}`,
      accountNumber: c.accountNumber,
      fullName: c.fullName,
      role: "Kreditor (Mablag' oluvchi)",
      mahallaName: c.mahallaName || '—',
      kSaldo: c.kSaldo,
      amount: c.amount,
      type: 'creditor',
      creditorId: c.id
    }))
  ];

  const moneyTransferColumns: GridColDef[] = [
    { field: 'accountNumber', headerName: 'Hisob raqami', flex: 1 },
    { field: 'fullName', headerName: 'Abonent F.I.Sh', flex: 1.3 },
    {
      field: 'role',
      headerName: 'Roli',
      flex: 1.2,
      renderCell: (params) => (
        <Chip
          size="small"
          label={params.value}
          color={params.row.type === 'debitor' ? 'error' : 'success'}
          variant="outlined"
          sx={{ fontWeight: 600, fontSize: '11px' }}
        />
      )
    },
    {
      field: 'kSaldo',
      headerName: 'Joriy saldo',
      flex: 0.9,
      type: 'number',
      renderCell: (params) => (
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {((params.value || 0) * -1).toLocaleString()} so'm
        </Typography>
      )
    },
    {
      field: 'amount',
      headerName: "O'tkazma summasi",
      flex: 1,
      type: 'number',
      renderCell: (params) => (
        <Typography
          variant="body2"
          sx={{
            fontWeight: 800,
            color: params.row.type === 'debitor' ? 'error.main' : 'success.main'
          }}
        >
          {params.row.type === 'debitor' ? '-' : '+'}
          {Number(params.value || 0).toLocaleString()} so'm
        </Typography>
      )
    },
    {
      field: 'actions',
      headerName: '',
      width: 60,
      renderCell: (params) =>
        params.row.type === 'creditor' ? (
          <IconButton size="small" color="error" onClick={() => removeTransferCreditor(params.row.creditorId)}>
            <DeleteOutline fontSize="small" />
          </IconButton>
        ) : null
    }
  ];

  return (
    <Box sx={{ minHeight: 'calc(100vh - 120px)' }} id="tour-petition-header">
      {/* 2-Bosqichli Yagona Navigatsiya */}
      <Card
        elevation={0}
        sx={{
          mb: 1.5,
          px: 1.5,
          py: 0.8,
          borderRadius: 2.5,
          border: '1px solid',
          borderColor: 'divider',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1
        }}
      >
        <Tabs
          value={activeNavTab}
          onChange={(_, val) => {
            if (val === 1) {
              navigate('/billing/importAbonentPetition');
            } else if (val === 2) {
              navigate('/billing/createAbonentAriza?tab=audit');
            } else {
              navigate('/billing/createAbonentAriza');
            }
          }}
          textColor="primary"
          indicatorColor="primary"
          sx={{ minHeight: 36 }}
        >
          <Tab
            icon={<NoteAddOutlinedIcon fontSize="small" />}
            iconPosition="start"
            label={t('1. Ariza shakllantirish (Yaratish)')}
            sx={{ textTransform: 'none', fontWeight: activeNavTab === 0 ? 700 : 600, fontSize: '13px', minHeight: 36 }}
          />
          <Tab
            icon={<UploadFileOutlined fontSize="small" />}
            iconPosition="start"
            label={t('2. Arizalarni kiritish (Tozamakon ijrosi)')}
            sx={{ textTransform: 'none', fontWeight: activeNavTab === 1 ? 700 : 600, fontSize: '13px', minHeight: 36, cursor: 'pointer' }}
          />
          <Tab
            icon={<FactCheckOutlined fontSize="small" />}
            iconPosition="start"
            label="3. Tekshirish & Audit"
            sx={{ textTransform: 'none', fontWeight: activeNavTab === 2 ? 700 : 600, fontSize: '13px', minHeight: 36, cursor: 'pointer' }}
          />
        </Tabs>

        {activeNavTab === 2 ? (
          <Box ref={setAuditHeaderRightEl} sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }} />
        ) : (
          <Chip
            label={
              isEditingRecalc
                ? `Rejim: Qayta hisob-kitobni tahrirlash (№${editingAriza?.document_number || editingAriza?._id?.slice(-6)})`
                : aktType === 'pul_kuchirish'
                  ? "Rejim: Pul ko'chirish"
                  : aktType
                    ? `Rejim: ${t(`documentTypes.${aktType}`, aktType)}`
                    : 'Ariza yaratish'
            }
            color={isEditingRecalc ? 'warning' : aktType === 'pul_kuchirish' ? 'secondary' : 'primary'}
            variant={isEditingRecalc ? 'filled' : 'outlined'}
            sx={{ fontWeight: 700, fontSize: '11px', height: 26 }}
          />
        )}
      </Card>

      {/* Chop etish va modallar */}
      <PrintSection
        show={showPrintSection}
        aniqlanganYashovchiSoni={parseInt(yashovchiSoniInput) || 0}
        abonentData={abonentData}
        abonentData2={abonentData2}
        documentType={aktType}
        mahalla={mahalla}
        mahalla2={mahallaDublicat}
        ariza={ariza}
        setShowPrintSection={setShowPrintSection}
        muzlatiladi={muzlatiladi}
        recalculationPeriods={recalculationPeriods}
        dublicateRelation={dublicateRelation}
        moneyTransferAmount={moneyTransferAmount}
        shouldBeMoneyTransfer={shouldBeMoneyTransfer}
      />

      <PrintAbonentCard
        open={ui.abonentCardOpenState}
        onClose={() => setAbonentCardOpenState(false)}
        fetchParams={{
          accountNumber: ui.globalAbonentAccountNumber,
          residentId:
            ui.globalAbonentAccountNumber === abonentData.accountNumber && abonentData.id
              ? abonentData.id
              : ui.globalAbonentAccountNumber === abonentData2.accountNumber && abonentData2.id
                ? abonentData2.id
                : undefined
        }}
      />

      <PasteImageDialog open={pasteImageDialogOpen} setOpen={setPasteImageDialogOpen} />

      {activeNavTab === 2 ? (
        <Box sx={{ mt: 1 }}>
          <ViloyatTekshiruviView
            period={auditPeriod}
            onPeriodChange={(p) => setAuditPeriod(p)}
            onOpenRejectDialog={handleOpenRejectDialog}
            onMoveToInbox={handleMoveToInbox}
            onPrint={handlePrint}
            printingId={printingId}
            onReload={() => {}}
            selectedIdFromUrl={searchParams.get('selectedId')}
            headerRightTarget={auditHeaderRightEl}
          />
        </Box>
      ) : (
        /* 3 ta yonma-yon ustunli Tartib: Forma kengaytirilgan, qulay mobil-ilova mutanosibligi */
        <Grid container spacing={1.5} sx={{ height: { xs: 'auto', md: 'calc(100vh - 180px)' } }}>
        {/* 1-Ustun (Chapda): Ariza shakllantirish formasi (Keng va erkin) */}
        <Grid size={{ xs: 12, md: 5, lg: 4.8 }} sx={{ height: { xs: 'auto', md: '100%' } }}>
          <InputForm onStartTour={startTour} />
        </Grid>

        {/* 2-Ustun (Markazda): DHJ jadvali yoki Pul taqsimoti jadvali */}
        <Grid size={{ xs: 12, md: 4.6, lg: 4.8 }} sx={{ height: { xs: 'auto', md: '100%' } }}>
          <Card
            elevation={2}
            sx={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              borderRadius: 3,
              p: 1.5,
              gap: 1.2,
              bgcolor: 'background.paper',
              overflow: 'hidden'
            }}
          >
            {aktType === 'pul_kuchirish' ? (
              <>
                <Box
                  sx={{
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 1
                  }}
                >
                  <Tabs
                    value={moneyTransferCenterTab}
                    onChange={(_, val) => setMoneyTransferCenterTab(val)}
                    textColor="primary"
                    indicatorColor="primary"
                    sx={{ minHeight: 34 }}
                  >
                    <Tab
                      value="distribution"
                      icon={<SwapHorizOutlined fontSize="small" />}
                      iconPosition="start"
                      label={t("Mablag' taqsimoti jadvali")}
                      sx={{ textTransform: 'none', fontWeight: 600, fontSize: '12px', minHeight: 34, py: 0.3 }}
                    />
                    <Tab
                      value="dhj"
                      icon={<PersonOutlineOutlined fontSize="small" />}
                      iconPosition="start"
                      label={t('Debitor DHJ tarixi')}
                      sx={{ textTransform: 'none', fontWeight: 600, fontSize: '12px', minHeight: 34, py: 0.3 }}
                    />
                  </Tabs>

                  <Chip
                    label={`Jami o'tkazma: ${(Number(transferDebitorAmount) || 0).toLocaleString()} so'm`}
                    color="primary"
                    size="small"
                    sx={{ fontWeight: 700 }}
                  />
                </Box>

                <Divider />

                <Box sx={{ flex: 1, minHeight: 0, position: 'relative' }}>
                  <Box sx={{ height: '100%', display: moneyTransferCenterTab === 'distribution' ? 'block' : 'none' }}>
                    <DataGrid
                      rows={moneyTransferRows}
                      columns={moneyTransferColumns}
                      hideFooter
                      density="compact"
                      disableRowSelectionOnClick
                      sx={{
                        height: '100%',
                        border: 'none',
                        '& .MuiDataGrid-row:hover': { bgcolor: 'action.hover' }
                      }}
                    />
                  </Box>
                  <Box sx={{ height: '100%', display: moneyTransferCenterTab === 'dhj' ? 'block' : 'none' }}>
                    <DHJTable abonentData={abonentData} label={t('Debitor DHJ jadvali')} />
                  </Box>
                </Box>
              </>
            ) : aktType === 'yashovchi_kuchirish' ? (
              <InhabitantTransferSummary />
            ) : (
              <>
                {/* Tepada: Sana tanlash va Debitor/Kreditor paneli */}
                <Box sx={{ flexShrink: 0 }}>
                  {aktType === 'cancelContract' ? (
                    // Qayta hisob kerak emas: akt kiritilganda saldo va yashovchi soni 0 ga keltiriladi
                    <Alert severity="info" sx={{ py: 0.5 }}>
                      {t("Shartnoma bekor qilinganda qayta hisob davri tanlanmaydi: akt kiritilayotganda yashovchi soni va saldo avtomatik 0 ga keltiriladi.")}
                    </Alert>
                  ) : aktType === 'odam_soni' && recalcMode === 'kop_bosqichli' ? (
                    <MultiStageRecalculator />
                  ) : (
                    <Recalculate />
                  )}
                </Box>

                <Divider />

                {/* Pastda: To'liq DHJ Jadvali */}
                <Box id="tour-dhj-table" sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
                  {aktType === 'dvaynik' ? (
                    <>
                      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 1, flexShrink: 0 }}>
                        <Tabs
                          value={dvaynikTab}
                          onChange={(_, val) => setDvaynikTab(val)}
                          textColor="primary"
                          indicatorColor="primary"
                          sx={{ minHeight: 34 }}
                        >
                          <Tab
                            value="main"
                            icon={<PersonOutlineOutlined fontSize="small" />}
                            iconPosition="start"
                            label={`1. ${t('Asosiy DHJ')}`}
                            sx={{ textTransform: 'none', fontWeight: 600, fontSize: '12px', minHeight: 34, py: 0.3 }}
                          />
                          <Tab
                            value="dublicate"
                            icon={<GroupOutlined fontSize="small" />}
                            iconPosition="start"
                            label={`2. ${t('Ikkilamchi DHJ')}`}
                            sx={{ textTransform: 'none', fontWeight: 600, fontSize: '12px', minHeight: 34, py: 0.3 }}
                          />
                          <Tab
                            value="both"
                            icon={<CompareArrowsOutlined fontSize="small" />}
                            iconPosition="start"
                            label={t('Ikkalasini solishtirish')}
                            sx={{ textTransform: 'none', fontWeight: 600, fontSize: '12px', minHeight: 34, py: 0.3 }}
                          />
                        </Tabs>
                      </Box>

                      <Box sx={{ flex: 1, minHeight: 0 }}>
                        {dvaynikTab === 'main' && <DHJTable abonentData={abonentData} />}
                        {dvaynikTab === 'dublicate' && <DHJTable abonentData={abonentData2} isSecondary />}
                        {dvaynikTab === 'both' && (
                          <Grid container spacing={1} sx={{ height: '100%' }}>
                            <Grid size={{ xs: 12, md: 6 }} sx={{ height: '100%' }}>
                              <Paper
                                elevation={0}
                                sx={{ p: 1, border: '1px solid', borderColor: 'primary.light', borderRadius: 2, height: '100%' }}
                              >
                                <DHJTable abonentData={abonentData} label={t('Asosiy hisob')} />
                              </Paper>
                            </Grid>
                            <Grid size={{ xs: 12, md: 6 }} sx={{ height: '100%' }}>
                              <Paper
                                elevation={0}
                                sx={{ p: 1, border: '1px solid', borderColor: 'warning.light', borderRadius: 2, height: '100%' }}
                              >
                                <DHJTable abonentData={abonentData2} label={t('Ikkilamchi hisob')} isSecondary />
                              </Paper>
                            </Grid>
                          </Grid>
                        )}
                      </Box>
                    </>
                  ) : (
                    <Box sx={{ flex: 1, minHeight: 0 }}>
                      <DHJTable abonentData={abonentData} />
                    </Box>
                  )}
                </Box>
              </>
            )}
          </Card>
        </Grid>

        {/* 3-Ustun (O'ngda): Qo'shilgan hisob-kitoblar ro'yxati */}
        <Grid size={{ xs: 12, md: 2.4, lg: 2.4 }} sx={{ height: { xs: 'auto', md: '100%' } }}>
          <RecalculationPeriodsList />
        </Grid>
      </Grid>
      )}

      <RejectPetitionDialog
        open={rejectDialogOpen}
        onClose={() => setRejectDialogOpen(false)}
        onConfirm={handleConfirmReject}
        documentNumber={selectedRowForReject?.document_number || selectedRowForReject?.documentNumber}
      />
    </Box>
  );
}

export default CreateAbonentPetition;
