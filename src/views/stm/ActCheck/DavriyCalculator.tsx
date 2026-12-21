import { TextField, Typography } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import dayjs, { Dayjs } from 'dayjs';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from 'utils/api';
import type { ActCheckData } from './index';

interface DavriyCalculatorProps {
  act: ActCheckData;
  title: string;
}

function formatDate(date: Date | string | number): string {
  const d = new Date(date);
  return `${d.getMonth() + 1 < 10 ? '0' + (d.getMonth() + 1) : d.getMonth() + 1}.${d.getFullYear()}`;
}

function DavriyCalculator({ act, title }: DavriyCalculatorProps) {
  const { t } = useTranslation();
  const [amount, setAmount] = useState<number>(0);
  const [fromPeriod, setFromPeriod] = useState<Dayjs | null>(null);
  const [toPeriod, setToPeriod] = useState<Dayjs | null>(null);
  const [inhabitantCount, setInhabitantCount] = useState<string>('');

  useEffect(() => {
    if (!fromPeriod || !toPeriod || !inhabitantCount) {
      setAmount(0);
      return;
    }

    api
      .get<{ actType: string; amount: number }>('/acts/calculate-amount', {
        params: {
          startPeriod: formatDate(fromPeriod.toDate()),
          endPeriod: formatDate(toPeriod.toDate()),
          inhabitantCount,
          actPackId: act.actPackId,
          residentId: act.residentId
        }
      })
      .then(({ data }) => {
        setAmount(data.actType === 'DEBIT' ? data.amount : data.amount * -1);
      });
  }, [fromPeriod, toPeriod, inhabitantCount]);
  return (
    <>
      <Typography variant="h6" sx={{ mt: 1 }}>
        {title}
      </Typography>
      <DatePicker
        sx={{ width: 150, mt: 1 }}
        views={['month', 'year']}
        format="MM.YYYY"
        label="Boshlanish davr"
        minDate={dayjs('2019-01-01')}
        maxDate={dayjs()}
        value={fromPeriod}
        onChange={setFromPeriod}
      />
      <DatePicker
        sx={{ width: 150, mt: 1 }}
        views={['month', 'year']}
        format="MM.YYYY"
        label="Tugash davr"
        minDate={dayjs('2019-01-01')}
        maxDate={dayjs()}
        value={toPeriod}
        onChange={setToPeriod}
      />
      <TextField
        type="number"
        label={t('tableHeaders.inhabitantCount')}
        sx={{ mt: 1, width: 150 }}
        value={inhabitantCount}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setInhabitantCount(e.target.value)}
      />
      <Typography variant="h3" sx={{ mt: 1, textAlign: 'right' }}>
        {amount}
      </Typography>
    </>
  );
}

export default DavriyCalculator;
