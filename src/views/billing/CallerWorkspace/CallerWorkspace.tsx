import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  Grid, // MUI v9 standartidagi yangilangan Grid komponenti
  Paper,
  Typography,
  Button,
  Stack,
  Divider,
  List,
  ListItem,
  ListItemText,
  Alert,
  TextField,
  Tabs,
  Tab,
  IconButton,
  Tooltip,
  Chip,
  Backdrop,
  CircularProgress,
  Menu,
  MenuItem,
  Avatar
} from '@mui/material';
import {
  CheckCircle as SuccessIcon,
  Cancel as FailIcon,
  ErrorOutlineOutlined as InfoIcon,
  Message as MessageIcon
} from '@mui/icons-material';
import dayjs from 'dayjs';
import { useNavigate, useParams } from 'react-router-dom';
import { CallResult, createCallWarningsService, ICallStats, ICallWarning } from 'services/caller.service';
import api from 'utils/api';
import { isFuturePeriod, useAbonentStore } from '../Abonent/hooks/abonentStore';
import { toast } from 'react-toastify';
import { useTranslation } from 'react-i18next';
import { useGetUnansweredList } from './hooks/useGetUnansweredList';

export const CallerWorkspace: React.FC = () => {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState<ICallWarning | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [note, setNote] = useState('');
  const callerService = createCallWarningsService(api);
  const [balanceYearEnd, setBalanceYearEnd] = useState(0);
  const {
    getDetails,
    abonentDetails,
    getIncomePredicts,
    balancePredicts,
    fetchBlockReport,
    blockReport,
    getCitizensDetails,
    setResidentPhoto
  } = useAbonentStore();
  const [todayStats, setTodayStats] = useState<ICallStats>({
    summary: {
      completed: 0,
      rejected: 0,
      totalCalls: 0,
      unanswered: 0,
      uniqueResidents: 0
    },
    timeline: []
  });

  // Skriptlar ro'yxati
  const scriptParams = {
    fullName: abonentDetails?.fullName || '',
    debt: abonentDetails?.balance?.kSaldo?.toLocaleString() || '0'
  };
  const SCRIPTS = {
    POLITE: t('callerWorkspace.scripts.polite', scriptParams),
    DEMAND: t('callerWorkspace.scripts.demand', scriptParams),
    WARNING: t('callerWorkspace.scripts.warning', scriptParams)
  };

  const updateAbonentInfo = async (residentId: number) => {
    await getDetails(residentId);
    const periodYearEnd = dayjs().endOf('year').format('MM.YYYY');
    const canPredictYearEnd = isFuturePeriod(periodYearEnd);

    const details = useAbonentStore.getState().abonentDetails;
    const promises: any[] = [
      ...(canPredictYearEnd ? [getIncomePredicts(residentId, periodYearEnd).catch(() => {})] : []),
      fetchBlockReport(residentId)
    ];

    if (details?.citizen && !details.citizen.photo && details.citizen.pnfl && details.citizen.passport) {
      promises.push(
        getCitizensDetails({
          birthDate: dayjs(details.citizen.birthDate).format('YYYY-MM-DD'),
          pnfl: details.citizen.pnfl,
          passport: details.citizen.passport,
          photoStatus: 'WITH_PHOTO'
        }).then((citizenData) => {
          if (citizenData && typeof citizenData.photo === 'string') {
            setResidentPhoto(citizenData.photo);
          }
        }).catch((err) => {
          console.error("Fuqaro rasmini yuklashda xatolik:", err);
        })
      );
    }

    await Promise.all(promises);

    const balanceYearEnd = canPredictYearEnd
      ? useAbonentStore.getState().balancePredicts?.balancePredictItems.find((b) => b.period === periodYearEnd)?.balanceAmount
      : details?.balance?.kSaldo;
    setBalanceYearEnd(balanceYearEnd || 0);
  };

  useEffect(() => {
    const fetchSubscriber = async () => {
      if (!id) return;
      setLoading(true);

      try {
        const response = await callerService.claim(id);
        await updateAbonentInfo(response.content.residentId);
        setData(response.content);
      } catch (error: any) {
        const errorMsg = error?.response?.data?.message;
        const content = error?.response?.data?.content;

        if (errorMsg === 'Sizda tugallanmagan vazifa bor') {
          if (content?._id !== id) {
            toast.error(errorMsg);
            navigate(`/caller/warnings/${content._id}`);
          } else {
            await updateAbonentInfo(content.residentId);
            setData(content);
          }
        } else if (errorMsg === "Bu abonent allaqachon band qilingan yoki holati o'zgargan.") {
          await handleGoNext();
        } else {
          console.error("Ma'lumot olishda xato:", error);
          toast.error(errorMsg || t('callerWorkspace.unknownError'));
        }
      } finally {
        setLoading(false);
      }
    };

    fetchSubscriber();

    async function fetchStats() {
      const data = await callerService.getDailyStats(dayjs().startOf('day').toISOString(), dayjs().toISOString(), 'daily');
      setTodayStats(data.content);
      callerService.getOperatorStats(dayjs().startOf('month').toISOString(), dayjs().endOf('month').toISOString());
    }
    fetchStats();
  }, [id]);

  const handleGoNext = async () => {
    try {
      const next = await callerService.getNext();
      const nextId = next.content?._id;

      if (nextId) {
        setNote('');
        navigate(`/caller/warnings/${nextId}`);
      } else {
        toast.success(next.message || t('callerWorkspace.allCallsCompleted'), { autoClose: false });
        navigate('/');
      }
    } catch (error) {
      console.error('Navbatdagi abonentni olishda xato:', error);
    }
  };

  const handleAction = async (status: CallResult) => {
    try {
      setSubmitting(true);
      const payload = {
        result: status,
        comment: note,
        phoneNumber: abonentDetails?.phone || '',
        fullName: abonentDetails?.fullName || ''
      };

      await callerService.setResult(id!, payload);
      await handleGoNext();
    } catch (error) {
      console.error('Saqlashda xatolik:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const [anchorElUnansweredList, setAnchorElUnansweredList] = useState<null | HTMLElement>(null);
  const handleClickUnansweredStat = (e: any) => {
    setAnchorElUnansweredList(e.currentTarget);
  };
  const handleCloseUnansweredList = () => {
    setAnchorElUnansweredList(null);
  };

  const { data: unansweredList, mutate } = useGetUnansweredList();
  useEffect(() => {
    mutate();
  }, [id]);

  if (loading)
    return (
      <Backdrop open>
        <CircularProgress />
      </Backdrop>
    );
  if (!data) return <Typography>{t('callerWorkspace.noDataFound')}</Typography>;

  return (
    <Box sx={{ p: 2, bgcolor: 'background.default', transition: '0.3s' }}>
      {/* 1. Header: Statistika paneli */}
      <Grid container spacing={1.5} sx={{ mb: 2 }}>
        {[
          {
            label: t('callerWorkspace.stats.todayTotal'),
            val: todayStats.summary.completed + todayStats.summary.rejected + todayStats.summary.unanswered,
            color: 'primary.main',
            bg: 'primary.light'
          },
          { label: t('callerWorkspace.stats.successful'), val: todayStats.summary.completed, color: 'success.dark', bg: 'success.light' },
          {
            label: t('callerWorkspace.stats.unanswered'),
            val: todayStats.summary.unanswered,
            color: 'warning.dark',
            bg: 'warning.light',
            onClick: handleClickUnansweredStat
          },
          { label: t('callerWorkspace.stats.wrongNumber'), val: todayStats.summary.rejected, color: 'error.main', bg: 'error.light' }
        ].map((stat) => (
          <Grid size={{ xs: 6, md: 3 }} key={stat.label}>
            <Paper
              variant="outlined"
              sx={{
                p: 1.5,
                textAlign: 'center',
                borderColor: stat.color,
                bgcolor: (theme) => (theme.palette.mode === 'dark' ? 'transparent' : stat.bg),
                opacity: 0.9,
                cursor: stat.onClick ? 'pointer' : 'default'
              }}
              onClick={stat.onClick}
            >
              <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary' }}>
                {stat.label}
              </Typography>
              <Typography variant="h5" sx={{ color: stat.color, fontWeight: 800 }}>
                {stat.val}
              </Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      {/* Javobsiz qolgan qo'ng'iroqlar ro'yxati */}
      <Menu
        open={Boolean(anchorElUnansweredList)}
        anchorEl={anchorElUnansweredList}
        onClose={handleCloseUnansweredList}
        sx={{ maxHeight: 500 }}
      >
        {unansweredList?.content.map((item) => (
          <MenuItem key={item._id} onClick={handleCloseUnansweredList}>
            {item.accountNumber} - {item.calls[item.calls.length - 1]?.phoneNumber} - {item.calls[item.calls.length - 1]?.fullName}
          </MenuItem>
        ))}
      </Menu>

      <Grid container spacing={2}>
        {/* 2. Asosiy ishchi maydon (70%) */}
        <Grid size={{ xs: 12, md: 8 }}>
          <Paper sx={{ p: 3, borderRadius: 2 }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mb: 3 }}>
              {['BLOCK', 'ALREADY_BLOCK'].includes(blockReport?.blockStatus || '') && (
                <Alert color="error" severity="error" sx={{ mb: 1, width: '100%' }}>
                  {t('abonentCardPage.blockedByHet')}: {dayjs(blockReport?.blockDate).format('DD.MM.YYYY')}{' '}
                  {blockReport?.blockDebt?.toLocaleString()} {t('uzs')}
                </Alert>
              )}

              <Box sx={{ display: 'flex', gap: 3, alignItems: 'flex-start' }}>
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: '100px', width: '100px' }}>
                  <Avatar
                    variant="rounded"
                    src={abonentDetails?.citizen?.photo ? 'data:image/png;base64,' + abonentDetails.citizen.photo : undefined}
                    sx={{
                      width: '100px',
                      height: '120px',
                      borderRadius: '8px',
                      bgcolor: '#f0f2f5',
                      border: '1px solid #eef2f6'
                    }}
                  />
                  <Typography variant="caption" sx={{ color: 'text.secondary', mt: 0.5 }}>
                    {abonentDetails?.citizen?.birthDate ? dayjs(abonentDetails.citizen.birthDate).format('DD.MM.YYYY') : ''}
                  </Typography>
                </Box>

                <Box sx={{ flex: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Box>
                      <Typography variant="caption" color="secondary" sx={{ fontWeight: 'bold', letterSpacing: 1 }}>
                        ID: #{abonentDetails?.id} — {t('callerWorkspace.labels.accountNumber')}:{' '}
                        <Typography
                          sx={{ fontSize: '1.2rem', display: 'inline', color: 'text.primary', fontWeight: 'bold', textDecoration: 'underline' }}
                        >
                          {abonentDetails?.accountNumber?.replace(/(\d{3})(\d{3})(\d{3})(\d{3})/, '$1 $2 $3 $4')}
                        </Typography>
                      </Typography>

                      <Typography variant="h3" sx={{ mt: 0.5, fontWeight: 700, color: 'text.primary' }}>
                        {abonentDetails?.fullName}
                      </Typography>

                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        <b>{t('callerWorkspace.labels.birthYear')}:</b> {dayjs(abonentDetails?.citizen?.birthDate).get('year')} | <b>{t('callerWorkspace.labels.phone')}:</b> {abonentDetails?.phone}
                      </Typography>

                      <Typography variant="body2" sx={{ color: 'text.primary', mt: 0.5, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <strong>{t('callerWorkspace.labels.address')}:</strong>{' '}
                        {[
                          `${abonentDetails?.mahallaName} ${t('callerWorkspace.labels.mfy')}`,
                          `${abonentDetails?.streetName} ${t('callerWorkspace.labels.street')}`,
                          `${abonentDetails?.house?.homeNumber} ${t('callerWorkspace.labels.house')}`
                        ].join(', ')}
                      </Typography>
                    </Box>

                    {(abonentDetails?.balance?.kSaldo || 0) > 0 && (
                      <Chip label={t('callerWorkspace.labels.debtor')} color="error" variant="filled" sx={{ fontWeight: 'bold' }} />
                    )}
                  </Box>
                </Box>
              </Box>

              <Grid container spacing={1}>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Alert severity="error" icon={false} sx={{ py: 0.5, textAlign: 'center', border: '1px solid' }}>
                    <Typography variant="h3" sx={{ lineHeight: 1.2 }}>
                      {abonentDetails?.balance.kSaldo.toLocaleString()}
                    </Typography>
                    <Typography variant="caption" sx={{ fontSize: '0.7rem', textTransform: 'uppercase' }}>
                      {t('callerWorkspace.labels.debt')}
                    </Typography>
                  </Alert>
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Alert severity="warning" icon={false} sx={{ py: 0.5, textAlign: 'center', border: '1px solid' }}>
                    <Typography variant="h3" sx={{ lineHeight: 1.2 }}>
                      {balanceYearEnd.toLocaleString()}
                    </Typography>
                    <Typography variant="caption" sx={{ fontSize: '0.7rem', textTransform: 'uppercase' }}>
                      {t('callerWorkspace.labels.yearEnd')}
                    </Typography>
                  </Alert>
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Alert severity="info" icon={false} sx={{ py: 0.5, textAlign: 'center', border: '1px solid' }}>
                    <Typography variant="h3" sx={{ lineHeight: 1.2 }}>
                      {abonentDetails?.house.inhabitantCnt} {t('callerWorkspace.labels.peopleSuffix')}
                    </Typography>
                    <Typography variant="caption" sx={{ fontSize: '0.7rem', textTransform: 'uppercase' }}>
                      {t('callerWorkspace.labels.members')}
                    </Typography>
                  </Alert>
                </Grid>
                <Grid size={{ xs: 6, sm: 3 }}>
                  <Alert severity="success" icon={false} sx={{ py: 0.5, textAlign: 'center', border: '1px solid' }}>
                    <Typography variant="h3" sx={{ lineHeight: 1.2 }}>
                      {abonentDetails?.balance.rate}
                    </Typography>
                    <Typography variant="caption" sx={{ fontSize: '0.7rem', textTransform: 'uppercase' }}>
                      {t('callerWorkspace.labels.tariff')}
                    </Typography>
                  </Alert>
                </Grid>
              </Grid>
            </Box>

            {/* Amallar tugmalari */}
            <Stack direction="row" spacing={1.5}>
              <Button
                fullWidth
                variant="contained"
                color="success"
                size="large"
                startIcon={<SuccessIcon />}
                onClick={() => handleAction('warned')}
                disabled={submitting}
              >
                {t('callerWorkspace.actions.warned')}
              </Button>
              <Button
                fullWidth
                variant="contained"
                color="warning"
                size="large"
                startIcon={<FailIcon />}
                onClick={() => handleAction('unanswered')}
                disabled={submitting}
              >
                {t('callerWorkspace.actions.busyLater')}
              </Button>
              <Button
                fullWidth
                variant="outlined"
                color="error"
                size="large"
                startIcon={<InfoIcon />}
                onClick={() => handleAction('wrongNumber')}
                disabled={submitting}
              >
                {t('callerWorkspace.actions.wrongNumber')}
              </Button>
            </Stack>

            <TextField
              fullWidth
              multiline
              rows={2}
              margin="normal"
              label={t('callerWorkspace.noteLabel')}
              placeholder={t('callerWorkspace.notePlaceholder')}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              sx={{ mt: 3 }}
            />
          </Paper>
        </Grid>

        {/* 3. Yon panel (Sidebar - 30%) */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Stack spacing={2}>
            {/* Skriptlar Tabi */}
            <Paper sx={{ p: 1 }}>
              <Tabs value={activeTab} onChange={(_, v) => setActiveTab(v)} variant="fullWidth">
                <Tab label={t('callerWorkspace.tabs.polite')} sx={{ fontSize: '1rem' }} />
                <Tab label={t('callerWorkspace.tabs.demand')} sx={{ fontSize: '1rem' }} />
                <Tab label={t('callerWorkspace.tabs.warning')} sx={{ fontSize: '1rem' }} />
              </Tabs>
              <Box sx={{ p: 2, minHeight: '80px' }}>
                <Typography variant="body1" color="text.primary" sx={{ fontStyle: 'italic', fontSize: '1.9rem' }}>
                  "{' '}
                  {activeTab === 0 ? SCRIPTS.POLITE : activeTab === 1 ? SCRIPTS.DEMAND : SCRIPTS.WARNING}
                  "
                </Typography>
              </Box>
            </Paper>

            {/* Tarix paneli */}
            <Paper sx={{ p: 2 }}>
              <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 'bold' }}>
                {t('callerWorkspace.callHistory')}
              </Typography>
              <List dense sx={{ maxHeight: '180px', overflowY: 'auto' }}>
                {data.calls.map((item, index) => (
                  <ListItem key={index} divider sx={{ px: 0 }}>
                    <ListItemText
                      primary={dayjs(item.date).format('DD.MM.YYYY HH:mm')}
                      secondary={`${t(('callResults.' + item.result) as 'callResults.warned')} - ${item.userId.fullName}`}
                      slotProps={{
                        primary: {
                          variant: 'caption',
                          sx: { fontWeight: 'bold' }
                        }
                      }}
                    />
                    <Tooltip title={item.comment} arrow placement="left">
                      <IconButton size="small" color="primary">
                        <MessageIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </ListItem>
                ))}
              </List>
            </Paper>
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
};
