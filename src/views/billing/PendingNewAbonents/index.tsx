import React from 'react';
import {
  Box,
  Button,
  Chip,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  Tab,
  TablePagination,
  Tabs,
  TextField,
  Typography,
  useTheme
} from '@mui/material';
import { IconBolt as IconFast, IconFileSpreadsheet, IconPlus, IconRefresh, IconSearch, IconUpload, IconX } from '@tabler/icons-react';

import { NewAbonentModal } from './NewAbonentModal';
import { RejectReasonDialog } from './RejectReasonDialog';
import { RokirovkaModal } from './RokirovkaModal';
import { CreateManualAbonentModal } from './CreateManualAbonentModal';
import { ImportAbonentsExcelModal } from './ImportAbonentsExcelModal';
import { PrintNewAbonentDialog } from './PrintNewAbonentDialog';
import { ImportScannedAbonentModal } from './ImportScannedAbonentModal';
import { CadastrConflictModal } from './CadastrConflictModal';
import { TodayCreatedAbonents } from './TodayCreatedAbonents';

import { usePendingNewAbonents } from './hooks/usePendingNewAbonents';
import PendingAbonentStats from './components/PendingAbonentStats';
import PendingAbonentMobileList from './components/PendingAbonentMobileList';
import PendingAbonentTable from './components/PendingAbonentTable';

