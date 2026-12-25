import React, { useEffect, useState } from 'react';
import {
  Alert,
  AlertTitle,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  FormControlLabel,
  Grid as MuiGrid,
  InputAdornment,
  Paper,
  Stack as MuiStack,
  Switch,
  TextField,
  Typography,
  useTheme
} from '@mui/material';

const Grid = MuiGrid as any;
const Stack = MuiStack as any;
import {
  Business as BusinessIcon,
  Phone as PhoneIcon,
  LocationOn as LocationIcon,
  Telegram as TelegramIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  HelpOutlined as HelpIcon,
  Save as SaveIcon,
  Star as StarIcon,
  CalendarMonth as CalendarIcon,
  VerifiedUser as VerifiedIcon,
  AccountTree as AccountTreeIcon,
  Refresh as RefreshIcon,
  GpsFixed as GpsFixedIcon,
  Visibility as VisibilityIcon,
  VisibilityOff as VisibilityOffIcon
} from '@mui/icons-material';
import api from 'utils/api';
import { toast } from 'react-toastify';
import useCustomizationStore from 'store/customizationStore';

interface CompanyProfileData {
  id: number;
  name: string;
  locationName: string;
  regionId?: number;
  districtId?: number;
  phone?: string;
  address?: string;
  tin?: string;
  premium?: boolean;
  activeExpiresDate?: string;
  type?: string;
  CHANNEL_ID_SHAXSI_TASDIQLANDI?: string;
  GROUP_ID_NAZORATCHILAR?: string;
  GROUP_ID_XATLOVCHILAR?: string;
  GROUP_ID_MANAGERS?: string;
  GROUP_ID_MUROJAATLAR?: string;
  ekopayParentId?: string;
  murojaatTelegramIds?: string[];
  requireLocationForGpsActs?: boolean;
  notifySpecialTaskStatus?: boolean;
  requireDebtVerificationForCourt?: boolean;
  allowDirectInhabitantIncrease?: boolean;
  smartGpsLogin?: string;
  smartGpsPassword?: string;
  smartGpsBaseUrl?: string;
  smartGpsPasswordSet?: boolean;
}

interface VerificationStatus {
  loading: boolean;
  verified?: boolean;
  chatTitle?: string;
  error?: string;
}

