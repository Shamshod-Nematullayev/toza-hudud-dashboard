import React, { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import {
  Alert,
  Box,
  Button,
  Card,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Radio,
  RadioGroup,
  Select,
  Skeleton,
  Stack,
  Switch,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Badge,
  Tooltip,
  Typography,
  useTheme
} from '@mui/material';
import api from 'utils/api';
import {
  AccountCircle,
  AddPhotoAlternate,
  ArrowForward,
  CheckCircleOutlined as CheckCircleOutline,
  CreditCard,
  DeleteOutlined as DeleteOutline,
  DirectionsCar,
  Group,
  Home,
  LocationOn,
  Person,
  PersonAdd,
  PersonRemove,
  RestartAlt,
  ScreenRotationAlt,
  Send,
  WarningAmber,
  Public as PublicIcon,
  Business as BusinessIcon,
  UploadFileOutlined,
  EditCalendarOutlined,
  SaveOutlined,
  LockOutlined
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  aktType,
  buildMahalladaMavjudEmasAsos,
  cancelContractReasons,
  CancelContractReason,
  defaultAbonentData,
  dublicateRelations,
  DEFAULT_GPS_REASON,
  useStore,
  validateKuchirish
} from './useStore';
import AccountNumberInput from 'ui-component/AccountNumberInput';
import { documentTypes, isMahallaBlockedForPetition, BLOCKED_MAHALLA_PETITION_MESSAGE } from 'store/constant';
import { InhabitantTransferFields } from './InhabitantTransfer';
import GpsLocationField from './GpsLocationField';
import { TourHelpButton } from 'ui-component/tour';

interface InputFormProps {
  onStartTour?: () => void;
}

// Hisob raqam bo'yicha abonent qidirilayotganda / xato bo'lganda ko'rsatiladigan blok
function AbonentLookupFeedback({ loading, error, onRetry }: { loading: boolean; error?: string | null; onRetry?: () => void }) {
  if (loading) {
    return (
      <Paper
        elevation={0}
        role="status"
        aria-live="polite"
        sx={{ mt: 1.5, p: 1.75, borderRadius: 2, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}
      >
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1 }}>
          <CircularProgress size={16} />
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
            Abonent ma'lumotlari yuklanmoqda…
          </Typography>
        </Stack>
        <Skeleton variant="text" width="60%" height={24} />
        <Skeleton variant="text" width="85%" />
        <Skeleton variant="text" width="40%" />
      </Paper>
    );
  }
  if (!error) return null;
  return (
    <Alert
      severity="error"
      sx={{ mt: 1.5, borderRadius: 2 }}
      action={
        onRetry && (
          <Button color="inherit" size="small" onClick={onRetry} sx={{ textTransform: 'none', fontWeight: 600 }}>
            Qayta urinish
          </Button>
        )
      }
    >
      {error}
    </Alert>
  );
}

