import React, { createContext, useState } from 'react';
import MainCard from 'ui-component/cards/MainCard';
import SearchAbonentForm from './SearchAbonentForm';
import DisplayAbonentDetails from './DisplayAbonentDetails';
import FileInputDrop from './InputFileDrop';
import { DataGrid, GridColDef } from '@mui/x-data-grid';
import { Grid, IconButton } from '@mui/material';
import { Delete } from '@mui/icons-material';
import PdfViewer from '../AbonentPetition/PDFViewer';
import { AbonentDetails } from 'types/billing';

export interface DeleteDuplicateAbonent extends Partial<AbonentDetails> {
  allPaymentAmount?: number;
}

export interface DeleteDuplicateRow {
  id: number;
  realAccountNumber: string;
  fakeAccountNumber: string;
  realFullName?: string;
  fakeFullName?: string;
  allPaymentAmount?: number;
}

export interface DeleteDuplicatePdfFile {
  file?: File;
  url?: string;
}

export interface DeleteDublicatContextValue {
  realAccountNumber: string;
  setRealAccountNumber: React.Dispatch<React.SetStateAction<string>>;
  fakeAccountNumber: string;
  setFakeAccountNumber: React.Dispatch<React.SetStateAction<string>>;
  realAbonent: DeleteDuplicateAbonent;
  setRealAbonent: React.Dispatch<React.SetStateAction<DeleteDuplicateAbonent>>;
  fakeAbonent: DeleteDuplicateAbonent;
  setFakeAbonent: React.Dispatch<React.SetStateAction<DeleteDuplicateAbonent>>;
  rows: DeleteDuplicateRow[];
  setRows: React.Dispatch<React.SetStateAction<DeleteDuplicateRow[]>>;
  pdfFile: DeleteDuplicatePdfFile;
  setPdfFile: React.Dispatch<React.SetStateAction<DeleteDuplicatePdfFile>>;
}

export const DeleteDublicatContext = createContext<DeleteDublicatContextValue>({} as DeleteDublicatContextValue);

function DeleteDublicate() {
  const [realAccountNumber, setRealAccountNumber] = useState<string>('');
  const [fakeAccountNumber, setFakeAccountNumber] = useState<string>('');
  const [realAbonent, setRealAbonent] = useState<DeleteDuplicateAbonent>({});
  const [fakeAbonent, setFakeAbonent] = useState<DeleteDuplicateAbonent>({});
  const [rows, setRows] = useState<DeleteDuplicateRow[]>([]);
  const [pdfFile, setPdfFile] = useState<DeleteDuplicatePdfFile>({});

  const columns: GridColDef<DeleteDuplicateRow>[] = [
    { field: 'id', headerName: '№', width: 50 },
    { field: 'realAccountNumber', headerName: 'Haqiqiy hisob raqami', width: 150 },
    { field: 'realFullName', headerName: 'F.I.O. (Haqiqiy)', width: 200 },
    { field: 'fakeAccountNumber', headerName: 'Ikkilamchi hisob raqami', width: 150 },
    { field: 'fakeFullName', headerName: 'F.I.O. (Ikkilamchi)', width: 200 },
    { field: 'allPaymentAmount', headerName: 'Ikkilamchiga tushgan pullar', width: 120 },
    {
      field: 'actions',
      headerName: 'Harakatlar',
      renderCell: (e) => {
        return (
          <IconButton
            onClick={() => {
              const newRows = [...rows];
              newRows.splice(e.row.id - 1, 1);
              setRows(newRows);
            }}
          >
            <Delete />
          </IconButton>
        );
      }
    }
  ];

  return (
    <DeleteDublicatContext.Provider
      value={{
        realAccountNumber,
        setRealAccountNumber,
        fakeAccountNumber,
        setFakeAccountNumber,
        realAbonent,
        setRealAbonent,
        fakeAbonent,
        setFakeAbonent,
        rows,
        setRows,
        pdfFile,
        setPdfFile
      }}
    >
      <MainCard contentSX={{ height: '75vh' }}>
        {!pdfFile.url ? (
          <FileInputDrop setFunc={setPdfFile} />
        ) : (
          <Grid container spacing={1} height={'100%'}>
            <Grid size={{ xs: 2 }} height={'100%'}>
              <SearchAbonentForm />
            </Grid>
            <Grid size={{ xs: 6 }} height={'100%'}>
              <DisplayAbonentDetails />
              <DataGrid columns={columns} rows={rows} />
            </Grid>
            <Grid size={{ xs: 4 }} height={'100%'}>
              <PdfViewer base64String={pdfFile.url ?? null} />
            </Grid>
          </Grid>
        )}
      </MainCard>
    </DeleteDublicatContext.Provider>
  );
}

export default DeleteDublicate;
