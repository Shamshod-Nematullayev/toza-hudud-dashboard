import { Button, Dialog, DialogActions } from '@mui/material';
import React, { useRef } from 'react';
import PrintSectionCourtNote from './PrintSectionCourtNote';
import { useReactToPrint } from 'react-to-print';
import { reactToPrintDefaultOptions } from 'store/constant';

interface DialogCourtNoteProps {
  closeFunction: () => void;
}

function DialogCourtNote({ closeFunction }: DialogCourtNoteProps) {
  const componentRef = useRef<HTMLDivElement>(null);
  const printFunction = useReactToPrint({
    ...reactToPrintDefaultOptions,
    documentTitle: 'bildirish xati',
    contentRef: componentRef
  });
  const handleClickPrintButton = () => {
    printFunction();
  };
  const handleClose = () => {
    closeFunction();
  };
  return (
    <Dialog
      open
      sx={{
        '& .MuiDialog-paper': {
          width: '80%',
          maxWidth: '800px',
          padding: '20px 55px'
        }
      }}
      onKeyDown={(e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'Enter') {
          handleClickPrintButton();
        } else if (e.key === 'Escape') {
          handleClose();
        }
      }}
    >
      <PrintSectionCourtNote ref={componentRef} />
      <DialogActions>
        <Button variant="outlined" color="secondary" onClick={handleClose}>
          Chiqish
        </Button>
        <Button variant="contained" onClick={handleClickPrintButton}>
          Chop etish
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default DialogCourtNote;