export default function InputForm({ onStartTour }: InputFormProps) {
  const {
    gpsLocation,
    gpsLocationRequired,
    gpsReason,
    setGpsReason,
    recalcMode,
    setRecalcMode,
    aktType,
    setAktType,
    abonentData,
    setAbonentData,
    abonentData2,
    setAbonentData2,
    recalculationPeriods,
    setRecalculationPeriods,
    yashovchiSoniInput,
    setYashovchiSoniInput,
    setPasteImageDialogOpen,
    images,
    muzlatiladi,
    setMuzlatiladi,
    setImages,
    aktSumma,
    setAktSumma,
    createAriza,
    isCreatingAriza,
    updateAbonentDataByAccNum,
    searchAllAccountsAbonent,
    cancelAbonentLookup,
    abonentLookup,
    isGlobalAbonent,
    isGlobalAbonent2,
    notFoundInCompanyMain,
    notFoundInCompanyDublicate,
    isSearchingGlobalMain,
    isSearchingGlobalDublicate,
    getAutoMobile,
    autoMobile,
    shouldBeMoneyTransfer,
    setShouldBeMoneyTransfer,
    dublicateRelation,
    setDublicateRelation,
    moneyTransferAmount,
    setMoneyTransferAmount,
    setAbonentCardOpenState,
    setGlobalAbonentAccountNumber,
    transferReason,
    setTransferReason,
    transferCreditors,
    setTransferCreditors,
    addTransferCreditor,
    removeTransferCreditor,
    selectedApplicantId,
    setSelectedApplicantId,
    transferDebitorAmount,
    setTransferDebitorAmount,
    transferComment,
    setTransferComment,
    kuchirish,
    bekorQilish,
    mahalla,
    setBekorQilish,
    isEditingRecalc,
    editingAriza,
    cancelEditArizaRecalc,
    saveEditedArizaRecalc,
    isSavingEditedAriza,
    dhjResidentId,
    isDhjLoading,
    isDhjFullyLoaded,
    dhjError,
    triggerDhjReload,
    dhjResidentId2,
    isDhj2FullyLoaded,
    hisoblandiJadval
  } = useStore();

  const theme = useTheme();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const location = useLocation();
  const abonentInputData = location.state?.abonentData;

  const [accountNumber, setAccountNumber] = useState('');
  const [accountNumber2, setAccountNumber2] = useState('');
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  // Pul ko'chirish uchun lokal holat
  const [creditorAccount, setCreditorAccount] = useState('');
  const [creditorAmount, setCreditorAmount] = useState('');
  const [creditorAbonent, setCreditorAbonent] = useState<any>(null);
  const [creditorLoading, setCreditorLoading] = useState(false);
  const [creditorError, setCreditorError] = useState<string | null>(null);

  useEffect(() => {
    setCreditorAbonent(null);
    setCreditorError(null);
    if (creditorAccount.length !== 12) {
      setCreditorLoading(false);
      return;
    }
    // Hisob raqam o'zgarsa eski so'rov javobi e'tiborsiz qoldiriladi
    let cancelled = false;
    setCreditorLoading(true);
    api
      .get('/billing/get-abonent-data-by-licshet/' + creditorAccount)
      .then(({ data }) => {
        if (cancelled) return;
        if (data?.ok && data.abonentData) {
          setCreditorAbonent(data.abonentData);
        } else {
          setCreditorError(data?.message || 'Abonent ushbu tashkilot bazasida topilmadi');
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setCreditorError(err?.response?.data?.message || err?.message || 'Abonentni yuklashda xatolik yuz berdi');
      })
      .finally(() => {
        if (!cancelled) setCreditorLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [creditorAccount]);

  const handleAddCreditor = () => {
    if (!creditorAbonent || !creditorAccount || !creditorAmount || Number(creditorAmount) <= 0) {
      toast.error("Hisob raqami va summani to'g'ri kiriting");
      return;
    }
    if (creditorAbonent.id === abonentData.id) {
      toast.error("Debitor va kreditor bir xil hisob bo'lishi mumkin emas");
      return;
    }
    if (transferCreditors.some((c) => c.residentId === creditorAbonent.id)) {
      toast.error('Ushbu abonent allaqachon qo‘shilgan');
      return;
    }
    const newCreditor = {
      id: transferCreditors.length + 1,
      residentId: creditorAbonent.id,
      accountNumber: creditorAccount,
      fullName: creditorAbonent.fullName || `${creditorAbonent.citizen?.firstName || ''} ${creditorAbonent.citizen?.lastName || ''}`.trim(),
      amount: Number(creditorAmount),
      kSaldo: creditorAbonent.balance?.kSaldo || 0,
      phone: creditorAbonent.phone || '',
      mahallaName: creditorAbonent.mahallaName || ''
    };
    addTransferCreditor(newCreditor);
    if (!selectedApplicantId && transferReason === 'yanglish_tulov') {
      setSelectedApplicantId(creditorAbonent.id);
    }
    setCreditorAccount('');
    setCreditorAmount('');
    setCreditorAbonent(null);
  };

  const totalCreditorAmount = transferCreditors.reduce((acc, c) => acc + c.amount, 0);
  const debitorAmountNum = Number(transferDebitorAmount) || 0;
  const isAmountBalanced = debitorAmountNum > 0 && debitorAmountNum === totalCreditorAmount;

  // Ushbu abonentda TozaMakonda faol yoki tasdiqlanmagan aktlar mavjudligini tekshirish (ziddiyatlarni oldini olish uchun)
  const [pendingActsForResident, setPendingActsForResident] = useState<any[]>([]);
  const [checkingActs, setCheckingActs] = useState<boolean>(false);

  useEffect(() => {
    if (abonentData?.id && abonentData.id > 0) {
      setCheckingActs(true);
      api
        .get('/billing/get-abonent-acts/' + abonentData.id, { params: { residentId: abonentData.id } })
        .then(({ data }) => {
          if (data?.ok && Array.isArray(data.rows)) {
            const currentMonth = dayjs().format('YYYY-MM');
            const conflicts = data.rows.filter(
              (act: any) =>
                act.actStatus === 'NEW' ||
                (act.createdAt && String(act.createdAt).startsWith(currentMonth))
            );
            setPendingActsForResident(conflicts);
          } else {
            setPendingActsForResident([]);
          }
        })
        .catch(() => setPendingActsForResident([]))
        .finally(() => setCheckingActs(false));
    } else {
      setPendingActsForResident([]);
    }
  }, [abonentData?.id]);

  useEffect(() => {
    if (abonentInputData) {
      setAccountNumber(abonentInputData.accountNumber || '');
    }
  }, []);

  useEffect(() => {
    if (isEditingRecalc && editingAriza) {
      const acc = editingAriza.account_number || editingAriza.licshet || editingAriza.asosiy_licshet || '';
      if (acc) setAccountNumber(acc);
      const dAcc = editingAriza.dublicat_account_number || editingAriza.ikkilamchi_licshet || '';
      if (dAcc) setAccountNumber2(dAcc);
    }
  }, [isEditingRecalc, editingAriza]);

  useEffect(() => {
    if (muzlatiladi && aktType === 'gps') {
      setYashovchiSoniInput(0);
      return;
    }
    if (aktType === 'death') {
      const current = abonentData?.house?.inhabitantCnt || 0;
      setYashovchiSoniInput(Math.max(0, current - 1));
    } else if (aktType === 'odam_soni') {
      if (recalcMode === 'oddiy') {
        const initialCnt = Number(abonentData?.house?.inhabitantCnt || 0);
        const delta = recalculationPeriods.reduce((acc, p) => {
          if (typeof p.yashovchiDelta === 'number') return acc + p.yashovchiDelta;
          return acc + (p.periodType === 'debitor' ? 1 : -1);
        }, 0);
        setYashovchiSoniInput(Math.max(0, initialCnt + delta));
      }
      // 'kop_bosqichli' rejimida recalculationPeriods o'zgarganda yashovchiSoniInput qayta yozilmaydi (input qotib qolmasligi uchun)
    } else if (aktType === 'dvaynik' || aktType === 'viza') {
      setYashovchiSoniInput(abonentData?.house?.inhabitantCnt ?? '');
    }
  }, [aktType, recalcMode, abonentData, recalculationPeriods, muzlatiladi]);

  useEffect(() => {
    if (accountNumber.length === 12) {
      updateAbonentDataByAccNum(accountNumber, 'main');
    } else {
      cancelAbonentLookup('main');
      if (abonentData.accountNumber) setAbonentData(defaultAbonentData);
    }
  }, [accountNumber]);

  useEffect(() => {
    if (accountNumber2.length === 12) {
      updateAbonentDataByAccNum(accountNumber2, 'dublicate');
    } else {
      cancelAbonentLookup('dublicate');
      if (abonentData2.accountNumber) setAbonentData2(defaultAbonentData);
    }
  }, [accountNumber2]);

  useEffect(() => {
    if (aktType === 'gps' && abonentData.mahallaId) {
      getAutoMobile(abonentData.mahallaId);
    }
  }, [abonentData.mahallaId, aktType]);

  const handleClearConfirmed = () => {
    setAccountNumber('');
    setAccountNumber2('');
    setAbonentData(defaultAbonentData);
    setAbonentData2(defaultAbonentData);
    setYashovchiSoniInput('');
    setAktSumma({ total: 0, totalWithQQS: 0, withoutQQSTotal: 0 });
    setRecalculationPeriods([]);
    setImages([]);
    setAktType(null);
    setCreditorAccount('');
    setCreditorAmount('');
    setCreditorAbonent(null);
    setTransferDebitorAmount('');
    setTransferCreditors([]);
    setSelectedApplicantId('');
    setTransferReason('ortiqcha_tulov');
    setTransferComment('');
    setClearConfirmOpen(false);
  };

  const handleSwapIconButtonClick = () => {
    const temp = accountNumber;
    setAccountNumber(accountNumber2);
    setAccountNumber2(temp);
  };

  const handleOpenAbonentCard = (accNum: string) => {
    if (!accNum) return;
    setGlobalAbonentAccountNumber(accNum);
    setAbonentCardOpenState(true);
  };

  // Tekshiruv holati
  const isBlockedMahalla =
    isMahallaBlockedForPetition(abonentData?.mahallaId) ||
    (aktType === 'dvaynik' && isMahallaBlockedForPetition(abonentData2?.mahallaId)) ||
    (aktType === 'yashovchi_kuchirish' && isMahallaBlockedForPetition(abonentData2?.mahallaId));

  // DHJ jadvali va tariflar tekshiruvi
  const isDhjReady =
    !abonentData.id ||
    (dhjResidentId === abonentData.id && isDhjFullyLoaded && !isDhjLoading && !dhjError);

  const isDhj2Ready =
    aktType !== 'dvaynik' && aktType !== 'yashovchi_kuchirish'
      ? true
      : !abonentData2.id || (dhjResidentId2 === abonentData2.id && isDhj2FullyLoaded);

  const isTariffReady = hisoblandiJadval.length > 0;

  const isCreateDisabled =
    isBlockedMahalla ||
    !abonentData.accountNumber ||
    !aktType ||
    !isTariffReady ||
    !isDhjReady ||
    !isDhj2Ready ||
    isGlobalAbonent ||
    (aktType === 'odam_soni' && recalcMode === 'oddiy' && recalculationPeriods.length === 0) ||
    (aktType === 'dvaynik' && !abonentData2.accountNumber) ||
    (aktType === 'dvaynik' && isGlobalAbonent2) ||
    (aktType === 'gps' && images.length === 0) ||
    (aktType === 'gps' && gpsLocationRequired && !gpsLocation) ||
    (aktType === 'yashovchi_kuchirish' && !!validateKuchirish(abonentData, abonentData2, kuchirish, isGlobalAbonent2)) ||
    (aktType === 'pul_kuchirish' &&
      (!transferDebitorAmount || Number(transferDebitorAmount) <= 0 || transferCreditors.length === 0 || !isAmountBalanced || !transferComment.trim()));

  const getCreateDisabledReason = (): string => {
    if (isBlockedMahalla)
      return BLOCKED_MAHALLA_PETITION_MESSAGE;
    if (isGlobalAbonent)
      return t("Boshqa tashkilot abonenti uchun ariza shakllantirish mumkin emas (faqat ma'lumot uchun ko'rish va chop etish mumkin)");
    if (aktType === 'dvaynik' && isGlobalAbonent2) return t('Ikkilamchi abonent boshqa tashkilotga tegishli');
    if (!abonentData.accountNumber) return t('Avval asosiy hisob raqamini kiriting') || '';
    if (!aktType) return t('Hujjat turini tanlang') || '';
    if (!isTariffReady) return t("Tariflar tizimdan to'liq yuklanmagan. Iltimos kuting...") || '';
    if (dhjError) return dhjError;
    if (!isDhjReady)
      return t(`Abonent (${abonentData.accountNumber}) DHJ jadvali to'liq yuklanmaguncha ariza yaratib bo'lmaydi (Yuklanmoqda...)`) || '';
    if (!isDhj2Ready)
      return t(`Ikkinchi abonent (${abonentData2.accountNumber}) DHJ jadvali to'liq yuklanmaguncha ariza yaratib bo'lmaydi (Yuklanmoqda...)`) || '';
    if (aktType === 'odam_soni' && recalcMode === 'oddiy' && recalculationPeriods.length === 0)
      return t("Har bir chiquvchi odam uchun qachondan ekanligini kiritish majburiy (o'ngdagi kalkulyatordan davr qo'shing)") || '';
    if (aktType === 'dvaynik' && !abonentData2.accountNumber) return t('Ikkilamchi hisob raqamini kiriting') || '';
    if (aktType === 'gps' && images.length === 0) return t('GPS arizasi uchun kamida bitta rasm biriktiring') || '';
    if (aktType === 'gps' && gpsLocationRequired && !gpsLocation) return 'GPS arizasi uchun abonent uyi joylashuvini belgilang';
    if (aktType === 'yashovchi_kuchirish') return validateKuchirish(abonentData, abonentData2, kuchirish, isGlobalAbonent2) || '';
    if (aktType === 'pul_kuchirish') {
      if (!transferDebitorAmount || Number(transferDebitorAmount) <= 0) return "O'tkaziladigan summani kiriting";
      if (transferCreditors.length === 0) return "Kamida bitta qabul qiluvchi hisob raqamini qo'shing";
      if (!isAmountBalanced) return 'Debitor summasi va kreditorlar summasi teng emas';
      if (!transferComment.trim()) return "Ortiqcha to'lov sababi (izohi)ni kiritish majburiy";
    }
    return '';
  };

  return (
    <Card
      elevation={2}
      sx={{
        p: 2.5,
        borderRadius: 3,
        display: 'flex',
        flexDirection: 'column',
        gap: 2.5,
        height: '100%',
        overflowY: 'auto'
      }}
    >
      {/* Tahrirlash rejimi ogohlantiruvchi banneri */}
      {isEditingRecalc && (
        <Alert
          severity="warning"
          variant="filled"
          icon={<EditCalendarOutlined />}
          action={
            <Button
              color="inherit"
              size="small"
              variant="outlined"
              onClick={() => {
                cancelEditArizaRecalc();
                navigate(`/billing/createAbonentAriza?tab=audit&selectedId=${editingAriza?._id}`);
              }}
              sx={{ fontWeight: 700, textTransform: 'none', borderColor: 'rgba(255,255,255,0.7)' }}
            >
              Bekor qilish
            </Button>
          }
          sx={{ borderRadius: 2 }}
        >
          <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
            Qayta hisob-kitobni tahrirlash rejimi (№{editingAriza?.document_number || editingAriza?._id?.slice(-6)})
          </Typography>
          <Typography variant="caption" sx={{ display: 'block', opacity: 0.95, mt: 0.2 }}>
            Abonent va hujjat turi o'zgarmas qilib muzlatilgan. Hisob-kitob davrlarini to'g'rilab, pastdagi «Hisob-kitobni saqlash» tugmasini bosing.
          </Typography>
        </Alert>
      )}

      {/* 1. Sarlavha va Tozalash */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Badge color="primary" variant="dot" invisible={!abonentData.accountNumber}>
            <CreditCard color="primary" />
          </Badge>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            {isEditingRecalc ? 'Hisob-kitobni tahrirlash' : t('Ariza shakllantirish')}
          </Typography>
        </Stack>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          {onStartTour && <TourHelpButton onClick={onStartTour} />}
          {!isEditingRecalc && (
            <Tooltip title={t('Barcha maydonlarni tozalash')}>
              <Button
                size="small"
                color="error"
                variant="text"
                startIcon={<RestartAlt fontSize="small" />}
                onClick={() => setClearConfirmOpen(true)}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                {t('buttons.clear')}
              </Button>
            </Tooltip>
          )}
        </Stack>
      </Box>

      <Divider />

      {/* 2. Asosiy Abonent qidirish (Hisob raqam) */}
      <Box id="tour-main-account">
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
          <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', fontWeight: 700 }}>
            1. {t('Asosiy Abonent')}
          </Typography>
          {isEditingRecalc && (
            <Chip
              size="small"
              icon={<LockOutlined />}
              label="O'zgartirib bo'lmaydi"
              color="default"
              sx={{ height: 20, fontSize: '11px', fontWeight: 700 }}
            />
          )}
        </Box>
        <AccountNumberInput
          label={t('createAbonentPetitionPage.accountNumber')}
          value={accountNumber}
          setFunc={isEditingRecalc ? () => {} : setAccountNumber}
          loading={abonentLookup.main.loading}
          error={!abonentLookup.main.loading && !isEditingRecalc && !!abonentLookup.main.error && accountNumber.length === 12}
          disabled={isEditingRecalc}
        />

        {accountNumber.length === 12 && (
          <AbonentLookupFeedback
            loading={abonentLookup.main.loading}
            error={notFoundInCompanyMain ? null : abonentLookup.main.error}
            onRetry={() => updateAbonentDataByAccNum(accountNumber, 'main')}
          />
        )}

        {/* Agar joriy tashkilotda topilmasa, O'zbekiston bo'ylab izlash tugmasi */}
        {notFoundInCompanyMain && !abonentLookup.main.loading && accountNumber.length === 12 && !abonentData.accountNumber && (
          <Paper
            elevation={0}
            sx={{
              mt: 1.5,
              p: 1.5,
              borderRadius: 2,
              border: '1px dashed',
              borderColor: 'warning.main',
              bgcolor: theme.palette.mode === 'dark' ? 'background.default' : 'warning.50'
            }}
          >
            <Typography variant="caption" color="warning.dark" sx={{ fontWeight: 600, display: 'block', mb: 1 }}>
              ⚠️ {abonentLookup.main.error || 'Ushbu hisob raqam joriy tashkilot bazasida topilmadi.'}
            </Typography>
            <Button
              fullWidth
              variant="outlined"
              color="primary"
              size="small"
              disabled={isSearchingGlobalMain}
              onClick={() => searchAllAccountsAbonent(accountNumber, 'main')}
              startIcon={isSearchingGlobalMain ? <CircularProgress size={14} color="inherit" /> : <PublicIcon />}
              sx={{
                fontWeight: 700,
                fontSize: '12px',
                textTransform: 'none',
                borderRadius: 1.5
              }}
            >
              {isSearchingGlobalMain ? "O'zbekiston bo'ylab izlanmoqda..." : "O'zbekiston bo'ylab izlash"}
            </Button>
            <Button
              fullWidth
              size="small"
              color="inherit"
              disabled={isSearchingGlobalMain}
              onClick={() => updateAbonentDataByAccNum(accountNumber, 'main')}
              sx={{ mt: 0.5, fontSize: '12px', textTransform: 'none', color: 'text.secondary' }}
            >
              Qayta urinish
            </Button>
          </Paper>
        )}

        {/* Abonent ma'lumotlari mini-kartochkasi */}
        {abonentData.accountNumber && !abonentLookup.main.loading && (
          <Paper
            elevation={0}
            sx={{
              mt: 1.5,
              p: 1.75,
              borderRadius: 2,
              border: '1px solid',
              borderColor: isGlobalAbonent ? 'info.main' : 'primary.light',
              bgcolor: theme.palette.mode === 'dark' ? 'background.default' : isGlobalAbonent ? 'info.50' : 'primary.50'
            }}
          >
            <Stack spacing={1}>
              {/* Boshqa tashkilotga tegishli ekanligi haqida belgi */}
              {isGlobalAbonent && (
                <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                  <Chip
                    size="small"
                    icon={<BusinessIcon sx={{ fontSize: '14px !important' }} />}
                    label={abonentData.companyName || 'Boshqa tashkilot'}
                    color="info"
                    sx={{ fontWeight: 700, fontSize: '11px', height: 22 }}
                  />
                  <Typography variant="caption" color="info.dark" sx={{ fontWeight: 600, fontSize: '11px' }}>
                    (Faqat ma'lumot uchun)
                  </Typography>
                </Stack>
              )}

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 700, color: isGlobalAbonent ? 'info.dark' : 'primary.dark' }}>
                    {abonentData.fullName || '—'}
                  </Typography>
                  <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', color: 'text.secondary', mt: 0.2 }}>
                    <LocationOn sx={{ fontSize: 14 }} />
                    <Typography variant="caption">
                      {abonentData.mahallaName}, {abonentData.streetName}{' '}
                      {abonentData.house?.homeNumber ? `№${abonentData.house.homeNumber}` : ''}
                    </Typography>
                  </Stack>
                </Box>
                <Tooltip title={t("Abonent kartasini chop etish / ko'rish")}>
                  <IconButton
                    size="small"
                    color={isGlobalAbonent ? 'info' : 'primary'}
                    onClick={() => handleOpenAbonentCard(abonentData.accountNumber)}
                    sx={{ bgcolor: 'background.paper', boxShadow: 1 }}
                  >
                    <AccountCircle fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Box>

              <Divider sx={{ my: 0.5 }} />

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Chip
                  size="small"
                  icon={<Group sx={{ fontSize: '14px !important' }} />}
                  label={`${abonentData.house?.inhabitantCnt || 0} nafar yashovchi`}
                  color={isGlobalAbonent ? 'default' : 'info'}
                  variant="outlined"
                  sx={{ fontWeight: 600, fontSize: '12px' }}
                />
                <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                  <Typography variant="caption" color="text.secondary">
                    {t('Saldo')}:
                  </Typography>
                  <Typography
                    variant="subtitle2"
                    sx={{
                      fontWeight: 700,
                      color: (abonentData.balance?.kSaldo || 0) > 0 ? 'error.main' : 'success.main'
                    }}
                  >
                    {(abonentData.balance?.kSaldo * -1 || 0).toLocaleString()} so'm
                  </Typography>
                </Stack>
              </Box>

              {/* Faol akt ziddiyatini ogohlantirish (Conflict Alert) */}
              {pendingActsForResident.length > 0 && (
                <Paper
                  elevation={0}
                  sx={{
                    mt: 1,
                    p: 1.25,
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: 'warning.main',
                    bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'warning.900' : 'warning.lighter')
                  }}
                >
                  <Stack spacing={0.75}>
                    <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                      <WarningAmber sx={{ color: 'warning.dark', fontSize: 18 }} />
                      <Typography variant="caption" sx={{ fontWeight: 700, color: 'warning.dark' }}>
                        Diqqat: Ushbu abonentda faol akt mavjud ({pendingActsForResident.length} ta)
                      </Typography>
                    </Stack>
                    <Typography variant="caption" color="text.secondary" sx={{ fontSize: '11px', lineHeight: 1.3 }}>
                      Tozamakonda tasdiqlanmagan yoki joriy oyda kiritilgan akt aniqlandi. Tasdiqlashda odam soni ustiga yozilib ketmasligi uchun bitta birlashtirilgan akt qilish tavsiya etiladi:
                    </Typography>
                    <Stack spacing={0.5}>
                      {pendingActsForResident.slice(0, 2).map((act) => (
                        <Chip
                          key={act.id}
                          size="small"
                          color="warning"
                          variant="outlined"
                          label={`Akt №${act.actNumber || act.id} · ${act.actPackName || act.actType || 'Akt'} · ${act.actStatus} · Odam: ${act.inhabitantCount ?? '—'} kishi`}
                          sx={{ fontWeight: 600, fontSize: '10.5px', height: 20, maxWidth: '100%' }}
                        />
                      ))}
                    </Stack>
                  </Stack>
                </Paper>
              )}
            </Stack>
          </Paper>
        )}
      </Box>

      {/* 3. Hujjat turi tanlash */}
      <Box id="tour-document-type">
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
          <Typography variant="caption" color="text.secondary" sx={{ textTransform: 'uppercase', fontWeight: 700 }}>
            2. {t('Hujjat parametri')}
          </Typography>
          {isEditingRecalc && (
            <Chip
              size="small"
              icon={<LockOutlined />}
              label="O'zgartirib bo'lmaydi"
              color="warning"
              variant="outlined"
              sx={{ height: 20, fontSize: '11px', fontWeight: 700 }}
            />
          )}
        </Box>
        <FormControl fullWidth size="medium">
          <InputLabel>{t('tableHeaders.documentType')}</InputLabel>
          <Select
            label={t('tableHeaders.documentType')}
            value={aktType || ''}
            onChange={(e) => !isEditingRecalc && setAktType(e.target.value as aktType)}
            disabled={isEditingRecalc}
            sx={{ borderRadius: 2 }}
          >
            {documentTypes.map((item) => (
              <MenuItem key={item} value={item}>
                {t(`documentTypes.${item}`)}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      {/* 4. Dinamik maydonlar (Hujjat turiga bog'liq) */}
      <Box id="tour-dynamic-fields">
        {aktType ? (
          <Box sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 2, bgcolor: 'action.hover' }}>
            <Stack spacing={2}>
              {/* Odam soni / Vafot holati */}
              {aktType === 'odam_soni' && (
                <Box>
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, display: 'block', mb: 0.5 }}>
                    {t('Qayta hisob turi')}
                  </Typography>
                  <ToggleButtonGroup
                    exclusive
                    fullWidth
                    size="small"
                    color="primary"
                    value={recalcMode}
                    onChange={(_, mode) => mode && setRecalcMode(mode)}
                    sx={{ bgcolor: 'background.paper' }}
                  >
                    <ToggleButton value="oddiy" sx={{ textTransform: 'none', fontWeight: 600 }}>
                      {t('Oddiy')}
                    </ToggleButton>
                    <ToggleButton value="kop_bosqichli" sx={{ textTransform: 'none', fontWeight: 600 }}>
                      {t("Ko'p bosqichli")}
                    </ToggleButton>
                  </ToggleButtonGroup>
                  {recalcMode === 'kop_bosqichli' && (
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                      {t("Masalan: 05.2025–05.2026 da 1 kishi, 06.2026 dan hozirgacha 6 kishi. Bosqichlar DHJ ustidagi panelda kiritiladi, summa avtomatik hisoblanadi.")}
                    </Typography>
                  )}
                </Box>
              )}
              {(aktType === 'odam_soni' || aktType === 'death') && (
                <Stack spacing={1}>
                  <TextField
                    fullWidth
                    type="number"
                    label={t('createAbonentPetitionPage.inhabitantCnt')}
                    value={yashovchiSoniInput}
                    disabled={aktType === 'death' || (aktType === 'odam_soni' && recalcMode === 'oddiy')}
                    onChange={(e) => {
                      if (!isNaN(Number(e.target.value))) {
                        setYashovchiSoniInput(e.target.value);
                      }
                    }}
                    helperText={
                      aktType === 'death'
                        ? t('Vafot etganligi sababli 1 kishi avtomatik kamaytiriladi')
                        : aktType === 'odam_soni' && recalcMode === 'oddiy'
                          ? recalculationPeriods.length > 0
                            ? `Qayta hisob davrlariga asosan: ${yashovchiSoniInput} kishi (tizimda: ${abonentData?.house?.inhabitantCnt || 0} kishi)`
                            : `Har bir chiquvchi odam uchun qachondan ekanligini o'ngdagi kalkulyatordan qo'shing · Tizimda: ${abonentData?.house?.inhabitantCnt || 0} kishi`
                          : recalcMode === 'kop_bosqichli'
                            ? `Yangi soni (oxirgi bosqich) · tizimda: ${abonentData?.house?.inhabitantCnt || 0} kishi`
                            : `Hozirgi: ${abonentData?.house?.inhabitantCnt || 0} kishi`
                    }
                    sx={{ bgcolor: 'background.paper', borderRadius: 1 }}
                  />
                  {aktType === 'odam_soni' && (
                    <Typography variant="caption" sx={{ color: 'primary.main', fontWeight: 600, display: 'block', px: 0.5 }}>
                      {recalcMode === 'oddiy'
                        ? "💡 Yashovchi sonini kamaytirish: O'ngdagi kalkulyatordan har bir chiquvchi odam uchun ketgan sanasini tanlab, «Kreditor (+)» tugmasi orqali qo'shing. Agar shu oydan chiqqan bo'lsa 0 so'm bo'lib qo'shiladi va odam soni avtomatik kamayadi."
                        : "💡 Birlashtirilgan ariza: Agar qog'ozda chetga ketganlar (viza) yoki boshqa davrlar ham bo'lsa, o'ngdagi kalkulyatordan qo'shing. Barchasi bitta INVENTORY aktiga birlashtiriladi."}
                    </Typography>
                  )}
                </Stack>
              )}

              {/* Yashovchi ko'chirish: asosiy abonentdan qabul qiluvchiga */}
              {aktType === 'yashovchi_kuchirish' && (
                <Stack spacing={1.5}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box sx={{ flex: 1 }}>
                      <AccountNumberInput
                        label={t('Qabul qiluvchi hisob raqami')}
                        value={accountNumber2}
                        setFunc={setAccountNumber2}
                        loading={abonentLookup.dublicate.loading}
                        error={!abonentLookup.dublicate.loading && !!abonentLookup.dublicate.error && accountNumber2.length === 12}
                      />
                    </Box>
                    <Tooltip title={t("Yo'nalishni almashtirish")}>
                      <IconButton
                        onClick={handleSwapIconButtonClick}
                        color="primary"
                        sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}
                      >
                        <ScreenRotationAlt />
                      </IconButton>
                    </Tooltip>
                  </Box>
                  {accountNumber2.length === 12 && (
                    <AbonentLookupFeedback
                      loading={abonentLookup.dublicate.loading}
                      error={abonentLookup.dublicate.error}
                      onRetry={() => updateAbonentDataByAccNum(accountNumber2, 'dublicate')}
                    />
                  )}
                  {abonentData2.accountNumber && (
                    <Paper
                      elevation={0}
                      sx={{ p: 1.25, borderRadius: 1.5, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}
                    >
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="subtitle2" noWrap sx={{ fontWeight: 700 }}>
                            {t('Qabul qiluvchi')}: {abonentData2.fullName || '—'}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                            {abonentData2.mahallaName}, {abonentData2.streetName} | {abonentData2.house?.inhabitantCnt || 0} kishi
                          </Typography>
                        </Box>
                        <IconButton size="small" onClick={() => handleOpenAbonentCard(abonentData2.accountNumber)}>
                          <AccountCircle fontSize="small" />
                        </IconButton>
                      </Box>
                    </Paper>
                  )}
                  <InhabitantTransferFields />
                </Stack>
              )}

              {/* Shartnomani bekor qilish: abonent amalda mavjud emas */}
              {aktType === 'cancelContract' && (
                <Stack spacing={1.5}>
                  <FormControl fullWidth size="small">
                    <InputLabel>{t('Bekor qilish sababi')}</InputLabel>
                    <Select
                      label={t('Bekor qilish sababi')}
                      value={bekorQilish.sabab}
                      onChange={(e) => {
                        const newSabab = e.target.value as CancelContractReason;
                        let newAsos = bekorQilish.asos;
                        if (newSabab === 'mahallada_mavjud_emas') {
                          newAsos = buildMahalladaMavjudEmasAsos(mahalla?.data?.name || abonentData?.mahallaName, abonentData?.fullName);
                        } else if (bekorQilish.sabab === 'mahallada_mavjud_emas' && bekorQilish.asos === buildMahalladaMavjudEmasAsos(mahalla?.data?.name || abonentData?.mahallaName, abonentData?.fullName)) {
                          newAsos = '';
                        }
                        setBekorQilish({ sabab: newSabab, asos: newAsos });
                      }}
                      sx={{ bgcolor: 'background.paper' }}
                    >
                      {Object.entries(cancelContractReasons).map(([key, label]) => (
                        <MenuItem key={key} value={key}>
                          {label}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <TextField
                    fullWidth
                    multiline
                    minRows={3}
                    label={t('Asos (izoh)')}
                    placeholder="Masalan: Kadastr palatasi filialining xati asosida yoki aholi bilan surishtiruv natijasida..."
                    value={bekorQilish.asos}
                    onChange={(e) => setBekorQilish({ asos: e.target.value })}
                    slotProps={{ htmlInput: { maxLength: 2000 } }}
                    sx={{ '& .MuiInputBase-root': { bgcolor: 'background.paper' } }}
                  />
                  <Alert severity="warning" sx={{ py: 0.25, fontSize: '12px' }}>
                    {t('Akt kiritilganda yashovchi soni va saldo 0 qilinadi, shartnoma bekor qilinadi')}
                    {abonentData.accountNumber
                      ? ` (${abonentData.house?.inhabitantCnt || 0} kishi, ${((abonentData.balance?.kSaldo || 0) * -1).toLocaleString()} so'm)`
                      : ''}
                  </Alert>
                  <Button
                    fullWidth
                    variant={images.length > 0 ? 'contained' : 'outlined'}
                    color={images.length > 0 ? 'success' : 'primary'}
                    startIcon={<AddPhotoAlternate />}
                    onClick={() => setPasteImageDialogOpen(true)}
                    sx={{ textTransform: 'none', borderRadius: 2 }}
                  >
                    {images.length > 0 ? `${t('Rasmlar biriktirildi')} (${images.length})` : t('Xat / hujjat rasmini biriktirish')}
                  </Button>
                </Stack>
              )}

              {/* Dvoynik holati */}
              {aktType === 'dvaynik' && (
                <Stack spacing={1.5}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box sx={{ flex: 1 }}>
                      <AccountNumberInput
                        label={t('createAbonentPetitionPage.dublicateAccountNumber')}
                        value={accountNumber2}
                        setFunc={setAccountNumber2}
                        loading={abonentLookup.dublicate.loading}
                        error={!abonentLookup.dublicate.loading && !!abonentLookup.dublicate.error && accountNumber2.length === 12}
                      />
                    </Box>
                    <Tooltip title={t('Hisob raqamlarni almashtirish (Swap)')}>
                      <IconButton
                        onClick={handleSwapIconButtonClick}
                        color="primary"
                        sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2 }}
                      >
                        <ScreenRotationAlt />
                      </IconButton>
                    </Tooltip>
                  </Box>

                  {accountNumber2.length === 12 && (
                    <AbonentLookupFeedback
                      loading={abonentLookup.dublicate.loading}
                      error={notFoundInCompanyDublicate ? null : abonentLookup.dublicate.error}
                      onRetry={() => updateAbonentDataByAccNum(accountNumber2, 'dublicate')}
                    />
                  )}

                  {/* Agar ikkilamchi hisob joriy tashkilotda topilmasa, O'zbekiston bo'ylab izlash */}
                  {notFoundInCompanyDublicate &&
                    !abonentLookup.dublicate.loading &&
                    accountNumber2.length === 12 &&
                    !abonentData2.accountNumber && (
                      <Paper
                        elevation={0}
                        sx={{
                          p: 1.5,
                          borderRadius: 2,
                          border: '1px dashed',
                          borderColor: 'warning.main',
                          bgcolor: theme.palette.mode === 'dark' ? 'background.default' : 'warning.50'
                        }}
                      >
                        <Typography variant="caption" color="warning.dark" sx={{ fontWeight: 600, display: 'block', mb: 1 }}>
                          ⚠️ {abonentLookup.dublicate.error || 'Ikkilamchi hisob raqam joriy tashkilotda topilmadi.'}
                        </Typography>
                        <Button
                          fullWidth
                          variant="outlined"
                          color="warning"
                          size="small"
                          disabled={isSearchingGlobalDublicate}
                          onClick={() => searchAllAccountsAbonent(accountNumber2, 'dublicate')}
                          startIcon={isSearchingGlobalDublicate ? <CircularProgress size={14} color="inherit" /> : <PublicIcon />}
                          sx={{
                            fontWeight: 700,
                            fontSize: '12px',
                            textTransform: 'none',
                            borderRadius: 1.5
                          }}
                        >
                          {isSearchingGlobalDublicate ? "O'zbekiston bo'ylab izlanmoqda..." : "O'zbekiston bo'ylab izlash"}
                        </Button>
                        <Button
                          fullWidth
                          size="small"
                          color="inherit"
                          disabled={isSearchingGlobalDublicate}
                          onClick={() => updateAbonentDataByAccNum(accountNumber2, 'dublicate')}
                          sx={{ mt: 0.5, fontSize: '12px', textTransform: 'none', color: 'text.secondary' }}
                        >
                          Qayta urinish
                        </Button>
                      </Paper>
                    )}

                  {/* Ikkilamchi abonent ma'lumotlari */}
                  {abonentData2.accountNumber && (
                    <Paper
                      elevation={0}
                      sx={{
                        p: 1.5,
                        borderRadius: 1.5,
                        border: '1px solid',
                        borderColor: isGlobalAbonent2 ? 'info.main' : 'warning.light',
                        bgcolor: theme.palette.mode === 'dark' ? 'background.default' : isGlobalAbonent2 ? 'info.50' : 'warning.50'
                      }}
                    >
                      {isGlobalAbonent2 && (
                        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', mb: 0.5 }}>
                          <Chip
                            size="small"
                            icon={<BusinessIcon sx={{ fontSize: '14px !important' }} />}
                            label={abonentData2.companyName || 'Boshqa tashkilot'}
                            color="info"
                            sx={{ fontWeight: 700, fontSize: '11px', height: 20 }}
                          />
                          <Typography variant="caption" color="info.dark" sx={{ fontWeight: 600, fontSize: '10.5px' }}>
                            (Boshqa tashkilot)
                          </Typography>
                        </Stack>
                      )}
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <Box>
                          <Typography variant="subtitle2" sx={{ fontWeight: 700, color: isGlobalAbonent2 ? 'info.dark' : 'warning.dark' }}>
                            Ikkilamchi: {abonentData2.fullName || '—'}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                            {abonentData2.mahallaName}, {abonentData2.streetName} | {abonentData2.house?.inhabitantCnt || 0} kishi
                          </Typography>
                          <Typography
                            variant="caption"
                            sx={{
                              fontWeight: 700,
                              color: (abonentData2.balance?.kSaldo || 0) > 0 ? 'error.main' : 'success.main'
                            }}
                          >
                            Saldo: {(abonentData2.balance?.kSaldo * -1 || 0).toLocaleString()} so'm
                          </Typography>
                        </Box>
                        <Tooltip title={t("Abonent kartasini chop etish / ko'rish")}>
                          <IconButton
                            size="small"
                            color={isGlobalAbonent2 ? 'info' : 'warning'}
                            onClick={() => handleOpenAbonentCard(abonentData2.accountNumber)}
                            sx={{ bgcolor: 'background.paper', boxShadow: 1 }}
                          >
                            <AccountCircle fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </Paper>
                  )}

                  {/* 1-Qoida: Familiyalar har xil bo'lsa qarindoshlik / aloqadorlikni tanlash */}
                  {abonentData2.accountNumber && (
                    <Box sx={{ mt: 0.5 }}>
                      <FormControl fullWidth size="small">
                        <InputLabel id="dublicate-relation-label">{t("Abonentlar o'rtasidagi qarindoshlik / aloqa")}</InputLabel>
                        <Select
                          labelId="dublicate-relation-label"
                          value={dublicateRelation || ''}
                          label={t("Abonentlar o'rtasidagi qarindoshlik / aloqa")}
                          onChange={(e) => setDublicateRelation(e.target.value)}
                          sx={{ borderRadius: 1.5, bgcolor: 'background.paper' }}
                        >
                          {dublicateRelations.map((rel) => (
                            <MenuItem key={rel} value={rel}>
                              {rel}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                      {abonentData.fullName &&
                        abonentData2.fullName &&
                        abonentData.fullName !== abonentData2.fullName &&
                        !dublicateRelation && (
                          <Typography
                            variant="caption"
                            color="warning.main"
                            sx={{ display: 'block', mt: 0.5, fontSize: '11px', fontWeight: 600 }}
                          >
                            ⚠️ Ism-familiyalar turlicha. Qonuniy dalolatnoma uchun aloqadorlikni tanlash tavsiya etiladi.
                          </Typography>
                        )}
                    </Box>
                  )}

                  {/* 2-Qoida: To'lovlarni ko'chirish va summa kiritish */}
                  <Box sx={{ p: 1, border: '1px solid', borderColor: 'divider', borderRadius: 1.5, bgcolor: 'background.paper' }}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={shouldBeMoneyTransfer}
                          onChange={(e) => setShouldBeMoneyTransfer(e.target.checked)}
                          color="primary"
                        />
                      }
                      label={
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {t("Ikkilamchi hisobdagi to'lovlarni asosiyga ko'chirish")}
                        </Typography>
                      }
                    />

                    {shouldBeMoneyTransfer && (
                      <Box sx={{ mt: 1.5 }}>
                        <TextField
                          fullWidth
                          size="small"
                          type="number"
                          label={t("Ko'chiriladigan to'lovlar summasi (so'm)")}
                          value={moneyTransferAmount}
                          onChange={(e) => setMoneyTransferAmount(e.target.value)}
                          placeholder="0"
                          helperText={t("Ikkilamchi hisob raqamiga to'langan barcha to'lovlarning umumiy yig'indisi")}
                          sx={{ bgcolor: 'background.paper', borderRadius: 1 }}
                        />
                      </Box>
                    )}
                  </Box>
                </Stack>
              )}

              {/* GPS monitoring holati */}
              {aktType === 'gps' && (
                <Stack spacing={1.5}>
                  <FormControlLabel
                    control={<Switch checked={muzlatiladi} onChange={(e) => setMuzlatiladi(e.target.checked)} color="warning" />}
                    label={
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {t("Muzlatish (Hozirda ham xizmat ko'rsatilmaydi)")}
                      </Typography>
                    }
                  />

                  {/* GPS dalolatnomasi xizmat ko'rsatilmaganlik sababi */}
                  <Box>
                    <TextField
                      label="Xizmat ko'rsatilmaganlik sababi"
                      placeholder="yo'lning yaroqsizligi (yoki texnik sabablar) tufayli"
                      value={gpsReason}
                      onChange={(e) => setGpsReason(e.target.value)}
                      multiline
                      minRows={2}
                      maxRows={3}
                      size="small"
                      fullWidth
                      helperText="Standart sabab to'ldirilgan. Zarur bo'lsa o'zgartiring."
                    />
                    <Stack direction="row" spacing={0.6} sx={{ flexWrap: 'wrap', gap: 0.6, mt: 0.8 }}>
                      <Chip
                        label="Yo'l yaroqsizligi (standart)"
                        size="small"
                        variant={gpsReason === DEFAULT_GPS_REASON ? 'filled' : 'outlined'}
                        color={gpsReason === DEFAULT_GPS_REASON ? 'primary' : 'default'}
                        onClick={() => setGpsReason(DEFAULT_GPS_REASON)}
                        sx={{ fontSize: '11px', cursor: 'pointer' }}
                      />
                      <Chip
                        label="Ta'mirlash ishlari tufayli"
                        size="small"
                        variant={gpsReason === "ko'chada ta'mirlash ishlari olib borilganligi tufayli" ? 'filled' : 'outlined'}
                        color={gpsReason === "ko'chada ta'mirlash ishlari olib borilganligi tufayli" ? 'primary' : 'default'}
                        onClick={() => setGpsReason("ko'chada ta'mirlash ishlari olib borilganligi tufayli")}
                        sx={{ fontSize: '11px', cursor: 'pointer' }}
                      />
                      <Chip
                        label="Texnika kira olmaganligi tufayli"
                        size="small"
                        variant={gpsReason === "maxsus texnika kira olmaganligi tufayli" ? 'filled' : 'outlined'}
                        color={gpsReason === "maxsus texnika kira olmaganligi tufayli" ? 'primary' : 'default'}
                        onClick={() => setGpsReason("maxsus texnika kira olmaganligi tufayli")}
                        sx={{ fontSize: '11px', cursor: 'pointer' }}
                      />
                    </Stack>
                  </Box>

                  {autoMobile && (
                    <Paper
                      elevation={0}
                      sx={{
                        p: 1.2,
                        borderRadius: 1.5,
                        border: '1px solid',
                        borderColor: 'divider',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1
                      }}
                    >
                      <DirectionsCar color="action" fontSize="small" />
                      <Typography variant="caption" sx={{ fontWeight: 600 }}>
                        {t('Biriktirilgan mashina')}: {autoMobile.name}
                      </Typography>
                    </Paper>
                  )}

                  <GpsLocationField />

                  <Button
                    fullWidth
                    variant={images.length > 0 ? 'contained' : 'outlined'}
                    color={images.length > 0 ? 'success' : 'primary'}
                    startIcon={<AddPhotoAlternate />}
                    onClick={() => setPasteImageDialogOpen(true)}
                    sx={{ textTransform: 'none', borderRadius: 2 }}
                  >
                    {images.length > 0 ? `${t('Rasmlar biriktirildi')} (${images.length})` : t('buttons.addImage')}
                  </Button>
                </Stack>
              )}

              {/* Pul ko'chirish holati */}
              {aktType === 'pul_kuchirish' && (
                <Stack spacing={1.5}>
                  <Paper
                    elevation={0}
                    sx={{
                      p: 1.25,
                      borderRadius: 1.5,
                      bgcolor: 'background.paper',
                      border: '1px solid',
                      borderColor: 'divider'
                    }}
                  >
                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 0.5 }}>
                      {t('Ariza sababi / turi')}:
                    </Typography>
                    <RadioGroup
                      value={transferReason}
                      onChange={(e) => setTransferReason(e.target.value as 'ortiqcha_tulov' | 'yanglish_tulov')}
                    >
                      <FormControlLabel
                        value="ortiqcha_tulov"
                        control={<Radio size="small" />}
                        label={
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {t("Ortiqcha to'lov (Mablag' egasi arizasi)")}
                          </Typography>
                        }
                      />
                      <FormControlLabel
                        value="yanglish_tulov"
                        control={<Radio size="small" color="warning" />}
                        label={
                          <Typography variant="body2" sx={{ fontWeight: 600, color: 'warning.dark' }}>
                            ⚠️ {t("Yanglish to'lov (To'lovchi arizasi)")}
                          </Typography>
                        }
                      />
                    </RadioGroup>
                  </Paper>

                  {/* Ortiqcha to'lov sababi / izohi (Majburiy) */}
                  <Box
                    sx={{
                      p: 1.25,
                      borderRadius: 1.5,
                      bgcolor: 'background.paper',
                      border: '1px solid',
                      borderColor: !transferComment.trim() ? 'error.light' : 'divider'
                    }}
                  >
                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.primary', display: 'block', mb: 0.8 }}>
                      {transferReason === 'yanglish_tulov' ? t("Yanglish to'lov sababi (izohi)") : t("Ortiqcha to'lov sababi (izohi)")}{' '}
                      <span style={{ color: 'red' }}>*</span>
                    </Typography>
                    <TextField
                      fullWidth
                      required
                      multiline
                      minRows={2}
                      maxRows={4}
                      size="small"
                      placeholder={t("Ortiqcha to'lov sababi (masalan: Iste'molchi tomonidan adashib ikki marotaba to'lov amalga oshirilgan)")}
                      value={transferComment}
                      onChange={(e) => setTransferComment(e.target.value)}
                      error={!transferComment.trim()}
                      helperText={!transferComment.trim() ? t("Arizada ko'rsatish uchun ortiqcha to'lov sababi (izohi) kiritilishi majburiy!") : undefined}
                      sx={{ bgcolor: 'background.paper' }}
                    />
                  </Box>

                  {/* Debitor (olinadigan) summa */}
                  <Box sx={{ p: 1.25, borderRadius: 1.5, bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }}>
                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'primary.main', display: 'block', mb: 0.8 }}>
                      1. {t('Yechib olinadigan summa')} ({abonentData.accountNumber || 'Asosiy hisob'}dan):
                    </Typography>
                    <TextField
                      fullWidth
                      size="small"
                      type="number"
                      label={t("Olinadigan summa (so'm)")}
                      value={transferDebitorAmount}
                      onChange={(e) => setTransferDebitorAmount(e.target.value)}
                      placeholder="0"
                      sx={{ bgcolor: 'background.paper' }}
                    />
                  </Box>

                  {/* Kreditor qo'shish */}
                  <Box sx={{ p: 1.25, borderRadius: 1.5, bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }}>
                    <Typography variant="caption" sx={{ fontWeight: 700, color: 'success.main', display: 'block', mb: 0.8 }}>
                      2. {t('Pul tushadigan hisob raqam(lar)')}:
                    </Typography>
                    <Stack spacing={1}>
                      <AccountNumberInput
                        label={t('Kreditor hisob raqami')}
                        value={creditorAccount}
                        setFunc={setCreditorAccount}
                        loading={creditorLoading}
                        error={!!creditorError}
                      />
                      {creditorAccount.length === 12 && <AbonentLookupFeedback loading={creditorLoading} error={creditorError} />}
                      {creditorAbonent && (
                        <Paper
                          elevation={0}
                          sx={{
                            p: 1,
                            borderRadius: 1.5,
                            bgcolor: theme.palette.mode === 'dark' ? 'background.default' : 'success.50',
                            border: '1px solid',
                            borderColor: 'success.light'
                          }}
                        >
                          <Typography variant="caption" sx={{ fontWeight: 700, color: 'success.dark', display: 'block' }}>
                            {creditorAbonent.fullName ||
                              `${creditorAbonent.citizen?.firstName || ''} ${creditorAbonent.citizen?.lastName || ''}`}
                          </Typography>
                          <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>
                            {creditorAbonent.mahallaName} | Saldo: {((creditorAbonent.balance?.kSaldo || 0) * -1).toLocaleString()} so'm
                          </Typography>
                        </Paper>
                      )}
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <TextField
                          size="small"
                          type="number"
                          label={t('Kreditor summasi')}
                          value={creditorAmount}
                          onChange={(e) => setCreditorAmount(e.target.value)}
                          placeholder="0"
                          sx={{ flex: 1, bgcolor: 'background.paper' }}
                        />
                        <Button
                          variant="contained"
                          color="success"
                          size="small"
                          disabled={!creditorAbonent?.id || !creditorAmount || Number(creditorAmount) <= 0}
                          onClick={handleAddCreditor}
                          sx={{ minWidth: 40, height: 38 }}
                        >
                          <PersonAdd fontSize="small" />
                        </Button>
                      </Stack>
                    </Stack>
                  </Box>

                  {/* Kreditorlar ro'yxati */}
                  {transferCreditors.length > 0 && (
                    <Box sx={{ p: 1.25, borderRadius: 1.5, bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }}>
                      <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 0.8 }}>
                        {t('Biriktirilgan qabul qiluvchilar')} ({transferCreditors.length}):
                      </Typography>
                      <Stack spacing={0.8}>
                        {transferCreditors.map((cred) => (
                          <Paper
                            key={cred.id}
                            elevation={0}
                            sx={{
                              p: 1,
                              borderRadius: 1.5,
                              border: '1px solid',
                              borderColor: 'divider',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between'
                            }}
                          >
                            <Box sx={{ minWidth: 0, flex: 1, pr: 1 }}>
                              <Typography variant="caption" sx={{ fontWeight: 700, display: 'block' }}>
                                {cred.accountNumber} - {cred.fullName}
                              </Typography>
                              <Typography variant="caption" sx={{ color: 'success.main', fontWeight: 700 }}>
                                +{cred.amount.toLocaleString()} so'm
                              </Typography>
                            </Box>
                            <IconButton size="small" color="error" onClick={() => removeTransferCreditor(cred.id)}>
                              <DeleteOutline fontSize="small" />
                            </IconButton>
                          </Paper>
                        ))}
                      </Stack>
                    </Box>
                  )}

                  {/* Yanglish to'lovda ariza beruvchi tanlovi */}
                  {transferReason === 'yanglish_tulov' && transferCreditors.length > 0 && (
                    <FormControl fullWidth size="small">
                      <InputLabel>{t("Ariza yozuvchi (To'lovchi)")}</InputLabel>
                      <Select
                        value={selectedApplicantId || (transferCreditors[0] ? transferCreditors[0].residentId : '')}
                        label={t("Ariza yozuvchi (To'lovchi)")}
                        onChange={(e) => setSelectedApplicantId(Number(e.target.value))}
                        sx={{ bgcolor: 'background.paper' }}
                      >
                        {transferCreditors.map((c) => (
                          <MenuItem key={c.residentId} value={c.residentId}>
                            {c.accountNumber} - {c.fullName}
                          </MenuItem>
                        ))}
                        <MenuItem value={abonentData.id}>
                          {abonentData.accountNumber} - {abonentData.fullName} (Debitor)
                        </MenuItem>
                      </Select>
                    </FormControl>
                  )}

                  {/* Balans tekshiruv kartasi */}
                  <Paper
                    elevation={0}
                    sx={{
                      p: 1.25,
                      borderRadius: 1.5,
                      bgcolor: isAmountBalanced
                        ? theme.palette.mode === 'dark'
                          ? 'background.default'
                          : 'success.50'
                        : theme.palette.mode === 'dark'
                          ? 'background.default'
                          : 'error.50',
                      border: '1px solid',
                      borderColor: isAmountBalanced ? 'success.light' : 'error.light'
                    }}
                  >
                    <Stack spacing={0.5}>
                      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="caption" color="text.secondary">
                          {t('Yechiladigan')}:
                        </Typography>
                        <Typography variant="caption" sx={{ fontWeight: 700 }}>
                          {debitorAmountNum.toLocaleString()} so'm
                        </Typography>
                      </Stack>
                      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="caption" color="text.secondary">
                          {t('Taqsimlangan')}:
                        </Typography>
                        <Typography variant="caption" sx={{ fontWeight: 700, color: 'success.main' }}>
                          {totalCreditorAmount.toLocaleString()} so'm
                        </Typography>
                      </Stack>
                      <Divider sx={{ my: 0.5 }} />
                      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                        <Typography variant="caption" sx={{ fontWeight: 700 }}>
                          {t('Holat')}:
                        </Typography>
                        <Typography
                          variant="caption"
                          sx={{
                            fontWeight: 800,
                            color: isAmountBalanced ? 'success.dark' : 'error.main'
                          }}
                        >
                          {isAmountBalanced
                            ? `✓ ${t('Teng taqsimlandi')}`
                            : `${(debitorAmountNum - totalCreditorAmount).toLocaleString()} so'm ${t('farq bor')}`}
                        </Typography>
                      </Stack>
                    </Stack>
                  </Paper>
                </Stack>
              )}

              {/* Akt summasi indikatori */}
              {aktType !== 'dvaynik' && aktType !== 'pul_kuchirish' && aktType !== 'yashovchi_kuchirish' && aktType !== 'cancelContract' && (
                <Box
                  sx={{
                    p: 1.5,
                    borderRadius: 1.5,
                    bgcolor: 'background.paper',
                    border: '1px solid',
                    borderColor: 'divider',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                    {t('createAbonentPetitionPage.actAmount')}:
                  </Typography>
                  <Typography
                    variant="subtitle1"
                    sx={{
                      fontWeight: 800,
                      color: aktSumma.total < 0 ? 'error.main' : aktSumma.total > 0 ? 'success.main' : 'text.primary'
                    }}
                  >
                    {aktSumma.total.toLocaleString()} so'm
                  </Typography>
                </Box>
              )}
            </Stack>
          </Box>
        ) : (
          <Box
            sx={{
              p: 1.5,
              border: '1px dashed',
              borderColor: 'divider',
              borderRadius: 2,
              textAlign: 'center',
              bgcolor: 'action.hover'
            }}
          >
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>
              {t('Hujjat turi tanlanganda qo‘shimcha parametrlar bu yerda aks etadi')}
            </Typography>
          </Box>
        )}
      </Box>

      {/* 5. Asosiy Yaratish / Tahrirlashni Saqlash Tugmasi (Sticky Bottom) */}
      <Box id="tour-submit-petition" sx={{ mt: 'auto', pt: 1 }}>
        {isEditingRecalc ? (
          <Stack spacing={1}>
            <Button
              fullWidth
              variant="contained"
              color="warning"
              size="large"
              disabled={isSavingEditedAriza}
              onClick={() => saveEditedArizaRecalc(navigate)}
              startIcon={isSavingEditedAriza ? <CircularProgress size={18} color="inherit" /> : <SaveOutlined />}
              sx={{
                py: 1.4,
                borderRadius: 2.5,
                fontWeight: 800,
                fontSize: '15px',
                textTransform: 'none',
                boxShadow: theme.shadows[4]
              }}
            >
              {isSavingEditedAriza ? 'Saqlanmoqda...' : 'Qayta hisob-kitobni saqlash'}
            </Button>
            <Button
              fullWidth
              variant="outlined"
              color="inherit"
              size="small"
              disabled={isSavingEditedAriza}
              onClick={() => {
                cancelEditArizaRecalc();
                navigate(`/billing/createAbonentAriza?tab=audit&selectedId=${editingAriza?._id}`);
              }}
              sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2 }}
            >
              Tahrirlashni bekor qilish (Auditga qaytish)
            </Button>
          </Stack>
        ) : (
          <>
            {isBlockedMahalla && (
              <Alert severity="error" sx={{ mb: 1.5, fontSize: '13px', fontWeight: 600 }}>
                {BLOCKED_MAHALLA_PETITION_MESSAGE}
              </Alert>
            )}
            {abonentData.id > 0 && dhjError && !isDhjLoading && (
              <Alert
                severity="error"
                sx={{ mb: 1.5, fontSize: '13px' }}
                action={
                  <Button color="inherit" size="small" onClick={triggerDhjReload} sx={{ fontWeight: 700, textTransform: 'none' }}>
                    Qayta yuklash
                  </Button>
                }
              >
                {dhjError}
              </Alert>
            )}
            <Tooltip title={isCreateDisabled ? getCreateDisabledReason() : ''} arrow placement="top">
              <span>
                <Button
                  fullWidth
                  variant="contained"
                  color="primary"
                  size="large"
                  disabled={isCreateDisabled || isCreatingAriza}
                  onClick={createAriza}
                  startIcon={isCreatingAriza || (Boolean(abonentData.id) && isDhjLoading) ? <CircularProgress size={18} color="inherit" /> : <Send />}
                  sx={{
                    py: 1.4,
                    borderRadius: 2.5,
                    fontWeight: 700,
                    fontSize: '15px',
                    textTransform: 'none',
                    boxShadow: theme.shadows[4]
                  }}
                >
                  {isCreatingAriza
                    ? t('Shakllantirilmoqda...')
                    : Boolean(abonentData.id) && isDhjLoading
                      ? t("DHJ yuklanmoqda...")
                      : t('Arizani shakllantirish')}
                </Button>
              </span>
            </Tooltip>
          </>
        )}
      </Box>

      {/* Tozalashni tasdiqlash dialogi */}
      <Dialog open={clearConfirmOpen} onClose={() => setClearConfirmOpen(false)}>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <WarningAmber color="warning" />
          {t('Formani tozalashni xohlaysizmi?')}
        </DialogTitle>
        <DialogContent>
          <DialogContentText>{t('Kiritilgan barcha hisob-kitoblar, tanlangan davrlar va rasmlar bekor qilinadi.')}</DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setClearConfirmOpen(false)} color="inherit">
            {t('Bekor qilish')}
          </Button>
          <Button onClick={handleClearConfirmed} color="error" variant="contained">
            {t('Ha, tozalash')}
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
}
