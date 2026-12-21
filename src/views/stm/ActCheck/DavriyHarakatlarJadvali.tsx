import { DataGrid, GridColDef } from '@mui/x-data-grid';
import React from 'react';
import Toolbar from './Toolbar';
import type { ActCheckData, DhjTableRow } from './index';

interface DavriyHarakatlarJadvaliProps {
  rows: DhjTableRow[];
  act: ActCheckData;
  setAct: React.Dispatch<React.SetStateAction<ActCheckData>>;
}

function DavriyHarakatlarJadvali({ rows, act, setAct }: DavriyHarakatlarJadvaliProps) {
  const columns: GridColDef<DhjTableRow>[] = [
    { field: 'id', headerName: 'ID', width: 50 },
    { field: 'davr', headerName: 'Davr', flex: 1 },
    { field: 'hisoblandi', headerName: 'Hisoblandi', flex: 1 },
    { field: 'tushum', headerName: 'Tushum', flex: 1 },
    { field: 'act', headerName: 'Akt', flex: 1 },
    { field: 'yashovchilar_soni', headerName: 'Yashovchilar soni', flex: 1 },
    { field: 'saldo_oxiri', headerName: 'Saldo oxiri', flex: 1 }
  ];
  return (
    <DataGrid
      hideFooter
      rows={rows}
      columns={columns}
      slots={{ toolbar: () => <Toolbar act={act} setAct={setAct} /> }}
      sx={{ height: '100%', maxHeight: 'calc(100vh - 100px)' }}
    />
  );
}

export default DavriyHarakatlarJadvali;
