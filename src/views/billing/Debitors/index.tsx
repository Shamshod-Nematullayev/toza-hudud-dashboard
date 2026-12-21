import React from 'react';
import {
  Badge,
  Box,
  Button,
  Chip,
  Drawer,
  IconButton,
  InputAdornment,
  Skeleton,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme
} from '@mui/material';
import {
  BoltOutlined,
  CloseOutlined,
  DownloadOutlined,
  HelpOutlineOutlined,
  RefreshOutlined,
  SearchOutlined,
  TuneOutlined
} from '@mui/icons-material';
import { DataGrid } from '@mui/x-data-grid';
import MainCard from 'ui-component/cards/MainCard';

import DebitorDetailDialog from './modals/DebitorDetailDialog';
import HetSyncScriptDialog from './modals/HetSyncScriptDialog';
import { HelpModal } from './modals/HelpModal';
import { Sidebar } from './DebitorsSideBar';
import { fmt } from './constants';
import { useDebitorsData } from './hooks/useDebitorsData';
import { SmsBanner, StatCard, PhoneStatCard, HetSyncStatCard, ReadyToBlockStatCard } from './components/DebitorStatCards';
import { getDebitorColumns } from './components/debitorColumns';
import DebitorMobileList from './components/DebitorMobileList';

export type { Debitor, OperationalQueue } from './constants';
export { QUEUE_CFG, SUBSTATUS_MAP } from './constants';

