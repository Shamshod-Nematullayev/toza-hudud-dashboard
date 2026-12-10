import { Box } from '@mui/material';
import { ReactNode, useEffect, useState } from 'react';
import useStore from './hooks/useStore';
import { documentTypes } from 'store/constant';
import { useStore as useRecalculatorStore } from '../CreateAbonentPetition.jsx/useStore';
import { getArizaNextInhabitant, useFindedTableLogic } from './hooks/useFindedTableLogic';
import { AnimatePresence } from 'framer-motion';
import useLoaderStore from 'store/loaderStore';
import { useUiStore } from './hooks/useUiStore';
import { t } from 'i18next';
import api from 'utils/api';
import PasteImageDialog from 'ui-component/PasteImageDialog';

import { NoFileSelectedState } from './components/states/NoFileSelectedState';
import { DocumentNotFoundState } from './components/states/DocumentNotFoundState';
import { ManualEntryMode } from './components/manual/ManualEntryMode';
import { ArizaMode } from './components/ariza/ArizaMode';
import { useAdjustmentCalculation } from './hooks/useAdjustmentCalculation';
import { GridColDef } from '@mui/x-data-grid';
import { MoneyTransferConfirmDialog } from './MoneyTransferConfirmDialog';
import { PendingActPermissionDialog } from './PendingActPermissionDialog';
import { useMacroImport } from './hooks/useMacroImport';

