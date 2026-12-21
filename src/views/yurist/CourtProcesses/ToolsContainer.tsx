import { PrintOutlined as Print } from '@mui/icons-material';
import { Button, Grid, useMediaQuery } from '@mui/material';
import type { Dispatch, SetStateAction } from 'react';
import { toast } from 'react-toastify';
import type { CourtProcessRow } from './useStore';

interface ToolsContainerProps {
  setShowCreateArizaModal: Dispatch<SetStateAction<boolean>>;
  selectedRows: CourtProcessRow[];
  setShowMIBXatModal: Dispatch<SetStateAction<boolean>>;
}

function ToolsContainer({ setShowCreateArizaModal, selectedRows, setShowMIBXatModal }: ToolsContainerProps) {
  const isXs = useMediaQuery('(max-width:600px)');
  const handleCreateArizaButtonClick = () => {
    if (selectedRows.length === 0) return toast.error('Ariza yaratish uchun qatorni tanlang tanlang!');
    setShowCreateArizaModal(true);
  };
  return (
    <Grid container>
      <Grid>
        <Button variant="outlined" onClick={handleCreateArizaButtonClick} disabled={!selectedRows.length}>
          <Print /> {isXs ? '' : 'Ariza chiqorish'}
        </Button>
      </Grid>
      <Grid>
        <Button variant="outlined" sx={{ ml: 2 }} onClick={() => setShowMIBXatModal(true)}>
          MIB
        </Button>
      </Grid>
    </Grid>
  );
}

export default ToolsContainer;
