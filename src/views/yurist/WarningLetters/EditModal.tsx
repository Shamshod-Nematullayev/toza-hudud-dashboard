import React from 'react';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControl, TextField } from '@mui/material';
import { toast } from 'react-toastify';
import api from 'utils/api';

export interface WarningLetterRow {
  id?: number;
  _id?: string;
  licshet?: string;
  isSent?: boolean;
  receiver?: string;
  isSavedBilling?: boolean;
  hybridMailId?: string | number;
  sentOn?: Date | string;
  warning_amount?: number;
  sud_process_id_billing?: string | number;
}

interface EditModalProps {
  open: boolean;
  handleCloseDialog: () => void;
  row: WarningLetterRow;
  amount: string | number | undefined;
  setAmount: React.Dispatch<React.SetStateAction<string | number | undefined>>;
}

function EditModal({ open, handleCloseDialog, row, amount, setAmount }: EditModalProps) {
  const handleSubmitButtonClick = async () => {
    try {
      const { data } = await api.put(`/court-service/hybrid-mails/` + row._id, { warning_amount: amount });
      if (data.ok) toast.success("Ma'lumot o'zgartirildi");
      handleCloseDialog();
    } catch (error) {
      console.error(error);
      toast.error('Xatolik yuz berdi');
    }
  };
  return (
    <Dialog aria-labelledby="edit-dialog" open={open}>
      <DialogTitle id="edit-dialog">Ma&apos;lumotni o&apos;zgartirish</DialogTitle>
      <DialogContent>
        <FormControl>
          <TextField
            sx={{ margin: '20px 20px' }}
            label="Qarzdorlik"
            type="number"
            defaultValue={row.warning_amount}
            value={amount}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setAmount(e.target.value)}
          />
        </FormControl>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleCloseDialog} variant="outlined" color="secondary">
          Chiqish
        </Button>
        <Button onClick={handleSubmitButtonClick} variant="contained" color="secondary">
          O&apos;zgartirish
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default EditModal;
