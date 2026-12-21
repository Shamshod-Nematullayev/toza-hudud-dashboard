import InfoChips from '../InfoChips';
import AbonentProfileCard from '../AbonentProfileCard';
import { useAbonentStore } from '../hooks/abonentStore';
import { useAbonentLogic } from '../hooks/useAbonentLogic';
import {
  Alert,
  Box,
  Button,
  Card,
  CircularProgress,
  Grid,
  IconButton,
  LinearProgress,
  Skeleton,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { CompactKeyValue } from 'ui-component/cards/AbonentCardView';
import { t } from 'i18next';
import { NameHistory } from '../NameHistoryCard';
import { Refresh as RefreshIcon, SaveAlt } from '@mui/icons-material';
import { formatPhoneNumber } from 'views/tools/formatters';
import AbonentLocationCard from '../AbonentLocationCard';

function AbonentDetails() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const {
    abonentDetails,
    abonentPreview,
    abonentDetailsFailed,
    incomeStats,
    balancePredicts,
    hetAbonent,
    cadastrAbonent,
    cadastrAbonentError,
    abonentDetailsHetLoading,
    abonentDetailsCadastrLoading,
    detailsHistory,
    updatePhone,
    fetchCadastrAbonent
  } = useAbonentStore();
  const { periodEndYear, residentId } = useAbonentLogic();
  // TozaMakon javobi kelguncha qidiruvda topilgan (GreenZone) ma'lumotni ko'rsatamiz
  const previewDetails = !abonentDetails && abonentPreview?.id === residentId ? abonentPreview : null;
  const displayDetails = abonentDetails ?? previewDetails;

  const balanceToYearEnd = balancePredicts?.balancePredictItems.find((i) => i.period === periodEndYear)?.balanceAmount || null;

  const hetPhone = hetAbonent?.phone || '';
  const displayPhone = hetPhone.length === 12 ? hetPhone.slice(3) : hetPhone;
  const isDifferent = hetPhone && displayPhone !== abonentDetails?.phone;

  const handleClickImportPhone = () => {
    updatePhone(displayPhone);
  };
  const cadastralNumber = displayDetails?.house?.cadastralNumber;
  const handleRefreshCadastr = () => {
    if (!cadastralNumber || abonentDetailsCadastrLoading) return;
    void fetchCadastrAbonent(cadastralNumber);
  };
  const isLoading = !abonentDetails;
  const isNameHistoryLoading = !displayDetails;

  const renderSkeletonRows = (count = 5) =>
    Array.from(new Array(count)).map((_, index) => (
      <Box key={index} sx={{ display: 'flex', justifyContent: 'space-between', py: 1, borderBottom: '1px solid #eee' }}>
        <Skeleton variant="text" width="30%" height={20} />
        <Skeleton variant="text" width="60%" height={20} />
      </Box>
    ));
  return (
    <>
      {previewDetails && abonentDetailsFailed && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          TozaMakon javob bermadi. GreenZone bazasidagi ma'lumotlar ko'rsatilmoqda — balans eskirgan bo'lishi mumkin.
        </Alert>
      )}
      {previewDetails && !abonentDetailsFailed && (
        <Alert
          severity="info"
          icon={<CircularProgress size={18} color="inherit" />}
          sx={{ mb: 2, position: 'relative', overflow: 'hidden' }}
        >
          Abonent topildi. Balans va to'liq ma'lumotlar TozaMakon'dan yuklanmoqda…
          <LinearProgress color="info" sx={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 2 }} />
        </Alert>
      )}

      {/* 1. InfoChips - Konteyner saqlanadi */}
      {isLoading ? (
        <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} variant="rounded" width="25%" height={80} />
          ))}
        </Box>
      ) : (
        <InfoChips
          {...{
            balance: abonentDetails?.balance.kSaldo * -1,
            balanceToYearEnd: balanceToYearEnd !== null ? balanceToYearEnd * -1 : null,
            calculated: abonentDetails?.balance.accrual,
            inhabitantCount: abonentDetails?.house.inhabitantCnt,
            registeredInhabitants: abonentDetails.house.miaInhabitantCnt || 0,
            payments: incomeStats.find((i) => i.period === abonentDetails?.balance.period)?.income || 0,
            period: abonentDetails?.balance.period,
            tariff: Number(abonentDetails?.balance.rate)
          }}
        />
      )}

      {/* 2. Profile Card */}
      <AbonentProfileCard data={displayDetails} />

      <Grid container spacing={2} sx={{ mt: 1 }}>
        {/* 3. HET Abonent Card */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ p: 2, boxShadow: '2', height: '100%', minHeight: isMobile ? 'auto' : 300 }}>
            <Typography variant="h6" sx={{ mb: 1 }}>
              {t('hetAbonent')}
            </Typography>
            {isLoading || abonentDetailsHetLoading ? (
              renderSkeletonRows(5)
            ) : (
              <CompactKeyValue
                divider
                data={[
                  { key: t('tableHeaders.fullName'), value: hetAbonent?.fullName },
                  {
                    key: t('tableHeaders.phone'),
                    value: (
                      <Typography sx={{ fontWeight: 'bold' }}>
                        {formatPhoneNumber(displayPhone)}
                        {isDifferent && (
                          <Tooltip title={t('buttons.importPhone')}>
                            <IconButton size="small" color="info" onClick={handleClickImportPhone}>
                              <SaveAlt />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Typography>
                    )
                  },
                  { key: t('tableHeaders.cadastralNumber'), value: hetAbonent?.cadastralNumber },
                  { key: t('tableHeaders.address'), value: hetAbonent?.address },
                  { key: t('tableHeaders.pnfl'), value: hetAbonent?.pinfl }
                ]}
              />
            )}
          </Card>
        </Grid>

        {/* 4. Cadastr Card */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ p: 2, boxShadow: '2', height: '100%', minHeight: isMobile ? 'auto' : 300 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="h6">{t('cadastrAbonent')}</Typography>
              <Tooltip title="Yangilash">
                <span>
                  <IconButton
                    size="small"
                    color={cadastrAbonentError ? 'error' : 'primary'}
                    onClick={handleRefreshCadastr}
                    disabled={!cadastralNumber || isLoading || abonentDetailsCadastrLoading}
                  >
                    {abonentDetailsCadastrLoading ? <CircularProgress size={18} color="inherit" /> : <RefreshIcon fontSize="small" />}
                  </IconButton>
                </span>
              </Tooltip>
            </Box>
            {isLoading || abonentDetailsCadastrLoading ? (
              renderSkeletonRows(5)
            ) : cadastrAbonentError ? (
              <Box sx={{ py: 2, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 1.5 }}>
                <Alert
                  severity="error"
                  variant="outlined"
                  sx={{
                    width: '100%',
                    bgcolor: alpha(theme.palette.error.main, theme.palette.mode === 'dark' ? 0.15 : 0.06)
                  }}
                >
                  <Typography variant="body2" color="error.main" sx={{ fontWeight: 500, wordBreak: 'break-word' }}>
                    {cadastrAbonentError.message}
                    {cadastrAbonentError.code && !cadastrAbonentError.message.includes(cadastrAbonentError.code)
                      ? ` [${cadastrAbonentError.code}]`
                      : ''}
                  </Typography>
                </Alert>
                <Button size="small" variant="outlined" color="error" onClick={handleRefreshCadastr} startIcon={<RefreshIcon />}>
                  Qayta urinish
                </Button>
              </Box>
            ) : (
              <CompactKeyValue
                divider
                data={[
                  { key: t('tableHeaders.fullName'), value: cadastrAbonent?.owners[0]?.name },
                  { key: t('tableHeaders.inn'), value: cadastrAbonent?.owners[0]?.inn },
                  { key: t('tableHeaders.cadastralNumber'), value: cadastrAbonent?.cadastralNumber },
                  { key: t('tableHeaders.address'), value: cadastrAbonent?.fullAddress },
                  { key: t('tableHeaders.pnfl'), value: cadastrAbonent?.owners[0]?.pinfl }
                ]}
              />
            )}
          </Card>
        </Grid>

        {/* 5. Name History */}
        <Grid size={{ xs: 12, md: 4 }}>
          {isNameHistoryLoading ? (
            <Card sx={{ p: 2, height: '100%' }}>
              <Skeleton variant="rectangular" height="100%" />
            </Card>
          ) : (
            <NameHistory
              data={[
                ...detailsHistory,
                {
                  accountNumber: Number(displayDetails?.accountNumber),
                  fullName: displayDetails?.fullName || '',
                  date: new Date().toISOString()
                }
              ]}
            />
          )}
        </Grid>

        {/* 6. Uy joylashuvi */}
        <Grid size={{ xs: 12 }}>
          <AbonentLocationCard abonent={abonentDetails} />
        </Grid>
      </Grid>
    </>
  );
}

export default AbonentDetails;
