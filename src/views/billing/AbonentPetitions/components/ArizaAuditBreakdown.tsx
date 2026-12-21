import React from 'react';
import { Box, Grid, Stack } from '@mui/material';

import LocationPickerDialog from 'ui-component/map/LocationPickerDialog';
import AttachedImagesModal from '../../AbonentPetition/AttachedImagesModal';
import PasteImageDialog from '../../AbonentPetition/PasteImageDialog';
import AktChangerModal from '../../AbonentPetition/AktChangerModal';

import { useArizaAuditData } from './audit/useArizaAuditData';
import { ArizaAuditHeader } from './audit/ArizaAuditHeader';
import { ArizaRecalcCase } from './audit/ArizaRecalcCase';
import { ArizaDvaynikCase } from './audit/ArizaDvaynikCase';
import { ArizaOtherCases } from './audit/ArizaOtherCases';
import { ArizaPdfPanel } from './audit/ArizaPdfPanel';
import { ArizaCalculatorDialogs } from './audit/ArizaCalculatorDialogs';
import { ArizaActsModals } from './audit/ArizaActsModals';

interface ArizaAuditBreakdownProps {
  ariza: any;
  aktFileURL?: string | null;
  onOpenRejectDialog?: (row: any) => void;
  onMoveToInbox?: (id: string) => void;
  onPrint?: (id: string) => void;
  printingId?: string | null;
  onReloadList?: () => void;
  onOpenActChanger?: () => void;
  onOpenImageModal?: () => void;
  compact?: boolean;
}

