import { Dialog, DialogContent, DialogTitle } from '@mui/material';
import React from 'react';
import FileInputDrop from 'ui-component/FileInputDrop';

interface ImportExcelDataProps {
  open: boolean;
  setFiles?: (files: FileList | null) => void;
}

function ImportExcelData({ open, setFiles = () => {} }: ImportExcelDataProps) {
  return (
    <Dialog open={open}>
      <DialogTitle>Import Excel</DialogTitle>
      <DialogContent>
        <FileInputDrop setFiles={setFiles} />
      </DialogContent>
    </Dialog>
  );
}

export default ImportExcelData;