function FindedDataTable() {
  const { ariza, setAriza, ui, pdfFiles, currentFile, enteringMode, setEnteringMode } = useStore();
  const { yashovchiSoniInput, setYashovchiSoniInput, aktType, setAktType, abonentData, recalculationPeriods } = useRecalculatorStore();

  const manualActDocumentTypes = documentTypes.filter((dt) => dt !== 'pul_kuchirish' && dt !== 'dvaynik' && dt !== 'yashovchi_kuchirish');

  const {
    handleClickRefreshButton,
    handleDeleteButtonClick,
    handleCancelArizaClick,
    handlePrimaryButtonClick,
    executeSubmit,
    handleTabChange,
    tabIndex,
    arizaNumberInput,
    setArizaNumberInput,
    setShowSpoiler,
    showSpoiler,
    rowAfterAkt,
    aktSumm,
    setAktSumm,
    setManualEditing,
    rows,
    rowsDublicate,
    manualAccountNumber,
    setManualAccountNumber,
    loadAbonentByAccountForManual,
    manualAbonentLoading,
    manualAbonentError,
    photos,
    setPhotos,
    allPaymentsSumOnDublicate,
    moneyTransferDialogOpen,
    setMoneyTransferDialogOpen,
    handleMoneyTransferConfirm,
    autoAdjustEnabled,
    setAutoAdjustEnabled,
    pendingActModalInfo,
    setPendingActModalInfo,
    isDhjReady,
    loadedResidentId,
    arizaLoading,
    tariffsLoading
  } = useFindedTableLogic();
  const { isLoading } = useLoaderStore();
  const { pdfFileLoading } = useUiStore();

  // Adjustment calculation via custom hook
  const residentId = ariza?.abonentId || abonentData?.id;
  const currentDocType = enteringMode === 'manual' ? aktType : ariza?.document_type;
  const isViza = currentDocType === 'viza';
  const nextInhabitantCount = isViza
    ? undefined
    : enteringMode === 'manual'
      ? (yashovchiSoniInput !== '' && yashovchiSoniInput !== null && yashovchiSoniInput !== undefined ? Number(yashovchiSoniInput) : undefined)
      : (getArizaNextInhabitant(ariza, rows[0]?.yashovchilar_soni) ??
          (rows[0]?.yashovchilar_soni !== undefined ? Number(rows[0].yashovchilar_soni) : undefined));
  const baseActAmount =
    enteringMode === 'manual'
      ? recalculationPeriods.reduce((a, b) => a + b.total, 0)
      : Number(ariza?.aktSummCounts?.total ?? (ariza as any)?.aktSummasi ?? 0);

  const adjustmentData = useAdjustmentCalculation({
    arizaId: ariza?._id,
    residentId,
    nextInhabitantCount,
    actAmount: baseActAmount,
    documentType: currentDocType
  });

  useMacroImport({
    ariza,
    isDhjReady,
    loadedResidentId,
    arizaLoading,
    tariffsLoading,
    adjustmentData,
    executeSubmit,
    setAutoAdjustEnabled
  });

  useEffect(() => {
    if (enteringMode === 'manual') {
      setAktSumm(recalculationPeriods.reduce((a, b) => a + b.total, 0).toString());
    }
  }, [recalculationPeriods, enteringMode, setAktSumm]);

  const [aktSumEditing, setAktSumEditing] = useState(false);
  const [inhabitantCountEditing, setInhabitantCountEditing] = useState(false);
  const [openPasteImageDialog, setOpenPasteImageDialog] = useState(false);

  const handleAddPhoto = async (photo: File) => {
    const formData = new FormData();
    formData.append('file', photo);
    const document_id = (
      await api.post('/fetchTelegram/create-document', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
    ).data.document_id;
    setPhotos([...photos, document_id]);
  };

  // Panel tor: saldo boshi olib tashlandi, saldo oxiri kengroq va ajralib turadi, akt ustuni ixcham
  const columns: GridColDef[] = [
    { field: 'id', headerName: '№', width: 34, sortable: false },
    { field: 'davr', headerName: t('tableHeaders.period'), width: 72, sortable: false },
    { field: 'nachis', headerName: t('tableHeaders.nachis'), type: 'number', flex: 1, minWidth: 80, sortable: false },
    { field: 'allPaymentsSum', headerName: t('tableHeaders.allPaymentsSum'), type: 'number', flex: 1, minWidth: 80, sortable: false },
    {
      field: 'saldo_k',
      headerName: t('tableHeaders.kSaldo'),
      type: 'number',
      flex: 1.3,
      minWidth: 100,
      sortable: false,
      cellClassName: 'saldo-k-cell',
      headerClassName: 'saldo-k-cell'
    },
    { field: 'akt', headerName: t('tableHeaders.act'), type: 'number', width: 76, sortable: false },
    { field: 'yashovchilar_soni', headerName: '👥', description: t('tableHeaders.inhabitantCount'), type: 'number', width: 40, sortable: false }
  ];

  if (pdfFiles.length === 0) {
    return null;
  }

  let page: ReactNode = null;

  if (!currentFile?.blob) {
    page = <NoFileSelectedState />;
  } else if (enteringMode === 'manual') {
    page = (
      <ManualEntryMode
        ariza={ariza}
        setAriza={setAriza}
        abonentData={abonentData}
        yashovchiSoniInput={yashovchiSoniInput}
        setYashovchiSoniInput={setYashovchiSoniInput}
        aktSumm={aktSumm}
        setAktSumm={setAktSumm}
        rows={rows}
        manualAccountNumber={manualAccountNumber}
        setManualAccountNumber={setManualAccountNumber}
        loadAbonentByAccountForManual={loadAbonentByAccountForManual}
        manualAbonentLoading={manualAbonentLoading}
        manualAbonentError={manualAbonentError}
        aktType={aktType}
        setAktType={setAktType}
        photos={photos}
        handlePrimaryButtonClick={handlePrimaryButtonClick}
        handleDeleteButtonClick={handleDeleteButtonClick}
        setOpenPasteImageDialog={setOpenPasteImageDialog}
        adjustmentData={adjustmentData}
        isLoading={isLoading}
        manualActDocumentTypes={manualActDocumentTypes}
        enteringMode={enteringMode}
        onToggleAdjustmentApplied={setAutoAdjustEnabled}
        isDhjReady={isDhjReady}
        arizaLoading={arizaLoading}
        tariffsLoading={tariffsLoading}
      />
    );
  } else if (!ariza && !pdfFileLoading) {
    page = (
      <DocumentNotFoundState
        arizaNumberInput={arizaNumberInput}
        setArizaNumberInput={setArizaNumberInput}
        handleClickRefreshButton={handleClickRefreshButton}
        isLoading={isLoading}
        ui={ui}
        setManualEditing={setManualEditing}
        setEnteringMode={setEnteringMode}
      />
    );
  } else if (enteringMode === 'ariza' && ariza) {
    page = (
      <ArizaMode
        ariza={ariza}
        setAriza={setAriza}
        rows={rows}
        aktSumm={aktSumm}
        setAktSumm={setAktSumm}
        aktSumEditing={aktSumEditing}
        setAktSumEditing={setAktSumEditing}
        inhabitantCountEditing={inhabitantCountEditing}
        setInhabitantCountEditing={setInhabitantCountEditing}
        adjustmentData={adjustmentData}
        tabIndex={tabIndex}
        handleTabChange={handleTabChange}
        showSpoiler={showSpoiler}
        setShowSpoiler={setShowSpoiler}
        rowAfterAkt={rowAfterAkt}
        columns={columns}
        isLoading={isLoading}
        handlePrimaryButtonClick={handlePrimaryButtonClick}
        handleDeleteButtonClick={handleDeleteButtonClick}
        onCancelAriza={handleCancelArizaClick}
        rowsDublicate={rowsDublicate}
        allPaymentsSumOnDublicate={allPaymentsSumOnDublicate}
        onToggleAdjustmentApplied={setAutoAdjustEnabled}
        isDhjReady={isDhjReady}
        arizaLoading={arizaLoading}
        tariffsLoading={tariffsLoading}
      />
    );
  }

  return (
    <>
      <MoneyTransferConfirmDialog
        open={moneyTransferDialogOpen}
        onClose={() => setMoneyTransferDialogOpen(false)}
        onConfirm={handleMoneyTransferConfirm}
        totalAmount={allPaymentsSumOnDublicate}
        arizaChoice={ariza?.shouldBeMoneyTransfer}
      />
      <PendingActPermissionDialog
        open={Boolean(pendingActModalInfo)}
        actInfo={pendingActModalInfo}
        onClose={() => {
          setPendingActModalInfo(null);
          handleDeleteButtonClick();
        }}
        onDone={() => {
          setPendingActModalInfo(null);
          handleDeleteButtonClick();
        }}
      />
      <PasteImageDialog
        key="paste-image-dialog"
        open={openPasteImageDialog}
        onClose={() => setOpenPasteImageDialog(false)}
        onAddButtonClick={handleAddPhoto}
      />
      <AnimatePresence>
        {page && (
          <Box id="tour-import-analysis-table" key="content-box" sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
            {page}
          </Box>
        )}
      </AnimatePresence>
    </>
  );
}

export default FindedDataTable;
