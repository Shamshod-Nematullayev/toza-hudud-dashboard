import React from 'react';
import { Send, DescriptionOutlined, CloudDownloadOutlined, Telegram } from '@mui/icons-material';
import { Box, Button, Stack, Tooltip, Typography, useTheme, alpha } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { t } from 'i18next';
import { useTasksStore } from './useTasksStore';

function TasksToolbar() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const { setOpenSETTDialogDate, downloadExcel, setOpenWorkflowDialog } = useTasksStore();

  return (
    <Stack
      direction={{ xs: 'column', lg: 'row' }}
      spacing={2}
      sx={{
        alignItems: { xs: 'flex-start', lg: 'center' },
        justifyContent: 'space-between',
        mb: 2.5,
        pb: 2,
        borderBottom: '1px solid',
        borderColor: 'divider'
      }}
    >
      {/* Sarlavha va Qisqa ma'lumot */}
      <Box>
        <Typography variant="h3" sx={{ fontWeight: 700, color: 'text.primary' }}>
          Maxsus topshiriqlar
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {"Nazoratchilarga yuklatilgan topshiriqlar ro'yxati va ijro monitoringi"}
        </Typography>
      </Box>

      {/* Amallar tugmalari */}
      <Stack
        direction="row"
        spacing={1.25}
        sx={{
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1
        }}
      >
        {/* Avtomatik fon amali: Debitorlardan topshiriq generatsiya qilish va qayta taqsimlash (Workflowlar) */}
        <Tooltip title="Mahalla, tur va nazoratchi limiti bo'yicha debitorlardan topshiriqlarni yuklash (Workflow)">
          <span>
            <Button
              variant="outlined"
              color="inherit"
              startIcon={<CloudDownloadOutlined color="primary" />}
              onClick={() => setOpenWorkflowDialog(true)}
              sx={{
                textTransform: 'none',
                fontWeight: 600,
                borderColor: 'divider',
                bgcolor: isDark ? alpha(theme.palette.common.white, 0.03) : alpha(theme.palette.grey[500], 0.05)
              }}
            >
              Topshiriqlarni yuklash (Workflow)
            </Button>
          </span>
        </Tooltip>

        {/* Telegram Guruh Topshiriqlari */}
        <Tooltip title="Telegram guruhda /task buyrug'i orqali berilgan topshiriqlarni ko'rish">
          <Button
            variant="contained"
            color="secondary"
            startIcon={<Telegram />}
            onClick={() => navigate('/employeers/group-tasks')}
            sx={{ fontWeight: 600, textTransform: 'none', px: 2 }}
          >
            Guruh topshiriqlari
          </Button>
        </Tooltip>

        {/* Telegramga Excel yuborish */}
        <Tooltip title="Filtrlangan topshiriqlar ro'yxatini Telegram nazoratchilar guruhiga yuborish">
          <Button
            variant="contained"
            color="primary"
            startIcon={<Send />}
            onClick={() => setOpenSETTDialogDate(true)}
            sx={{ fontWeight: 600, textTransform: 'none', px: 2 }}
          >
            {t('buttons.sendExcelToTelegramGroup')}
          </Button>
        </Tooltip>

        {/* Excel Eksport */}
        <Tooltip title="Ro'yxatni Excel fayl qilib yuklab olish">
          <Button
            variant="outlined"
            color="success"
            startIcon={<DescriptionOutlined />}
            onClick={downloadExcel}
            sx={{ fontWeight: 600, textTransform: 'none', px: 2 }}
          >
            {t('buttons.export')}
          </Button>
        </Tooltip>
      </Stack>
    </Stack>
  );
}

export default TasksToolbar;