export const ArizaAuditBreakdown: React.FC<ArizaAuditBreakdownProps> = ({
  ariza: arizaProp,
  aktFileURL: initialPdfUrl,
  onOpenRejectDialog,
  onMoveToInbox,
  onPrint,
  printingId,
  onReloadList,
  onOpenActChanger,
  onOpenImageModal
}) => {
  const data = useArizaAuditData({ arizaProp, initialPdfUrl, onReloadList });
  const { ariza } = data;
  const isPrintingThis = printingId === ariza?._id;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, width: '100%' }}>
      <ArizaAuditHeader
        ariza={ariza}
        docTypeTitle={data.docTypeTitle}
        isDvaynik={data.isDvaynik}
        isMoneyTransfer={data.isMoneyTransfer}
        isRecalcType={data.isRecalcType}
        isGps={data.isGps}
        isCancelled={data.isCancelled}
        isConfirmed={data.isConfirmed}
        canEditRecalculation={data.canEditRecalculation}
        currentLocation={data.currentLocation}
        isUpdatingFromBilling={data.isUpdatingFromBilling}
        isPrintingThis={isPrintingThis}
        warningMessageText={data.warningMessageText}
        warningDateText={data.warningDateText}
        cancellationText={data.cancellationText}
        cancellationDateText={data.cancellationDateText}
        cleanComment={data.cleanComment}
        onOpenAbonentActs={data.handleOpenAbonentActs}
        onCopyLicshet={data.handleCopyLicshet}
        onOpenCalc={() => data.setCalcOpen(true)}
        onOpenLocationPicker={() => data.setLocationPickerOpen(true)}
        onMoveToInbox={onMoveToInbox}
        onOpenActChanger={() => (onOpenActChanger ? onOpenActChanger() : data.setActChangerOpen(true))}
        onSyncBilling={() => data.handleSyncBilling(false)}
        onEditRecalculation={data.handleEditRecalculation}
        onPrint={onPrint}
        onOpenRejectDialog={onOpenRejectDialog}
      />

      <Grid container spacing={2} sx={{ alignItems: 'flex-start' }}>
        <Grid size={{ xs: 12, lg: 6.5 }}>
          <Stack spacing={2}>
            {data.isRecalcType && (
              <ArizaRecalcCase
                ariza={ariza}
                isGps={data.isGps}
                currentLocation={data.currentLocation}
                locationLoading={data.locationLoading}
                rawPeriods={data.rawPeriods}
                autoAdjustInfo={data.autoAdjustInfo}
                recalcTotalSum={data.recalcTotalSum}
                canEditRecalculation={data.canEditRecalculation}
                onOpenLocationPicker={() => data.setLocationPickerOpen(true)}
                onOpenImageModal={() => data.setImageModalOpen(true)}
                onOpenPasteImage={() => data.setPasteImageOpen(true)}
                onEditRecalculation={data.handleEditRecalculation}
              />
            )}

            {data.isDvaynik && (
              <ArizaDvaynikCase
                ariza={ariza}
                isActEntered={data.isActEntered}
                isConfirmed={data.isConfirmed}
                isCancelled={data.isCancelled}
                aktAmount={data.aktAmount}
                getActStatusLabel={data.getActStatusLabel}
                onOpenAbonentActs={data.handleOpenAbonentActs}
                onOpenActDetail={data.handleOpenActDetail}
              />
            )}

            <ArizaOtherCases
              ariza={ariza}
              isMoneyTransfer={data.isMoneyTransfer}
              isResidentTransfer={data.isResidentTransfer}
              isCancelContract={data.isCancelContract}
              isActEntered={data.isActEntered}
              isCancelled={data.isCancelled}
              aktAmount={data.aktAmount}
              cleanComment={data.cleanComment}
            />
          </Stack>
        </Grid>

        <Grid size={{ xs: 12, lg: 5.5 }}>
          <ArizaPdfPanel
            ariza={ariza}
            pdfFileUrl={data.pdfFileUrl}
            isLoadingPdf={data.isLoadingPdf}
            pdfContainerHeight={data.pdfContainerHeight}
            onFetchPdf={data.handleFetchPdf}
            onOpenImageModal={() => (onOpenImageModal ? onOpenImageModal() : data.setImageModalOpen(true))}
            onOpenPasteImage={() => data.setPasteImageOpen(true)}
            onResizeStart={data.handlePdfResizeStart}
          />
        </Grid>
      </Grid>

      <ArizaCalculatorDialogs
        calcOpen={data.calcOpen}
        onCloseCalc={() => data.setCalcOpen(false)}
        calcStartMonth={data.calcStartMonth}
        onChangeStartMonth={data.setCalcStartMonth}
        calcEndMonth={data.calcEndMonth}
        onChangeEndMonth={data.setCalcEndMonth}
        calcInhabitants={data.calcInhabitants}
        onChangeInhabitants={data.setCalcInhabitants}
        calcResult={data.calcResult}
        onRunCalculator={data.handleRunCalculator}
        showTariffGuide={data.showTariffGuide}
        onOpenTariffGuide={() => data.setShowTariffGuide(true)}
        onCloseTariffGuide={() => data.setShowTariffGuide(false)}
      />

      <AttachedImagesModal
        open={data.imageModalOpen}
        onClose={() => data.setImageModalOpen(false)}
        ariza={ariza}
        onPhotosUpdated={(updated) => {
          if (updated) data.setSyncedAriza(updated);
          onReloadList?.();
        }}
        onAddImage={() => data.setPasteImageOpen(true)}
      />

      <PasteImageDialog
        open={data.pasteImageOpen}
        setOpen={data.setPasteImageOpen}
        ariza={ariza}
        onUploaded={(updated) => {
          if (updated) data.setSyncedAriza(updated);
          onReloadList?.();
        }}
      />

      {data.actChangerOpen && (
        <AktChangerModal
          ariza={ariza}
          onClose={() => data.setActChangerOpen(false)}
          onOpenPasteImage={() => data.setPasteImageOpen(true)}
          onUpdated={(updated) => {
            if (updated) data.setSyncedAriza(updated);
            data.setActChangerOpen(false);
            onReloadList?.();
          }}
        />
      )}

      <ArizaActsModals
        actDetailOpen={data.actDetailOpen}
        onCloseActDetail={() => data.setActDetailOpen(false)}
        actDetailLoading={data.actDetailLoading}
        selectedActDetail={data.selectedActDetail}
        abonentActsOpen={data.abonentActsOpen}
        onCloseAbonentActs={() => data.setAbonentActsOpen(false)}
        abonentActsLoading={data.abonentActsLoading}
        abonentActsLicshet={data.abonentActsLicshet}
        abonentActsTitle={data.abonentActsTitle}
        abonentActsRows={data.abonentActsRows}
        getActStatusLabel={data.getActStatusLabel}
        onSelectPdfUrl={data.setPdfFileUrl}
      />

      <LocationPickerDialog
        open={data.locationPickerOpen}
        onClose={() => data.setLocationPickerOpen(false)}
        initial={data.currentLocation}
        subtitle={ariza ? `${ariza.licshet} · ${ariza.fullName || ariza.fio}` : ''}
        mahallaId={ariza?.mahallaId}
        residentId={ariza?.abonentId}
        onSave={data.handleSaveLocation}
      />
    </Box>
  );
};

export default ArizaAuditBreakdown;
