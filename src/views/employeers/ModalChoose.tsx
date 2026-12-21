import { Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Radio, RadioGroup } from '@mui/material';
import React, { useState } from 'react';
import { toast } from 'react-toastify';
import api from 'utils/api';

export interface ChooseOption {
  id: number | string;
  name: string;
}

export interface ModalChooseProps {
  openAddModal: boolean;
  setOpenAddModal: (open: boolean) => void;
  activeInspector: number | null;
  activeMFY: number | null;
  choosingMethod: 'inspector' | 'mfy' | null;
  forChoose: ChooseOption[];
  updateData: () => void | Promise<void>;
}

interface ChooseApiResponse {
  ok?: boolean;
  message?: string;
}

function ModalChoose({
  openAddModal,
  setOpenAddModal,
  activeInspector,
  activeMFY,
  choosingMethod,
  forChoose,
  updateData
}: ModalChooseProps) {
  const [radioBtnValue, setRadioBtnValue] = useState<string | null>(null);

  const handleCloseDialog = () => {
    setOpenAddModal(false);
    setRadioBtnValue(null);
  };

  const handleAddButtonClick = async () => {
    switch (choosingMethod) {
      case 'inspector':
        if (!activeMFY || !radioBtnValue) return toast.error(`Majburiy qiymatlar tanlanmagan`);
        await api
          .post<ChooseApiResponse>('/inspectors/set-inspector-to-mfy/' + activeMFY, { inspector_id: radioBtnValue })
          .then(({ data }) => {
            toast.success(data.message);
            handleCloseDialog();
            updateData();
          });
        break;
      case 'mfy':
        if (!activeInspector || !radioBtnValue) return toast.error(`Majburiy qiymatlar tanlanmagan`);
        api
          .post<ChooseApiResponse>('/inspectors/set-inspector-to-mfy/' + radioBtnValue, { inspector_id: activeInspector })
          .then(({ data }) => {
            if (!data.ok) return toast.error(data.message);
            toast.success(data.message);
            handleCloseDialog();
            updateData();
          });
        break;
      default:
        break;
    }
  };

  return (
    <Dialog open={openAddModal} aria-labelledby="chooseAddModal">
      <DialogTitle id="chooseAddModal">{'Kerakli elementni tanlang'}</DialogTitle>
      <DialogContent>
        <RadioGroup
          id="chooseAdd"
          value={radioBtnValue}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setRadioBtnValue(e.target.value)}
        >
          {forChoose.map((row) => (
            <FormControlLabel key={row.id} value={row.id} control={<Radio />} label={row.name} />
          ))}
        </RadioGroup>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleCloseDialog} variant="outlined" color="secondary">
          Bekor qilish
        </Button>
        <Button onClick={handleAddButtonClick} variant="contained" color="secondary">
          Biriktirish
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default ModalChoose;
