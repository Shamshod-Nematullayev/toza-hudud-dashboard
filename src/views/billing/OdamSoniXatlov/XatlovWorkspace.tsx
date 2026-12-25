import React, { useEffect, useState } from 'react';
import { Paper, Tab, Tabs, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';

import MainCard from 'ui-component/cards/MainCard';
import api from 'utils/api';
import useCustomizationStore from 'store/customizationStore';
import { lotinga } from 'helpers/lotinKiril';
import useOdamSoniXatlovStore from './odamSoniXatlovStore';
import AddSingleXatlovModal from './modals/AddSingleXatlovModal';
import ImportXatlovExcelModal from './modals/ImportXatlovExcelModal';
import MahallaHisobotTab from './MahallaHisobotTab';
import ConfirmActionDialog, { ConfirmActionOptions } from './ConfirmActionDialog';
import PrintSection from './PrintSection';
import PreviewDialog from '../XatlovDalolatnomalar/PreviewDialog';

import { useBusyMap } from './hooks/useBusyMap';
import { useXatlovAbonents } from './hooks/useXatlovAbonents';
import { useXatlovDalolatnomalar } from './hooks/useXatlovDalolatnomalar';
import { useXatlovPdfConfirm } from './hooks/useXatlovPdfConfirm';
import XatlovStatsBar, { XatlovStats } from './components/XatlovStatsBar';
import XatlovAbonentsTab from './components/XatlovAbonentsTab';
import XatlovDalolatnomalarTab from './components/XatlovDalolatnomalarTab';
import XatlovPdfConfirmTab from './components/XatlovPdfConfirmTab';

interface XatlovWorkspaceProps {
  defaultTab?: number;
}

export default function XatlovWorkspace({ defaultTab = 0 }: XatlovWorkspaceProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [activeTab, setActiveTab] = useState<number>(defaultTab);

  const { user } = useCustomizationStore();
  const canManage = Boolean(user?.roles?.some((r) => ['admin', 'product_admin', 'billing'].includes(r)));

  const { pagination, ui, fetchRows, updatePagination } = useOdamSoniXatlovStore();

  const [openSingleModal, setOpenSingleModal] = useState(false);
  const [openExcelModal, setOpenExcelModal] = useState(false);
  const [confirmAction, setConfirmAction] = useState<ConfirmActionOptions | null>(null);
  const [mahallaOptions, setMahallaOptions] = useState<any[]>([]);
  const [mahallalarList, setMahallalarList] = useState<any[]>([]);
  const [allowDirectIncrease, setAllowDirectIncrease] = useState(false);

  const { isBusy, setKeyBusy, withBusy } = useBusyMap();

  const [stats, setStats] = useState<XatlovStats>({
    totalRequests: 0,
    newRequests: 0,
    totalDocuments: 0,
    activeDocuments: 0,
    completedDocuments: 0,
    pendingDocuments: 0,
    canceledDocuments: 0
  });

  useEffect(() => {
    fetchRows();
    api
      .get('/yashovchi-soni-xatlov/stats')
      .then(({ data }) => {
        if (data?.data) setStats(data.data);
      })
      .catch((err) => console.error(err));
  }, [pagination.page, pagination.limit, pagination.filter, ui.refreshToggle, fetchRows]);

  useEffect(() => {
    api.get('/yashovchi-soni-xatlov/mahallas').then(({ data }) => {
      const options = (data.data || []).map((mfy: any) => ({
        mahallaId: mfy.mahallaId,
        mahallaName: lotinga(mfy.mahallaName),
        count: mfy.count
      }));
      setMahallaOptions(options);
    });

    api.get('/billing/get-all-active-mfy').then(({ data }) => {
      setMahallalarList(data.data || []);
    });

    api
      .get('/auth/company')
      .then(({ data }) => {
        setAllowDirectIncrease(Boolean(data?.company?.allowDirectInhabitantIncrease));
      })
      .catch(() => setAllowDirectIncrease(false));
  }, [ui.refreshToggle]);

  const abonents = useXatlovAbonents({
    mahallaOptions,
    isBusy,
    withBusy,
    setKeyBusy,
    setConfirmAction
  });

  const dalolatnomalar = useXatlovDalolatnomalar({
    mahallalarList,
    refreshToggle: ui.refreshToggle,
    withBusy
  });

  const pdfConfirm = useXatlovPdfConfirm({
    withBusy,
    setConfirmAction
  });

  const handleConfirmDalolatnomaFromList = (doc: any) => {
    setActiveTab(2);
    pdfConfirm.setDalolatnomaNumber(doc.documentNumber?.toString() || '');
    pdfConfirm.getDalolatnomaData({ _id: doc._id });
  };

  return (
    <MainCard contentSX={{ position: 'relative', padding: 2 }}>
      <PrintSection />

      <XatlovStatsBar
        activeTab={activeTab}
        stats={stats}
        isMobile={isMobile}
        dalolatnomaStatusFilter={dalolatnomalar.dalolatnomaStatusFilter}
        onFilterStatus={(status) => {
          dalolatnomalar.setDalolatnomaStatusFilter(status);
          dalolatnomalar.setDalolatnomaPaging((p) => ({ ...p, page: 0 }));
        }}
      />

      <Paper variant="outlined" sx={{ borderRadius: 2, mb: 2, bgcolor: 'background.paper' }}>
        <Tabs
          value={activeTab}
          onChange={(_, val) => setActiveTab(val)}
          indicatorColor="primary"
          textColor="primary"
          variant="scrollable"
          scrollButtons="auto"
        >
          <Tab
            label="📋 Abonentlar Xatlovi (Yozuvlar)"
            iconPosition="start"
            icon={<GroupOutlinedIcon fontSize="small" />}
            sx={{ fontWeight: 600, py: 1.5 }}
          />
          <Tab
            label="📑 Dalolatnomalar Ro'yxati"
            iconPosition="start"
            icon={<AssignmentOutlinedIcon fontSize="small" />}
            sx={{ fontWeight: 600, py: 1.5 }}
          />
          <Tab
            label="📤 PDF Orqali Tasdiqlash"
            iconPosition="start"
            icon={<CheckCircleOutlinedIcon fontSize="small" />}
            sx={{ fontWeight: 600, py: 1.5 }}
          />
          <Tab
            label="📊 Mahalla Hisoboti"
            iconPosition="start"
            icon={<AssessmentOutlinedIcon fontSize="small" />}
            sx={{ fontWeight: 600, py: 1.5 }}
          />
        </Tabs>
      </Paper>

      {activeTab === 0 && (
        <XatlovAbonentsTab
          isMobile={isMobile}
          canManage={canManage}
          allowDirectIncrease={allowDirectIncrease}
          rows={abonents.rows}
          total={abonents.total}
          pagination={abonents.pagination}
          ui={abonents.ui}
          apiRef={abonents.apiRef}
          mahallaOptions={abonents.mahallaOptions}
          selectionModelTab0={abonents.selectionModelTab0}
          onSelectionModelChange={abonents.setSelectionModelTab0}
          selectedTab0RowIds={abonents.selectedTab0RowIds}
          refreshProgress={abonents.refreshProgress}
          isBusy={isBusy}
          updatePagination={abonents.updatePagination}
          onOpenSingleModal={() => setOpenSingleModal(true)}
          onOpenExcelModal={() => setOpenExcelModal(true)}
          onCreateDalolatnoma={abonents.handleCreateDalolatnoma}
          onDownloadExcel={abonents.handleDownloadExcel}
          onRefresh={abonents.handleClickRefresh}
          onConfirmDirectRow={abonents.handleConfirmDirectRow}
          onConfirmDirectSelected={abonents.handleConfirmDirectSelectedRows}
          onCancelRow={abonents.handleCancelTab0Row}
          onDeleteRow={abonents.handleDeleteTab0Row}
          onCancelSelected={abonents.handleCancelSelectedTab0Rows}
          onDeleteSelected={abonents.handleDeleteSelectedTab0Rows}
        />
      )}

      {activeTab === 1 && (
        <XatlovDalolatnomalarTab
          isMobile={isMobile}
          dalolatnomaRows={dalolatnomalar.dalolatnomaRows}
          dalolatnomaPaging={dalolatnomalar.dalolatnomaPaging}
          dalolatnomaMeta={dalolatnomalar.dalolatnomaMeta}
          mahallalarList={mahallalarList}
          dalolatnomaStatusFilter={dalolatnomalar.dalolatnomaStatusFilter}
          dalolatnomaMahallaFilter={dalolatnomalar.dalolatnomaMahallaFilter}
          dalolatnomaLoading={dalolatnomalar.dalolatnomaLoading}
          isBusy={isBusy}
          onStatusFilterChange={(status) => {
            dalolatnomalar.setDalolatnomaStatusFilter(status);
            dalolatnomalar.setDalolatnomaPaging((p) => ({ ...p, page: 0 }));
          }}
          onMahallaFilterChange={(mahallaId) => {
            dalolatnomalar.setDalolatnomaMahallaFilter(mahallaId);
            dalolatnomalar.setDalolatnomaPaging((p) => ({ ...p, page: 0 }));
          }}
          onPagingChange={dalolatnomalar.setDalolatnomaPaging}
          onRefresh={dalolatnomalar.fetchDalolatnomalar}
          onExportExcel={dalolatnomalar.handleExportDalolatnomalarExcel}
          onConfirm={handleConfirmDalolatnomaFromList}
          onCancel={dalolatnomalar.handleClickCancelDalolatnoma}
          onView={dalolatnomalar.handleClickViewDalolatnoma}
          onPrint={dalolatnomalar.handleClickPrintDalolatnoma}
        />
      )}

      {activeTab === 2 && (
        <XatlovPdfConfirmTab
          pdfFile={pdfConfirm.pdfFile}
          pdfUrl={pdfConfirm.pdfUrl}
          dalolatnoma={pdfConfirm.dalolatnoma}
          dalolatnomaNumber={pdfConfirm.dalolatnomaNumber}
          uploadingRows={pdfConfirm.uploadingRows}
          clearTrigger={pdfConfirm.clearTrigger}
          scanStatus={pdfConfirm.scanStatus}
          qrFailed={pdfConfirm.qrFailed}
          dalolatnomaInputRef={pdfConfirm.dalolatnomaInputRef}
          confirmRun={pdfConfirm.confirmRun}
          isConfirmingAll={pdfConfirm.isConfirmingAll}
          cancellableRows={pdfConfirm.cancellableRows}
          confirmableCount={pdfConfirm.confirmableCount}
          doneCount={pdfConfirm.doneCount}
          rejectedCount={pdfConfirm.rejectedCount}
          queuedCount={pdfConfirm.queuedCount}
          isBusy={isBusy}
          onSetPdfFile={pdfConfirm.setPdfFile}
          onSetDalolatnomaNumber={pdfConfirm.setDalolatnomaNumber}
          onLoadByNumber={(num) => pdfConfirm.getDalolatnomaData({ documentNumber: num })}
          onClearScan={pdfConfirm.handleClearScan}
          onConfirmAll={pdfConfirm.handleConfirmAll}
          onStopConfirmAll={pdfConfirm.handleStopConfirmAll}
          onCloseConfirmRun={() => pdfConfirm.setConfirmRun(null)}
          onCancelAll={pdfConfirm.handleCancelAll}
          onDeleteAll={pdfConfirm.handleDeleteAll}
          onExportExcel={pdfConfirm.handleExportScanningExcel}
          onConfirmRow={pdfConfirm.handleConfirmRow}
          onCancelRow={pdfConfirm.handleCancelRow}
          onDeleteRow={pdfConfirm.handleDeleteRow}
        />
      )}

      {activeTab === 3 && (
        <MahallaHisobotTab
          onSelectMahalla={(mahallaId) => {
            updatePagination({
              filter: { mahallaId },
              page: 1
            });
            setActiveTab(0);
          }}
        />
      )}

      <ConfirmActionDialog options={confirmAction} onClose={() => setConfirmAction(null)} />
      <AddSingleXatlovModal open={openSingleModal} onClose={() => setOpenSingleModal(false)} />
      <ImportXatlovExcelModal open={openExcelModal} onClose={() => setOpenExcelModal(false)} />
      {dalolatnomalar.openPreviewDialog && dalolatnomalar.currentDocument && (
        <PreviewDialog
          document={dalolatnomalar.currentDocument}
          requestDocuments={dalolatnomalar.requestDocuments}
          setOpen={dalolatnomalar.setOpenPreviewDialog}
          onRefresh={() => dalolatnomalar.fetchDalolatnomalar()}
        />
      )}
    </MainCard>
  );
}
