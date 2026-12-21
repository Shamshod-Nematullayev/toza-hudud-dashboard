import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, InputLabel, MenuItem, Select, SelectChangeEvent } from '@mui/material';
import { useState } from 'react';
import dayjs, { Dayjs } from 'dayjs';
import { toast } from 'react-toastify';
import useStore, { CourtProcessPrintRow } from './useStore';
import api from 'utils/api';

interface DialogForCreateArizaProps {
  showCreateArizaModal: boolean;
  handleCloseModal: () => void;
}

interface CreateArizaApiRow extends Omit<CourtProcessPrintRow, 'warningDateString'> {
  warningDate: string | Date;
}

interface CreateManyArizaResponse {
  ok: boolean;
  message?: string;
  rows: CreateArizaApiRow[];
}

function DialogForCreateAriza({ showCreateArizaModal, handleCloseModal }: DialogForCreateArizaProps) {
  // ==================STATES========================
  const { selectedRows, setRowsForPrint } = useStore();
  const [arizaType, setArizaType] = useState<string>('prokuratura');
  const [arizaDate, setArizaDate] = useState<Dayjs | null>(dayjs(new Date()));

  // =================HANDLERS=======================
  const handleSubmitButtonClick = async () => {
    const sudAktIds = selectedRows.map((row) => row._id);
    const { data } = await api.put<CreateManyArizaResponse>('/court-service/create-many-ariza', {
      sudAktIds,
      ariza_type: arizaType,
      ariza_date: arizaDate ? arizaDate.toDate() : undefined
    });
    if (!data.ok) {
      return toast.error(data.message);
    }
    data.rows.sort((a, b) => Number(a.ariza_order_num) - Number(b.ariza_order_num));
    const rows: CourtProcessPrintRow[] = data.rows.map((row) => ({
      ...row,
      ariza_order_num: row.ariza_order_num,
      ariza_date: row.ariza_date,
      warningDateString:
        new Date(row.warningDate).getDate() +
        '.' +
        (new Date(row.warningDate).getMonth() + 1 < 10
          ? '0' + Number(new Date(row.warningDate).getMonth() + 1)
          : new Date(row.warningDate).getMonth()) +
        '.' +
        new Date(row.warningDate).getFullYear()
    }));
    setRowsForPrint(rows);
    handleCloseModal();
  };
  return (
    <Dialog open={showCreateArizaModal}>
      <DialogTitle>Parametrlarni tanlang!</DialogTitle>
      <DialogContent>
        <DatePicker
          label="ariza sanasi"
          value={arizaDate}
          onChange={(e: Dayjs | null) => setArizaDate(e)}
          sx={{
            margin: '5px 0',
            display: 'block'
          }}
        />
        <InputLabel id="ariza-type">Ariza turi</InputLabel>
        <Select labelId="ariza-type" value={arizaType} onChange={(e: SelectChangeEvent<string>) => setArizaType(e.target.value)} fullWidth>
          <MenuItem value="prokuratura">Prokuratura</MenuItem>
          <MenuItem value="savdo-sanoat">Savdo Sanoat Palatasi</MenuItem>
        </Select>
      </DialogContent>
      <DialogActions>
        <Button color="secondary" variant="outlined" onClick={handleCloseModal}>
          Chiqish
        </Button>
        <Button variant="contained" sx={{ background: 'primary.main' }} onClick={handleSubmitButtonClick}>
          Yaratish
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default DialogForCreateAriza;
