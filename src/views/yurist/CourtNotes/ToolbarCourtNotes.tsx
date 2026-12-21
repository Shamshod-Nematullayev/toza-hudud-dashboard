import PrintOutlined from '@mui/icons-material/PrintOutlined';
import { Button, Select, SelectChangeEvent, useMediaQuery, useTheme, InputLabel, MenuItem, FormControl } from '@mui/material';
import React, { useEffect, useState } from 'react';
import useLoaderStore from 'store/loaderStore';
import api from 'utils/api';
import useStore from './useStore';
import AccountNumberInput from 'ui-component/AccountNumberInput';

interface StatusOption {
  title: string;
  value: string;
}

interface InspectorMahalla {
  mfy_id: number | string;
  mfy_name: string;
}

interface Inspector {
  id: number | string;
  name: string;
  mahallalar: InspectorMahalla[];
}

const statuses: StatusOption[] = [
  { title: 'Hammasi', value: '' },
  { title: 'Yangi', value: 'new' },
  { title: 'Xujjat yaratildi', value: 'xujjat_yaratildi' },
  { title: 'Tasdiqlandi', value: 'tasdiqlandi' },
  { title: 'Sudga yuborildi', value: 'sudga_yuborildi' },
  { title: 'Sud qarori chiqarildi', value: 'sud_qarori_chiqarildi' },
  { title: 'Bekor qilindi', value: 'bekor_qilindi' }
];

function ToolbarCourtNotes() {
  const theme = useTheme();
  const matchUpMd = useMediaQuery(theme.breakpoints.up('sm'));
  const [inspector, setInspector] = useState<string | number>('');
  const [inspectors, setInspectors] = useState<Inspector[]>([]);
  const [selectedMahalla, setSelectedMahalla] = useState<string | number>('');
  const [status, setStatus] = useState<string>('');
  const { setIsLoading } = useLoaderStore();
  const [accountNumber, setAccountNumber] = useState<string>('');
  const { filters, setFilters, selectedRows, setMahallas, setDocument, setShowDialog } = useStore();

  useEffect(() => {
    setIsLoading(true);
    api.get('/inspectors').then(({ data }) => {
      setInspectors(
        data.rows.map((ins: { id: number | string; name: string; biriktirilgan: InspectorMahalla[] }) => ({
          id: ins.id,
          name: ins.name,
          mahallalar: ins.biriktirilgan
        }))
      );
      setMahallas(data.mahallalar);
      setIsLoading(false);
    });
  }, []);
  useEffect(() => {
    setSelectedMahalla('');
  }, [inspector]);
  useEffect(() => {
    setFilters({ ...filters, mahalla_id: selectedMahalla, status });
  }, [selectedMahalla, status]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter') {
      setFilters({ ...filters, mahalla_id: selectedMahalla, status, accountNumber });
    }
  };

  const handleClickCreateButton = () => {
    setIsLoading(true);
    api
      .post('/targets/createDocument', {
        targets: selectedRows.map((row) => row._id),
        abonents: selectedRows.map((row) => row.accountNumber),
        inspector: {
          id: inspector,
          name: inspectors.find((ins) => ins.id === inspector)?.name
        },
        mahallaId: selectedMahalla
      })
      .then(({ data }) => {
        setDocument(data.document);
        setShowDialog(true);
        setIsLoading(false);
      });
    console.log('Create court note', { selectedRows });
  };
  return (
    <div style={{ display: 'flex', gap: '10px' }}>
      <Button variant="outlined" disabled={!selectedMahalla || !selectedRows.length} onClick={handleClickCreateButton}>
        <PrintOutlined /> {matchUpMd && <span>Xat yaratish</span>}
      </Button>
      <FormControl sx={{ minWidth: '150px' }}>
        <InputLabel id="inspectors-label">Nazoratchi</InputLabel>
        <Select
          label="Nazoratchi"
          labelId="inspectors-label"
          value={inspector}
          onChange={(e: SelectChangeEvent<string | number>) => setInspector(e.target.value)}
        >
          <MenuItem value="">Hammasi</MenuItem>
          {inspectors.map((ins) => (
            <MenuItem key={ins.id} value={ins.id}>
              {ins.name}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <FormControl sx={{ minWidth: 120 }} disabled={!inspector || !inspectors.find((ins) => ins.id === inspector)?.mahallalar.length}>
        <InputLabel id="mfy-label">Mahalla</InputLabel>
        <Select
          label="Mahalla"
          labelId="mfy-label"
          value={selectedMahalla}
          onChange={(e: SelectChangeEvent<string | number>) => setSelectedMahalla(e.target.value)}
        >
          {inspectors
            .find((ins) => ins.id === inspector)
            ?.mahallalar?.map((mfy) => {
              return (
                <MenuItem key={mfy.mfy_id} value={mfy.mfy_id}>
                  {mfy.mfy_name}
                </MenuItem>
              );
            })}
        </Select>
      </FormControl>
      <FormControl sx={{ minWidth: 120 }}>
        <InputLabel id="mfy-label">Status</InputLabel>
        <Select label="Mahalla" labelId="mfy-label" value={status} onChange={(e: SelectChangeEvent<string>) => setStatus(e.target.value)}>
          {statuses.map((status) => {
            return (
              <MenuItem key={status.value} value={status.value}>
                {status.title}
              </MenuItem>
            );
          })}
        </Select>
      </FormControl>
      <div style={{ display: 'contents' }} role="presentation" onKeyDown={handleKeyDown}>
        <AccountNumberInput label={'hisob raqam'} value={accountNumber} setFunc={setAccountNumber} />
      </div>
    </div>
  );
}

export default ToolbarCourtNotes;
