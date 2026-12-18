import React, { useEffect, useState } from 'react';
import { Card, Grid } from '@mui/material';
import PdfViewer from 'views/billing/AbonentPetition/PDFViewer';
import api from 'utils/api';
import { useParams } from 'react-router-dom';
import DavriyHarakatlarJadvali from './DavriyHarakatlarJadvali';
import Calculators from './Calculators';
import KeyValue from 'ui-component/KeyValue';
import useLoaderStore from 'store/loaderStore';
import useCustomizationStore from 'store/customizationStore';

function ActCkeck() {
  const [fileUrl, setFileUrl] = useState('');
  const [act, setAct] = useState({});
  const [davriyHarakatlarJadvali, setDavriyHarakatlarJadvali] = useState([]);
  const { actId } = useParams();
  const { setIsLoading } = useLoaderStore();
  const companyId = useCustomizationStore((state) => state.company?.id);

  useEffect(() => {
    setIsLoading(true);
    api
      .get('/acts/' + actId, { params: companyId ? { companyId } : undefined })
      .then((res) => {
        setAct(res.data);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [actId, companyId, setIsLoading]);

  useEffect(() => {
    if (!act.fileId) return;

    let active = true;
    let objectUrl = null;
    const pdfCompanyId = act.companyId || companyId;

    api
      .get('/acts/pdf', {
        responseType: 'blob',
        params: {
          fileId: act.fileId.split('*').pop(),
          ...(pdfCompanyId ? { companyId: pdfCompanyId } : {})
        }
      })
      .then((res) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(res.data);
        setFileUrl(objectUrl);
      });

    api.get('/billing/get-abonent-dxj-by-id', { params: { residentId: act.residentId } }).then(({ data }) => {
      if (!active) return;
      setDavriyHarakatlarJadvali(
        data.rows.map((row, i) => ({
          id: i + 1,
          hisoblandi: row.accrual,
          davr: row.period,
          tushum: row.allPaymentsSum,
          act: row.actAmount,
          saldo_oxiri: row.kSaldo,
          yashovchilar_soni: row.inhabitantCount
        }))
      );
    });

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [act, companyId]);
  return (
    <Grid container spacing={1}>
      <Grid size={{ xs: 5 }}>
        <div style={{ height: 'calc(100vh - 210px)' }}>
          <PdfViewer base64String={fileUrl} />
        </div>
        <Card sx={{ bgcolor: 'background.paper', margin: '5px 0', padding: '0 10px' }}>
          <KeyValue kalit={'F. I. Sh'} value={act.residentFullName} />
          <KeyValue kalit={'Akt izohi'} value={act.description} />
        </Card>
      </Grid>
      <Grid size={{ xs: 7 }}>
        <Card sx={{ bgcolor: 'background.paper', minHeight: 'calc(100vh - 210px)', display: 'flex', padding: '5px 0' }}>
          <DavriyHarakatlarJadvali rows={davriyHarakatlarJadvali} act={act} setAct={setAct} />
          <Calculators act={act} />
        </Card>
      </Grid>
    </Grid>
  );
}

export default ActCkeck;