export default function CompanyProfile() {
  const theme = useTheme();
  const { user } = useCustomizationStore();

  const [company, setCompany] = useState<CompanyProfileData | null>(null);
  const [form, setForm] = useState<Partial<CompanyProfileData>>({});
  const [newTelegramIdInput, setNewTelegramIdInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);

  const [showSmartGpsPassword, setShowSmartGpsPassword] = useState(false);
  const [smartGpsCheck, setSmartGpsCheck] = useState<{ loading: boolean; ok?: boolean; message?: string }>({ loading: false });

  const handleCheckSmartGps = async () => {
    setSmartGpsCheck({ loading: true });
    try {
      const { data } = await api.post('/auth/company/smartgps/check', {
        login: form.smartGpsLogin,
        password: form.smartGpsPassword,
        baseUrl: form.smartGpsBaseUrl
      });
      if (data.saved) {
        setCompany((prev) => (prev ? { ...prev, smartGpsPasswordSet: true, smartGpsLogin: form.smartGpsLogin } : prev));
        toast.success('SmartGPS muvaffaqiyatli ulandi va sozlamalar saqlandi!');
      }
      setSmartGpsCheck({
        loading: false,
        ok: true,
        message: `Ulandi: ${data.userName || form.smartGpsLogin}. Texnikalar soni: ${data.unitsCount}${data.units?.length ? ` (${data.units.join(', ')}${data.unitsCount > data.units.length ? ', ...' : ''})` : ''}`
      });
    } catch (err: any) {
      setSmartGpsCheck({ loading: false, ok: false, message: err.response?.data?.message || err.message });
    }
  };

  const [verifications, setVerifications] = useState<Record<string, VerificationStatus>>({});

  const fetchCompanyProfile = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/auth/company');
      if (data.ok && data.company) {
        setCompany(data.company);
        setForm({
          locationName: data.company.locationName || '',
          phone: data.company.phone || '',
          ekopayParentId: data.company.ekopayParentId || '',
          CHANNEL_ID_SHAXSI_TASDIQLANDI: data.company.CHANNEL_ID_SHAXSI_TASDIQLANDI || '',
          GROUP_ID_NAZORATCHILAR: data.company.GROUP_ID_NAZORATCHILAR || '',
          GROUP_ID_XATLOVCHILAR: data.company.GROUP_ID_XATLOVCHILAR || '',
          GROUP_ID_MANAGERS: data.company.GROUP_ID_MANAGERS || '',
          GROUP_ID_MUROJAATLAR: data.company.GROUP_ID_MUROJAATLAR || '',
          murojaatTelegramIds: data.company.murojaatTelegramIds || [],
          requireLocationForGpsActs: !!data.company.requireLocationForGpsActs,
          notifySpecialTaskStatus: !!data.company.notifySpecialTaskStatus,
          requireDebtVerificationForCourt: !!data.company.requireDebtVerificationForCourt,
          allowDirectInhabitantIncrease: !!data.company.allowDirectInhabitantIncrease,
          smartGpsLogin: data.company.smartGpsLogin || '',
          smartGpsPassword: '',
          smartGpsBaseUrl: data.company.smartGpsBaseUrl || ''
        });
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || "Tashkilot ma'lumotlarini yuklashda xatolik");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanyProfile();
  }, []);

  const handleVerifyChat = async (fieldName: string, chatIdValue: string | undefined) => {
    if (!chatIdValue || !chatIdValue.trim()) {
      toast.warn('Iltimos, avval guruh yoki kanal ID raqamini kiriting');
      return;
    }

    const trimmedId = chatIdValue.trim();

    setVerifications((prev) => ({
      ...prev,
      [fieldName]: { loading: true }
    }));

    try {
      const { data } = await api.post('/auth/company/verify-telegram-chat', { chatId: trimmedId });
      if (data.ok && data.chat) {
        setVerifications((prev) => ({
          ...prev,
          [fieldName]: {
            loading: false,
            verified: true,
            chatTitle: data.chat.title
          }
        }));
        toast.success(`Ulangan: ${data.chat.title}`);
      } else {
        setVerifications((prev) => ({
          ...prev,
          [fieldName]: {
            loading: false,
            verified: false,
            error: data.message || "Ulanib bo'lmadi"
          }
        }));
        toast.error(data.message || 'Telegram bot ushbu guruhga ulana olmadi');
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Ulanishni tekshirishda xatolik';
      setVerifications((prev) => ({
        ...prev,
        [fieldName]: {
          loading: false,
          verified: false,
          error: msg
        }
      }));
      toast.error(msg);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      // Bo'sh parol yuborilmaydi — saqlangan parol o'zgarmaydi
      const { smartGpsPassword, ...rest } = form;
      const { data } = await api.put('/auth/company', smartGpsPassword ? form : rest);
      if (data.ok) {
        setForm((prev) => ({ ...prev, smartGpsPassword: '' }));
        if (smartGpsPassword) setCompany((prev) => (prev ? { ...prev, smartGpsPasswordSet: true } : prev));
        setSmartGpsCheck({ loading: false });
      }
      if (data.ok) {
        toast.success('Tashkilot profili muvaffaqiyatli yangilandi');
        if (data.company) {
          setCompany(data.company);
        }
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message || 'Saqlashda xatolik yuz berdi');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <CircularProgress />
      </Box>
    );
  }

  const telegramFields = [
    {
      key: 'CHANNEL_ID_SHAXSI_TASDIQLANDI',
      label: 'Shaxsiy tasdiqlandi kanali ID',
      placeholder: '-100123456789'
    },
    {
      key: 'GROUP_ID_NAZORATCHILAR',
      label: 'Nazoratchilar guruhi ID',
      placeholder: '-100123456789'
    },
    {
      key: 'GROUP_ID_XATLOVCHILAR',
      label: 'Xatlovchilar guruhi ID',
      placeholder: '-100123456789'
    },
    {
      key: 'GROUP_ID_MANAGERS',
      label: 'Managerlar guruhi ID',
      placeholder: '-100123456789'
    },
    {
      key: 'GROUP_ID_MUROJAATLAR',
      label: 'Murojaatlar guruhi ID',
      placeholder: '-100123456789'
    }
  ];

  return (
    <Box sx={{ p: { xs: 1, sm: 2, md: 3 } }}>
      {/* Header Banner */}
      <Paper
        elevation={0}
        sx={{
          p: 3,
          mb: 3,
          borderRadius: '24px',
          background:
            theme.palette.mode === 'dark'
              ? 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)'
              : 'linear-gradient(135deg, #e0f2fe 0%, #f0f9ff 100%)',
          border: '1px solid',
          borderColor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,140,255,0.1)',
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', sm: 'center' },
          gap: 2
        }}
      >
        <Stack direction="row" spacing={2} alignItems="center">
          <Avatar
            sx={{
              width: 64,
              height: 64,
              bgcolor: theme.palette.primary.main,
              boxShadow: '0 8px 24px -4px rgba(0, 120, 255, 0.4)'
            }}
          >
            <BusinessIcon sx={{ fontSize: 36, color: '#fff' }} />
          </Avatar>
          <Box>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" sx={{ mb: 0.5 }}>
              <Typography variant="h2" sx={{ fontWeight: 800 }}>
                {company?.name || 'Tashkilot profili'}
              </Typography>
              {company?.premium && (
                <Chip
                  icon={<StarIcon sx={{ fontSize: '16px !important', color: '#fff !important' }} />}
                  label="Premium"
                  size="small"
                  sx={{
                    bgcolor: '#8b5cf6',
                    color: '#fff',
                    fontWeight: 700,
                    fontSize: 12
                  }}
                />
              )}
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
              Tashkilot ID: <b>{company?.id}</b> | Hudud: <b>{company?.locationName}</b>
            </Typography>
          </Box>
        </Stack>

        <Stack direction="row" spacing={2} alignItems="center">
          <Box
            sx={{
              p: 1.5,
              px: 2,
              borderRadius: '16px',
              bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : '#fff',
              border: '1px solid rgba(0,0,0,0.05)',
              display: 'flex',
              alignItems: 'center',
              gap: 1.5
            }}
          >
            <CalendarIcon color="primary" />
            <Box>
              <Typography variant="caption" color="text.secondary">
                Amal qilish muddati
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                {company?.activeExpiresDate ? new Date(company.activeExpiresDate).toLocaleDateString() : 'Belgilanmagan'}
              </Typography>
            </Box>
          </Box>
        </Stack>
      </Paper>

      {/* Main Form Content */}
      <form onSubmit={handleSubmit}>
        <Grid container spacing={3}>
          {/* Left Column: General & System Integration Settings */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Card
              sx={{
                borderRadius: '20px',
                boxShadow: '0 10px 30px -10px rgba(0,0,0,0.05)',
                border: '1px solid rgba(0,0,0,0.05)',
                height: '100%'
              }}
            >
              <CardContent sx={{ p: 3 }}>
                <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 3 }}>
                  <LocationIcon color="primary" />
                  <Typography variant="h3" sx={{ fontWeight: 700 }}>
                    Umumiy profil ma'lumotlari
                  </Typography>
                </Stack>

                <Grid container spacing={2}>
                  <Grid size={{ xs: 12 }}>
                    <TextField
                      fullWidth
                      label="Joylashuv nomi (Tuman / Shahar)"
                      value={form.locationName || ''}
                      onChange={(e) => setForm({ ...form, locationName: e.target.value })}
                      slotProps={{
                        input: {
                          startAdornment: (
                            <InputAdornment position="start">
                              <LocationIcon fontSize="small" color="action" />
                            </InputAdornment>
                          )
                        }
                      }}
                    />
                  </Grid>

                  <Grid size={{ xs: 12 }}>
                    <TextField
                      fullWidth
                      label="Tashkilot telefon raqami"
                      value={form.phone || ''}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+998901234567"
                      slotProps={{
                        input: {
                          startAdornment: (
                            <InputAdornment position="start">
                              <PhoneIcon fontSize="small" color="action" />
                            </InputAdornment>
                          )
                        }
                      }}
                    />
                  </Grid>

                  <Grid size={{ xs: 12 }}>
                    <TextField
                      fullWidth
                      label="EkoPay Parent ID"
                      value={form.ekopayParentId || ''}
                      onChange={(e) => setForm({ ...form, ekopayParentId: e.target.value })}
                      placeholder="Masalan: 10045"
                      slotProps={{
                        input: {
                          startAdornment: (
                            <InputAdornment position="start">
                              <AccountTreeIcon fontSize="small" color="action" />
                            </InputAdornment>
                          )
                        }
                      }}
                    />
                  </Grid>

                  {/* SmartGPS (Wialon) integratsiyasi */}
                  <Grid size={{ xs: 12 }}>
                    <Paper variant="outlined" sx={{ p: 1.5, borderRadius: '12px' }}>
                      <Stack direction="row" spacing={1} sx={{ mb: 1.5, alignItems: 'center' }}>
                        <GpsFixedIcon color="primary" fontSize="small" />
                        <Typography variant="body2" sx={{ fontWeight: 700, flex: 1 }}>
                          SmartGPS (texnikalar GPS kuzatuvi)
                        </Typography>
                        {company?.smartGpsPasswordSet && <Chip size="small" color="success" variant="outlined" label="Parol saqlangan" />}
                      </Stack>
                      <Grid container spacing={1.5}>
                        <Grid size={{ xs: 12, sm: 6 }}>
                          <TextField
                            fullWidth
                            size="small"
                            label="Login"
                            autoComplete="off"
                            value={form.smartGpsLogin || ''}
                            onChange={(e) => setForm({ ...form, smartGpsLogin: e.target.value })}
                          />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6 }}>
                          <TextField
                            fullWidth
                            size="small"
                            label="Parol"
                            type={showSmartGpsPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            placeholder={company?.smartGpsPasswordSet ? "O'zgartirish uchun yangisini kiriting" : ''}
                            value={form.smartGpsPassword || ''}
                            onChange={(e) => setForm({ ...form, smartGpsPassword: e.target.value })}
                            slotProps={{
                              input: {
                                endAdornment: (
                                  <InputAdornment position="end">
                                    <Button size="small" sx={{ minWidth: 0 }} onClick={() => setShowSmartGpsPassword((v) => !v)}>
                                      {showSmartGpsPassword ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
                                    </Button>
                                  </InputAdornment>
                                )
                              }
                            }}
                          />
                        </Grid>
                        <Grid size={{ xs: 12 }}>
                          <TextField
                            fullWidth
                            size="small"
                            label="Server manzili"
                            placeholder="https://2.smartgps.uz"
                            helperText="Bo'sh qoldirilsa https://2.smartgps.uz ishlatiladi"
                            value={form.smartGpsBaseUrl || ''}
                            onChange={(e) => setForm({ ...form, smartGpsBaseUrl: e.target.value })}
                          />
                        </Grid>
                        <Grid size={{ xs: 12 }}>
                          <Button
                            variant="outlined"
                            size="small"
                            onClick={handleCheckSmartGps}
                            disabled={smartGpsCheck.loading}
                            startIcon={smartGpsCheck.loading ? <CircularProgress size={16} /> : <CheckCircleIcon />}
                          >
                            Ulanishni tekshirish
                          </Button>
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                            Login va parolni kiritib, to'g'ridan-to'g'ri tekshirishingiz mumkin.
                          </Typography>
                          {smartGpsCheck.message && (
                            <Alert severity={smartGpsCheck.ok ? 'success' : 'error'} sx={{ mt: 1, py: 0 }}>
                              {smartGpsCheck.message}
                            </Alert>
                          )}
                        </Grid>
                      </Grid>
                    </Paper>
                  </Grid>

                  {/* GPS dalolatnomasida abonent uyi joylashuvi */}
                  <Grid size={{ xs: 12 }}>
                    <Paper variant="outlined" sx={{ p: 1.5, borderRadius: '12px' }}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={!!form.requireLocationForGpsActs}
                            onChange={(e) => setForm({ ...form, requireLocationForGpsActs: e.target.checked })}
                          />
                        }
                        label={
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            GPS dalolatnomasida abonent uyi joylashuvi majburiy
                          </Typography>
                        }
                      />
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', ml: 6 }}>
                        Yoqilsa, GPS (xizmat ko'rsatilmagan) arizasini uy joylashuvi xaritada belgilanmaguncha yaratib bo'lmaydi. O'chirilgan
                        bo'lsa joylashuv ixtiyoriy kiritiladi.
                      </Typography>
                    </Paper>
                  </Grid>

                  {/* Maxsus topshiriq nazorati */}
                  <Grid size={{ xs: 12 }}>
                    <Paper variant="outlined" sx={{ p: 1.5, borderRadius: '12px' }}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={!!form.notifySpecialTaskStatus}
                            onChange={(e) => setForm({ ...form, notifySpecialTaskStatus: e.target.checked })}
                          />
                        }
                        label={
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            Maxsus topshiriq nazorati (elektr va telefon kiritishda)
                          </Typography>
                        }
                      />
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', ml: 6 }}>
                        Yoqilsa, botda nazoratchi elektr kodi yoki telefon raqami kiritganda ushbu abonent maxsus topshiriqda bor yoki yo'qligi eslatiladi, hamda tasdiqlash xabarlarida ko'rsatiladi.
                      </Typography>
                    </Paper>
                  </Grid>

                  {/* Sudga chiqarishda qarzdorlikni dalolatnoma bilan tekshirish */}
                  <Grid size={{ xs: 12 }}>
                    <Paper variant="outlined" sx={{ p: 1.5, borderRadius: '12px' }}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={!!form.requireDebtVerificationForCourt}
                            onChange={(e) => setForm({ ...form, requireDebtVerificationForCourt: e.target.checked })}
                          />
                        }
                        label={
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            Sudga chiqarishdan oldin qarzdorlik haqqoniyligini dalolatnoma orqali tekshirish
                          </Typography>
                        }
                      />
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', ml: 6 }}>
                        {
                          "Yoqilsa, sud sessiyalarida aholi nazoratchisi tomonidan qarzdorlik haqqoniyligi bo'yicha imzolangan dalolatnoma talab etiladi. O'chirilsa, tekshiruv bosqichisiz to'g'ridan-to'g'ri sudga tayyorlash mumkin."
                        }
                      </Typography>
                    </Paper>
                  </Grid>

                  {/* Yashovchi sonini hujjatsiz (avto PDF chek bilan) ko'paytirish */}
                  <Grid size={{ xs: 12 }}>
                    <Paper variant="outlined" sx={{ p: 1.5, borderRadius: '12px' }}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={!!form.allowDirectInhabitantIncrease}
                            onChange={(e) => setForm({ ...form, allowDirectInhabitantIncrease: e.target.checked })}
                          />
                        }
                        label={
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            Yashovchi sonini hujjatsiz (avto PDF chek bilan) ko&apos;paytirishga ruxsat
                          </Typography>
                        }
                      />
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', ml: 6 }}>
                        {
                          "Yoqilsa, tashkilot xodimlari Xatlov va Abonent 360 sahifalarida yashovchi sonini qo'lda hujjat yuklamasdan, avtomatik yaratilgan PDF chek bilan TozaMakon maxsus qulayligi orqali (aktsiz) ko'paytira oladi. O'chirilsa, bu tugma yashiriladi va hujjat yuklash talab etiladi."
                        }
                      </Typography>
                    </Paper>
                  </Grid>

                  {/* Murojaat Xodimlari Telegram ID lari (Array) */}
                  <Grid size={{ xs: 12 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>
                      Murojaat bo'yicha viloyat xodimlari Telegram ID lari (massiv)
                    </Typography>
                    <Stack direction="row" spacing={1} sx={{ mb: 1.5 }}>
                      <TextField
                        fullWidth
                        size="small"
                        label="Telegram User ID qo'shish"
                        placeholder="Masalan: 12345678, 87654321"
                        value={newTelegramIdInput}
                        onChange={(e) => setNewTelegramIdInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            if (newTelegramIdInput.trim()) {
                              const added = newTelegramIdInput
                                .split(',')
                                .map((i) => i.trim())
                                .filter((i) => i && !(form.murojaatTelegramIds || []).includes(i));
                              if (added.length > 0) {
                                setForm({
                                  ...form,
                                  murojaatTelegramIds: [...(form.murojaatTelegramIds || []), ...added]
                                });
                                setNewTelegramIdInput('');
                              }
                            }
                          }
                        }}
                      />
                      <Button
                        variant="outlined"
                        onClick={() => {
                          if (newTelegramIdInput.trim()) {
                            const added = newTelegramIdInput
                              .split(',')
                              .map((i) => i.trim())
                              .filter((i) => i && !(form.murojaatTelegramIds || []).includes(i));
                            if (added.length > 0) {
                              setForm({
                                ...form,
                                murojaatTelegramIds: [...(form.murojaatTelegramIds || []), ...added]
                              });
                              setNewTelegramIdInput('');
                            }
                          }
                        }}
                        sx={{ borderRadius: '10px', px: 3, fontWeight: 600, textTransform: 'none' }}
                      >
                        Qo'shish
                      </Button>
                    </Stack>

                    {/* Chips rendering */}
                    <Box
                      sx={{
                        p: 1.5,
                        borderRadius: '12px',
                        bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : 'grey.50',
                        border: '1px solid rgba(0,0,0,0.06)',
                        minHeight: 48,
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: 0.8,
                        alignItems: 'center'
                      }}
                    >
                      {(form.murojaatTelegramIds || []).length === 0 ? (
                        <Typography variant="caption" color="text.secondary">
                          Hozircha hech qanday Telegram ID qo'shilmagan
                        </Typography>
                      ) : (
                        (form.murojaatTelegramIds || []).map((id) => (
                          <Chip
                            key={id}
                            label={id}
                            size="small"
                            color="primary"
                            variant="outlined"
                            onDelete={() => {
                              setForm({
                                ...form,
                                murojaatTelegramIds: (form.murojaatTelegramIds || []).filter((i) => i !== id)
                              });
                            }}
                            sx={{ fontWeight: 600 }}
                          />
                        ))
                      )}
                    </Box>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.8 }}>
                      💡 Ushbu Telegram ID lar kelgusida murojaatlar guruhidan muhim xabarlarni ajratib olish va saralash uchun ishlatiladi.
                    </Typography>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>

          {/* Right Column: Telegram Groups Configuration */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Card
              sx={{
                borderRadius: '20px',
                boxShadow: '0 10px 30px -10px rgba(0,0,0,0.05)',
                border: '1px solid rgba(0,0,0,0.05)'
              }}
            >
              <CardContent sx={{ p: 3 }}>
                <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 3 }}>
                  <TelegramIcon color="primary" />
                  <Typography variant="h3" sx={{ fontWeight: 700 }}>
                    Telegram guruhlari va kanallari
                  </Typography>
                </Stack>

                <Grid container spacing={2}>
                  {telegramFields.map((field) => {
                    const fieldValue = (form as any)[field.key] || '';
                    const verifyState = verifications[field.key];

                    return (
                      <Grid size={{ xs: 12 }} key={field.key}>
                        <Box sx={{ mb: 0.5 }}>
                          <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>
                            {field.label}
                          </Typography>
                          <Stack direction="row" spacing={1}>
                            <TextField
                              fullWidth
                              size="small"
                              value={fieldValue}
                              placeholder={field.placeholder}
                              onChange={(e) => {
                                setForm({ ...form, [field.key]: e.target.value });
                                setVerifications((prev) => ({
                                  ...prev,
                                  [field.key]: { loading: false }
                                }));
                              }}
                            />
                            <Button
                              variant="outlined"
                              color="primary"
                              disabled={verifyState?.loading || !fieldValue}
                              onClick={() => handleVerifyChat(field.key, fieldValue)}
                              sx={{
                                borderRadius: '10px',
                                minWidth: '120px',
                                textTransform: 'none',
                                fontWeight: 600
                              }}
                            >
                              {verifyState?.loading ? <CircularProgress size={18} /> : 'Tekshirish'}
                            </Button>
                          </Stack>

                          {/* Verification result status badge */}
                          {verifyState?.verified && (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mt: 1, color: 'success.main' }}>
                              <CheckCircleIcon fontSize="small" />
                              <Typography variant="caption" sx={{ fontWeight: 700 }}>
                                Ulangan: {verifyState.chatTitle}
                              </Typography>
                            </Box>
                          )}

                          {verifyState?.verified === false && (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mt: 1, color: 'error.main' }}>
                              <ErrorIcon fontSize="small" />
                              <Typography variant="caption" sx={{ fontWeight: 600 }}>
                                {verifyState.error || 'Ulanish amalga oshmadi'}
                              </Typography>
                            </Box>
                          )}
                        </Box>
                      </Grid>
                    );
                  })}
                </Grid>
              </CardContent>
            </Card>
          </Grid>

          {/* Full Width Section: Telegram Bot Instructions (Hint Banner) */}
          <Grid size={{ xs: 12 }}>
            <Alert
              severity="info"
              icon={<HelpIcon fontSize="large" />}
              sx={{
                borderRadius: '20px',
                p: 2.5,
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(2, 132, 199, 0.15)' : '#e0f2fe',
                color: theme.palette.mode === 'dark' ? '#38bdf8' : '#0369a1',
                border: '1px solid rgba(2, 132, 199, 0.2)'
              }}
            >
              <AlertTitle sx={{ fontWeight: 800, fontSize: '1.1rem', mb: 1 }}>
                💡 Telegram guruh (yoki kanal) ID raqamini olish bo'yicha qo'llanma
              </AlertTitle>
              <Typography variant="body2" sx={{ lineHeight: 1.7, fontSize: '0.95rem' }}>
                Telegram guruh yoki kanalni tizimga muvaffaqiyatli ulash uchun quyidagi oddiy ketma-ketlikni bajaring:
              </Typography>
              <Box component="ol" sx={{ pl: 2.5, mt: 1, mb: 1, '& li': { mb: 0.8, fontWeight: 500 } }}>
                <li>
                  Tizimning rasmiy <b>Telegram botini</b> tegishli guruh yoki kanalga a'zo qilib qo'shing va botga{' '}
                  <b>administrator (admin)</b> huquqini bering.
                </li>
                <li>
                  Ushbu guruh chatiga kirib,{' '}
                  <b>
                    <code>chat_id</code>
                  </b>{' '}
                  deb xabar yuboring (kichik harflar bilan, probelsiz).
                </li>
                <li>
                  Telegram bot guruh chatiga javoban guruhning noyob ID raqamini (masalan:{' '}
                  <b>
                    <code>-100123456789</code>
                  </b>
                  ) yuboradi.
                </li>
                <li>
                  Shu ID raqamini nusxalab oling va yuqoridagi mos maydonga kiriting hamda <b>"Tekshirish"</b> tugmasi orqali bot ulanishini
                  tasdiqlang.
                </li>
              </Box>
            </Alert>
          </Grid>

          {/* Action Footer */}
          <Grid size={{ xs: 12 }}>
            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                borderRadius: '20px',
                display: 'flex',
                justify: 'flex-end',
                gap: 2,
                border: '1px solid rgba(0,0,0,0.05)'
              }}
            >
              <Button
                variant="outlined"
                color="inherit"
                onClick={fetchCompanyProfile}
                startIcon={<RefreshIcon />}
                sx={{ borderRadius: '12px', px: 3 }}
              >
                Qaytadan yuklash
              </Button>

              <Button
                type="submit"
                variant="contained"
                color="primary"
                disabled={saving}
                startIcon={saving ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
                sx={{ borderRadius: '12px', px: 4, py: 1.2, fontWeight: 700, fontSize: '1rem' }}
              >
                {saving ? 'Saqlanmoqda...' : "O'zgarishlarni saqlash"}
              </Button>
            </Paper>
          </Grid>
        </Grid>
      </form>
    </Box>
  );
}