function Debitors() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileSidebarOpen, setMobileSidebarOpen] = React.useState(false);
  const [openSyncDialog, setOpenSyncDialog] = React.useState(false);
  const [helpOpen, setHelpOpen] = React.useState(false);

  const {
    isPremiumCompany,
    draft,
    setDraft,
    search,
    setSearch,
    activeFilterCount,
    smsbal,
    smsLoad,
    fetchSmsBalance,
    stats,
    dataGridProps,
    refresh,
    handleQuickFilter,
    applyFilters,
    resetFilters,
    applySearch,
    clearSearch,
    downloadExcel,
    isExcelPending,
    selectedDebitor,
    setSelectedDebitor,
    handleClickShow
  } = useDebitorsData();

  const currentPage = dataGridProps.paginationModel?.page || 0;
  const currentPageSize = dataGridProps.paginationModel?.pageSize || 25;

  const columns = React.useMemo(
    () =>
      getDebitorColumns({
        page: currentPage,
        pageSize: currentPageSize,
        rows: dataGridProps.rows || [],
        onShow: handleClickShow
      }),
    [currentPage, currentPageSize, dataGridProps.rows]
  );

  const sidebarElement = (
    <Sidebar
      status={draft.status}
      hetAccountStatus={draft.hetAccountStatus}
      phoneStatus={draft.phoneStatus}
      debtFrom={draft.debtFrom}
      debtTo={draft.debtTo}
      onStatusChange={(v) => setDraft((p) => ({ ...p, status: v }))}
      onHetAccountChange={(v) => setDraft((p) => ({ ...p, hetAccountStatus: v }))}
      onPhoneChange={(v) => setDraft((p) => ({ ...p, phoneStatus: v }))}
      onDebtFromChange={(v) => setDraft((p) => ({ ...p, debtFrom: v }))}
      onDebtToChange={(v) => setDraft((p) => ({ ...p, debtTo: v }))}
      onApply={() => {
        applyFilters();
        setMobileSidebarOpen(false);
      }}
      onReset={() => {
        resetFilters();
        setMobileSidebarOpen(false);
      }}
      onJobFinish={() => {
        refresh();
        fetchSmsBalance();
      }}
    />
  );

  return (
    <MainCard contentSX={{ padding: 0 }}>
      <Box sx={{ display: 'flex', height: '100%' }}>
        {!isMobile ? (
          sidebarElement
        ) : (
          <Drawer
            anchor="left"
            open={mobileSidebarOpen}
            onClose={() => setMobileSidebarOpen(false)}
            slotProps={{
              paper: { sx: { width: { xs: '88vw', sm: 340 }, maxWidth: 360, bgcolor: 'background.default' } }
            }}
          >
            <Stack
              direction="row"
              sx={{
                alignItems: 'center',
                justifyContent: 'space-between',
                px: 2,
                py: 1.5,
                bgcolor: 'background.paper',
                borderBottom: '1px solid',
                borderColor: 'divider',
                position: 'sticky',
                top: 0,
                zIndex: 2
              }}
            >
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                Filtrlar va Job Boshqaruvi
              </Typography>
              <IconButton size="small" onClick={() => setMobileSidebarOpen(false)}>
                <CloseOutlined fontSize="small" />
              </IconButton>
            </Stack>
            {sidebarElement}
          </Drawer>
        )}

        <Box
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            minWidth: 0,
            p: { xs: 1.25, sm: 1.5, md: 2 },
            gap: { xs: 1.25, md: 1.5 }
          }}
        >
          <SmsBanner bal={smsbal} loading={smsLoad} onRefresh={fetchSmsBalance} />

          {stats ? (
            <Stack
              direction="row"
              spacing={1.5}
              sx={{
                alignItems: 'stretch',
                overflowX: { xs: 'auto', md: 'visible' },
                pb: { xs: 0.5, md: 0 },
                mx: { xs: -1.25, sm: -1.5, md: 0 },
                px: { xs: 1.25, sm: 1.5, md: 0 },
                '&::-webkit-scrollbar': { height: 4 },
                '&::-webkit-scrollbar-thumb': { bgcolor: 'divider', borderRadius: 2 }
              }}
            >
              <StatCard
                label="Jami debitorlar"
                value={{ count: stats.totalDebtors.count, summ: stats.totalDebtors.summ }}
                onClick={() => handleQuickFilter({})}
              />
              <PhoneStatCard
                notFound={stats.phoneStatus.not_found || stats.no_phone}
                checking={stats.phoneStatus.checking || stats.sms_sent}
                newPhones={stats.phoneStatus.new}
                onFilter={(phoneStatusList) => handleQuickFilter({ phoneStatus: phoneStatusList })}
              />
              <StatCard
                label="⚡ Elektr kodi yo'q"
                value={stats.no_het_account}
                valueColor="error.main"
                onClick={() => handleQuickFilter({ hetAccountStatus: ['not_found'] })}
              />
              <HetSyncStatCard
                total={stats.phoneStatus.needs_het_sync || stats.awaiting_het_sync}
                confirmed={stats.needsHetSyncBreakdown.confirmed}
                unconfirmed={stats.needsHetSyncBreakdown.unconfirmed}
                onFilter={(hetStatusList) => handleQuickFilter({ phoneStatus: ['needs_het_sync'], hetAccountStatus: hetStatusList })}
              />
              <ReadyToBlockStatCard
                total={stats.ready_to_block}
                fullyConfirmed={stats.readyToBlockBreakdown.confirmed}
                needsHetSync={stats.readyToBlockBreakdown.needs_het_sync}
                onFilter={(filterParams) => handleQuickFilter(filterParams || { status: ['ready_to_block'] })}
              />
              <StatCard
                label="✔️ Bloklangan"
                value={stats.blocked}
                valueColor="secondary.main"
                onClick={() => handleQuickFilter({ status: ['blocked'] })}
              />
            </Stack>
          ) : (
            <Stack direction="row" spacing={1.5} sx={{ overflowX: { xs: 'auto', md: 'visible' } }}>
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} variant="rounded" height={64} sx={{ flex: 1, minWidth: { xs: 140, md: 'auto' } }} />
              ))}
            </Stack>
          )}

          {!isMobile ? (
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <TextField
                size="small"
                placeholder="F.I.O yoki hisob raqami..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && applySearch()}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchOutlined fontSize="small" />
                      </InputAdornment>
                    )
                  }
                }}
                sx={{ width: 320 }}
              />
              <Button size="small" variant="contained" onClick={applySearch}>
                Qidirish
              </Button>
              <Box sx={{ flex: 1 }} />
              <Tooltip title="Yangilash">
                <IconButton size="small" onClick={refresh}>
                  <RefreshOutlined fontSize="small" />
                </IconButton>
              </Tooltip>
              {isPremiumCompany && (
                <Button
                  variant="contained"
                  color="primary"
                  size="small"
                  onClick={() => setOpenSyncDialog(true)}
                  startIcon={<BoltOutlined fontSize="small" />}
                >
                  Maxsus HET script
                </Button>
              )}
              <Tooltip title="Qo'llanma va Shartlar">
                <IconButton
                  size="small"
                  color="primary"
                  onClick={() => setHelpOpen(true)}
                  sx={{ border: '1px solid', borderColor: 'primary.main' }}
                >
                  <HelpOutlineOutlined fontSize="small" />
                </IconButton>
              </Tooltip>
              <Button
                variant="contained"
                color="success"
                size="small"
                onClick={() => downloadExcel()}
                startIcon={<DownloadOutlined fontSize="small" />}
                loading={isExcelPending}
                loadingPosition="start"
              >
                Excelga yuklash
              </Button>
            </Stack>
          ) : (
            <Stack spacing={1}>
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                <TextField
                  size="small"
                  fullWidth
                  placeholder="F.I.O yoki hisob raqami..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && applySearch()}
                  slotProps={{
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <SearchOutlined fontSize="small" />
                        </InputAdornment>
                      ),
                      endAdornment: search ? (
                        <InputAdornment position="end">
                          <IconButton size="small" onClick={clearSearch}>
                            <CloseOutlined sx={{ fontSize: 16 }} />
                          </IconButton>
                        </InputAdornment>
                      ) : undefined
                    }
                  }}
                />
                <Button size="small" variant="contained" onClick={applySearch} sx={{ minWidth: 76, py: 0.85, flexShrink: 0 }}>
                  Qidirish
                </Button>
                <Badge badgeContent={activeFilterCount} color="error">
                  <Button
                    size="small"
                    variant={activeFilterCount > 0 ? 'contained' : 'outlined'}
                    color={activeFilterCount > 0 ? 'primary' : 'inherit'}
                    onClick={() => setMobileSidebarOpen(true)}
                    startIcon={<TuneOutlined fontSize="small" />}
                    sx={{ py: 0.85, px: 1.2, flexShrink: 0, whiteSpace: 'nowrap', borderColor: 'divider' }}
                  >
                    Filtr
                  </Button>
                </Badge>
              </Stack>

              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                  <Chip size="small" label={`Jami: ${fmt(dataGridProps.rowCount || 0)} ta`} variant="outlined" sx={{ fontWeight: 600, fontSize: 11 }} />
                  {activeFilterCount > 0 && (
                    <Chip
                      size="small"
                      label={`Filtr (${activeFilterCount}) ✕`}
                      color="primary"
                      onClick={resetFilters}
                      sx={{ fontWeight: 600, fontSize: 11 }}
                    />
                  )}
                </Stack>

                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                  <IconButton size="small" onClick={refresh} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1.5 }}>
                    <RefreshOutlined fontSize="small" />
                  </IconButton>
                  <IconButton
                    size="small"
                    color="primary"
                    onClick={() => setHelpOpen(true)}
                    sx={{ border: '1px solid', borderColor: 'primary.main', borderRadius: 1.5 }}
                  >
                    <HelpOutlineOutlined fontSize="small" />
                  </IconButton>
                  {isPremiumCompany && (
                    <Button
                      variant="contained"
                      color="primary"
                      size="small"
                      onClick={() => setOpenSyncDialog(true)}
                      startIcon={<BoltOutlined fontSize="small" />}
                      sx={{ fontSize: 11, px: 1, py: 0.5, textTransform: 'none' }}
                    >
                      Maxsus HET script
                    </Button>
                  )}
                  <Button
                    variant="contained"
                    color="success"
                    size="small"
                    onClick={() => downloadExcel()}
                    startIcon={<DownloadOutlined fontSize="small" />}
                    loading={isExcelPending}
                    loadingPosition="start"
                    sx={{ fontSize: 11, px: 1.2, py: 0.5, textTransform: 'none' }}
                  >
                    Excel
                  </Button>
                </Stack>
              </Stack>
            </Stack>
          )}

          {!isMobile ? (
            <DataGrid
              {...dataGridProps}
              columns={columns}
              getRowId={(row) => row._id}
              rowHeight={52}
              sx={{ flex: 1, minHeight: 400, border: 'none', maxHeight: '60vh' }}
            />
          ) : (
            <DebitorMobileList
              loading={Boolean(dataGridProps.loading)}
              rows={(dataGridProps.rows as any[]) || []}
              rowCount={dataGridProps.rowCount || 0}
              currentPage={currentPage}
              currentPageSize={currentPageSize}
              onShow={handleClickShow}
              onPaginationModelChange={dataGridProps.onPaginationModelChange}
            />
          )}
        </Box>
      </Box>

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />

      {selectedDebitor && (
        <DebitorDetailDialog
          open={selectedDebitor !== null}
          onClose={() => setSelectedDebitor(null)}
          debitor={selectedDebitor}
          onEdit={() => 'todo'}
        />
      )}
      {isPremiumCompany && openSyncDialog && (
        <HetSyncScriptDialog open={openSyncDialog} onClose={() => setOpenSyncDialog(false)} />
      )}
    </MainCard>
  );
}

export default Debitors;