export const PendingNewAbonents: React.FC = () => {
  const theme = useTheme();
  const state = usePendingNewAbonents();

  return (
    <Box sx={{ width: '100%', pb: 4 }}>
      {/* 1. Header & Title */}
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h2" sx={{ fontWeight: 900, color: 'text.primary', fontSize: { xs: '1.25rem', sm: '1.65rem' } }}>
            Yangi abonent ochish so&apos;rovlari
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary', display: { xs: 'none', sm: 'block' }, mt: 0.2 }}>
            Nazoratchilar bot orqali kiritgan yangi abonent ochish arizalarini ko&apos;rib chiqish va TozaMakon billingiga kiritish
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
          <Button
            variant="outlined"
            color="inherit"
            size="small"
            startIcon={<IconRefresh size={16} />}
            onClick={() => state.fetchData()}
            disabled={state.loading}
            sx={{
              fontWeight: 700,
              borderRadius: '10px',
              textTransform: 'none',
              bgcolor: 'background.paper',
              borderColor: theme.palette.divider,
              color: 'text.primary',
              py: 0.6,
              '&:hover': { bgcolor: 'action.hover', borderColor: theme.palette.divider }
            }}
          >
            Yangilash
          </Button>

          <Button
            variant="contained"
            color="info"
            size="small"
            startIcon={<IconUpload size={16} />}
            onClick={() => state.setImportScannedModalOpen(true)}
            sx={{ fontWeight: 700, borderRadius: '10px', textTransform: 'none', py: 0.6, px: { xs: 1.2, sm: 2 }, fontSize: { xs: '0.8rem', sm: '0.875rem' } }}
          >
            Skaner
          </Button>

          <Button
            variant="contained"
            color="success"
            size="small"
            startIcon={<IconPlus size={16} />}
            onClick={() => state.setCreateManualOpen(true)}
            sx={{ fontWeight: 700, borderRadius: '10px', textTransform: 'none', py: 0.6, px: { xs: 1.2, sm: 2 }, fontSize: { xs: '0.8rem', sm: '0.875rem' } }}
          >
            Qo&apos;lda ochish
          </Button>

          <Button
            variant="outlined"
            color="success"
            size="small"
            startIcon={<IconFileSpreadsheet size={16} />}
            onClick={() => state.setExcelImportOpen(true)}
            sx={{ fontWeight: 700, borderRadius: '10px', textTransform: 'none', py: 0.6, px: { xs: 1.2, sm: 2 }, fontSize: { xs: '0.8rem', sm: '0.875rem' } }}
          >
            Excel orqali ochish
          </Button>

          {state.stats.pending > 0 && (
            <Button
              variant="contained"
              color="primary"
              size="small"
              startIcon={<IconFast size={16} />}
              onClick={state.handleStartFastQueue}
              disabled={state.loading || state.pendingQueue.length === 0}
              sx={{
                fontWeight: 800,
                borderRadius: '10px',
                textTransform: 'none',
                py: 0.6,
                px: { xs: 1.2, sm: 2 },
                fontSize: { xs: '0.8rem', sm: '0.875rem' },
                bgcolor: 'primary.main',
                whiteSpace: 'nowrap'
              }}
            >
              Tezkor ko&apos;rib chiqish ({state.stats.pending})
            </Button>
          )}
        </Stack>
      </Stack>

      <TodayCreatedAbonents
        refreshTrigger={state.todayRefreshTrigger}
        highlightId={state.newlyCreatedId}
        onOpenManualCreate={() => state.setCreateManualOpen(true)}
      />

      <PendingAbonentStats
        stats={state.stats}
        loading={state.loading}
        statusTab={state.statusTab}
        onSelectTab={(tab) => {
          state.setStatusTab(tab);
          state.setPage(0);
        }}
      />

      <Paper
        elevation={0}
        sx={{
          borderRadius: '16px',
          border: '1px solid',
          borderColor: theme.palette.divider,
          bgcolor: 'background.paper',
          overflow: 'hidden',
          mb: 3
        }}
      >
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          sx={{
            justifyContent: 'space-between',
            alignItems: { xs: 'stretch', md: 'center' },
            p: 2,
            gap: 2,
            borderBottom: '1px solid',
            borderBottomColor: theme.palette.divider
          }}
        >
          <Tabs
            value={state.statusTab}
            onChange={(_, val) => {
              state.setStatusTab(val);
              state.setPage(0);
            }}
            variant="scrollable"
            scrollButtons="auto"
            sx={{
              minHeight: 40,
              '& .MuiTab-root': { minHeight: 40, textTransform: 'none', fontWeight: 700, fontSize: '0.875rem' }
            }}
          >
            <Tab
              value="pending"
              label={
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <span>Kutilayotgan</span>
                  <Chip label={state.stats.pending} size="small" color="warning" variant="filled" sx={{ height: 20, fontSize: '0.75rem', fontWeight: 800 }} />
                </Stack>
              }
            />
            <Tab
              value="document_created"
              label={
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <span>Hujjat chiqarilgan</span>
                  <Chip
                    label={state.stats.document_created || 0}
                    size="small"
                    color="info"
                    variant={state.statusTab === 'document_created' ? 'filled' : 'outlined'}
                    sx={{ height: 20, fontSize: '0.75rem', fontWeight: 800 }}
                  />
                </Stack>
              }
            />
            <Tab
              value="all"
              label={
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <span>Hammasi</span>
                  <Chip label={state.stats.total} size="small" color="default" variant="outlined" sx={{ height: 20, fontSize: '0.75rem', fontWeight: 700 }} />
                </Stack>
              }
            />
            <Tab
              value="approved"
              label={
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <span>Tasdiqlangan</span>
                  <Chip label={state.stats.approved} size="small" color="success" variant="outlined" sx={{ height: 20, fontSize: '0.75rem', fontWeight: 700 }} />
                </Stack>
              }
            />
            <Tab
              value="rejected"
              label={
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <span>Bekor qilingan</span>
                  <Chip label={state.stats.rejected} size="small" color="error" variant="outlined" sx={{ height: 20, fontSize: '0.75rem', fontWeight: 700 }} />
                </Stack>
              }
            />
          </Tabs>

          <Box component="form" onSubmit={state.handleSearchSubmit} sx={{ width: { xs: '100%', md: 360 } }}>
            <TextField
              size="small"
              fullWidth
              placeholder="F.I.O, PINFL, kadastr, ko'cha..."
              value={state.searchInput}
              onChange={(e) => state.setSearchInput(e.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <IconSearch size={18} color="#94a3b8" />
                    </InputAdornment>
                  ),
                  endAdornment: state.searchInput ? (
                    <InputAdornment position="end">
                      <IconButton size="small" onClick={state.handleClearSearch}>
                        <IconX size={14} />
                      </IconButton>
                    </InputAdornment>
                  ) : null
                }
              }}
            />
          </Box>
        </Stack>

        <PendingAbonentMobileList
          loading={state.loading}
          items={state.items}
          rowActionLoading={state.rowActionLoading}
          getFullName={state.getFullName}
          onCopy={state.copyToClipboard}
          onOpenReview={state.handleOpenReview}
          onOpenPrint={state.handleOpenPrint}
          onApprove={state.handleApprove}
          onReject={state.handleOpenRowReject}
        />

        <PendingAbonentTable
          loading={state.loading}
          items={state.items}
          page={state.page}
          rowsPerPage={state.rowsPerPage}
          rowActionLoading={state.rowActionLoading}
          getFullName={state.getFullName}
          onCopy={state.copyToClipboard}
          onOpenReview={state.handleOpenReview}
          onOpenPrint={state.handleOpenPrint}
          onApprove={state.handleApprove}
          onReject={state.handleOpenRowReject}
        />

        <TablePagination
          rowsPerPageOptions={[10, 20, 50, 100]}
          component="div"
          count={state.totalCount}
          rowsPerPage={state.rowsPerPage}
          page={state.page}
          onPageChange={(_, newPage) => state.setPage(newPage)}
          onRowsPerPageChange={(e) => {
            state.setRowsPerPage(parseInt(e.target.value, 10));
            state.setPage(0);
          }}
          labelRowsPerPage="Sahifada qatorlar:"
          labelDisplayedRows={({ from, to, count }) => `${from}-${to} / ${count !== -1 ? count : `ko'proq`}`}
        />
      </Paper>

      <NewAbonentModal
        open={state.modalOpen}
        onClose={() => state.setModalOpen(false)}
        item={state.selectedItem}
        onApprove={state.handleApprove}
        onRejectClick={state.handleOpenRowReject}
        onRokirovkaClick={state.handleOpenRokirovka}
        onPrintClick={state.handleOpenPrint}
        loading={state.actionLoading}
        queueIndex={state.queueIndex}
        queueLength={state.pendingQueue.length}
        onNext={state.handleNextInQueue}
        onPrev={state.handlePrevInQueue}
        autoAdvance={state.autoAdvance}
        onToggleAutoAdvance={state.setAutoAdvance}
      />

      <RejectReasonDialog
        open={state.rowRejectDialogOpen}
        onClose={() => {
          state.setRowRejectDialogOpen(false);
          state.setRowRejectItem(null);
        }}
        onConfirm={state.handleConfirmReject}
        loading={state.actionLoading}
      />

      <CadastrConflictModal
        requestId={state.conflictRequestId}
        onClose={() => state.setConflictRequestId(null)}
        onConverted={() => {
          state.setConflictRequestId(null);
          state.advanceOrCloseModal();
          state.fetchData();
        }}
      />

      {state.rokirovkaModalOpen && state.rokirovkaItem && (
        <RokirovkaModal
          abonent={state.rokirovkaItem}
          handleClose={() => {
            state.setRokirovkaModalOpen(false);
            state.setRokirovkaItem(null);
          }}
          refresh={state.fetchData}
        />
      )}

      <CreateManualAbonentModal
        open={state.createManualOpen}
        onClose={() => state.setCreateManualOpen(false)}
        onSuccess={(created) => {
          state.setCreateManualOpen(false);
          state.setTodayRefreshTrigger((prev) => prev + 1);
          if (created?.residentId) state.setNewlyCreatedId(String(created.residentId));
          state.fetchData();
        }}
      />

      <ImportAbonentsExcelModal
        open={state.excelImportOpen}
        onClose={() => state.setExcelImportOpen(false)}
        onSuccess={() => {
          state.setExcelImportOpen(false);
          state.setTodayRefreshTrigger((prev) => prev + 1);
          state.fetchData();
        }}
      />

      <PrintNewAbonentDialog
        open={state.printDialogOpen}
        onClose={() => {
          state.setPrintDialogOpen(false);
          state.setPrintItem(null);
        }}
        item={state.printItem}
        onDocumentCreated={() => state.fetchData()}
      />

      <ImportScannedAbonentModal
        open={state.importScannedModalOpen}
        onClose={() => state.setImportScannedModalOpen(false)}
        onSuccess={() => {
          state.setImportScannedModalOpen(false);
          state.setTodayRefreshTrigger((prev) => prev + 1);
          state.fetchData();
        }}
      />
    </Box>
  );
};

export default PendingNewAbonents;
