import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CircularProgress, Box, Typography } from '@mui/material';
import { toast } from 'react-toastify';
import { createCallWarningsService } from 'services/caller.service';
import api from 'utils/api';
import { useTranslation } from 'react-i18next';

const CallerStart = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const callerService = createCallWarningsService(api);

  useEffect(() => {
    const startWorkflow = async () => {
      try {
        // Navbatdagi abonentni aniqlaymiz
        const next = await callerService.getNext();
        const nextId = next.content?._id;

        if (nextId) {
          // Agar ID bo'lsa, ish stoliga o'tamiz
          navigate(`/caller/warnings/${nextId}`, { replace: true });
        } else {
          // Navbatda hech kim yo'q bo'lsa
          toast.info(t('callerWorkspace.noActiveCalls'));
          navigate('/');
        }
      } catch (error) {
        console.error('Ishni boshlashda xatolik:', error);
        toast.error(t('callerWorkspace.queueLoadError'));
        navigate('/');
      }
    };

    startWorkflow();
  }, [navigate, t]);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '80vh' }}>
      <CircularProgress />
      <Typography sx={{ mt: 2 }}>{t('callerWorkspace.loadingNext')}</Typography>
    </Box>
  );
};

export default CallerStart;
