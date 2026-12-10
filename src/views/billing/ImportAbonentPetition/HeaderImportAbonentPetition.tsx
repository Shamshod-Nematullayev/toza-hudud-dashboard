import React, { useState } from 'react';
import { Alert, Box, Button, Card, Chip, Collapse, IconButton, LinearProgress, Stack, Tab, Tabs, Tooltip, Typography } from '@mui/material';
import {
  AutoModeOutlined,
  CheckCircleOutlineOutlined,
  Close,
  DeleteSweepOutlined,
  ErrorOutlineOutlined,
  ExpandLess,
  ExpandMore,
  KeyboardOutlined,
  NoteAddOutlined as NoteAddOutlinedIcon,
  NoteAltOutlined,
  PictureAsPdfOutlined,
  PlayArrowRounded,
  StopRounded,
  UploadFileOutlined,
  FactCheckOutlined,
  WarningAmberRounded
} from '@mui/icons-material';
import useStore from './hooks/useStore';
import useLoaderStore from 'store/loaderStore';
import { useMacroStore, MacroStep } from './hooks/useMacroStore';
import { confirmDialog } from 'ui-component/ConfirmDialog';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { TourHelpButton } from 'ui-component/tour';

const STEP_LABELS: Record<Exclude<MacroStep, null>, string> = {
  qr: "QR kod o'qilmoqda...",
  dhj: 'DHJ jadvali yuklanmoqda...',
  adjustment: 'Auto-adjust hisoblanmoqda...',
  submitting: 'Akt kiritilmoqda...'
};

interface HeaderProps {
  onStartTour?: () => void;
}

function HeaderImportAbonentPetition({ onStartTour }: HeaderProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { enteringMode, setEnteringMode, pdfFiles, setPdfFiles } = useStore();
  const { isLoading } = useLoaderStore();
  const {
    status: macroStatus,
    totalCount,
    processedCount,
    currentFileName,
    currentStep,
    results,
    runner,
    requestStop,
    resetMacro
  } = useMacroStore();
  const [detailsOpen, setDetailsOpen] = useState(false);

  const isMacroRunning = macroStatus === 'running' || macroStatus === 'stopping';
  const busy = isLoading || isMacroRunning;

  const handleToggleMode = () => {
    if (busy) return;
    setEnteringMode(enteringMode === 'ariza' ? 'manual' : 'ariza');
  };

  const handleClearAllFiles = () => {
    if (busy) return;
    resetMacro();
    setPdfFiles([]);
  };

  const handleStartMacroClick = async () => {
    if (busy || pdfFiles.length === 0) return;

    const confirmed = await confirmDialog({
      title: 'Avtomatik kiritishdan oldin tekshiring',
      color: 'warning',
      confirmText: 'Sanadim, jarayonni boshlash',
      cancelText: 'Bekor qilish',
      message: (
        <Stack spacing={1.5} sx={{ mt: 0.5 }}>
          <Alert severity="warning" variant="outlined" sx={{ textAlign: 'left' }}>
            <Typography variant="body2" sx={{ fontWeight: 700, mb: 0.5 }}>
              Fizik hujjatlarni sanab chiqish tavsiya etiladi!
            </Typography>
            <Typography variant="body2">
              Hozir tizimga <strong>{pdfFiles.length} ta PDF fayl</strong> yuklangan. Jarayonni boshlashdan avval qo‘lingizdagi fizik
              hujjatlar soni ham roppa-rosa <strong>{pdfFiles.length} ta</strong> ekanligini tekshirib oling.
            </Typography>
          </Alert>
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'left' }}>
            • Jarayon interfeysda navbatma-navbat ishlaydi va <strong>QR kodi aniqlangan</strong> arizalarni avtomatik kiritadi.
            <br />• <strong>Auto-adjust</strong> default holatda yoqilgan bo‘ladi.
            <br />• QR kodi topilmagan yoki xatolik chiqqan fayllar o‘tkazib yuboriladi va qo‘lda kiritish uchun ro‘yxatda qoladi.
          </Typography>
        </Stack>
      )
    });

    if (!confirmed) return;
    setDetailsOpen(false);
    runner?.();
  };

  const successCount = results.filter((r) => r.outcome === 'success' || r.outcome === 'pending').length;
  const skippedCount = results.filter((r) => r.outcome === 'skipped').length;
  const errorCount = results.filter((r) => r.outcome === 'error').length;
  const progressPercent = totalCount > 0 ? Math.round((processedCount / totalCount) * 100) : 0;

  return (
    <Card
      id="tour-import-header"
      sx={{
        p: 1.5,
        mb: 1.5,
        borderRadius: 2,
        border: '1px solid',
        borderColor: 'divider',
        boxShadow: 'none',
        display: 'flex',
        flexDirection: 'column',
        gap: 1.25
      }}
    >
      {/* 2-Bosqichli Yagona Navigatsiya */}
      <Box sx={{ width: '100%', borderBottom: '1px solid', borderColor: 'divider', pb: 0.5 }}>
        <Tabs value={1} textColor="primary" indicatorColor="primary" sx={{ minHeight: 36 }}>
          <Tab
            icon={<NoteAddOutlinedIcon fontSize="small" />}
            iconPosition="start"
            label={t('1. Ariza shakllantirish (Yaratish)')}
            onClick={() => !busy && navigate('/billing/createAbonentAriza')}
            disabled={busy}
            sx={{ textTransform: 'none', fontWeight: 600, fontSize: '13px', minHeight: 36, cursor: busy ? 'default' : 'pointer' }}
          />
          <Tab
            icon={<UploadFileOutlined fontSize="small" />}
            iconPosition="start"
            label={t('2. Arizalarni kiritish (Tozamakon ijrosi)')}
            sx={{ textTransform: 'none', fontWeight: 700, fontSize: '13px', minHeight: 36 }}
          />
          <Tab
            icon={<FactCheckOutlined fontSize="small" />}
            iconPosition="start"
            label="3. Viloyat tekshiruvi (Tekshirish & Audit)"
            onClick={() => !busy && navigate('/billing/createAbonentAriza?tab=audit')}
            disabled={busy}
            sx={{ textTransform: 'none', fontWeight: 600, fontSize: '13px', minHeight: 36, cursor: busy ? 'default' : 'pointer' }}
          />
        </Tabs>
      </Box>

      {/* Asosiy boshqaruv qatori */}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}>
        {/* Chap tomon: Sarlavha, Rejim chipi va fayllar hisoblagichi */}
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <UploadFileOutlined color="primary" />
            <Typography variant="h4" sx={{ fontWeight: 700 }}>
              {t('menuItems.importAbonentPetition', 'Arizalarni kiritish (Tozamakon)')}
            </Typography>
          </Stack>

          <Box id="tour-import-mode-switch">
            <Chip
              icon={enteringMode === 'ariza' ? <PictureAsPdfOutlined fontSize="small" /> : <KeyboardOutlined fontSize="small" />}
              label={
                enteringMode === 'ariza'
                  ? t('importPage.arizaMode', 'Ariza rejimi (Avto OCR)')
                  : t('importPage.manualMode', 'Qo‘lda kiritish rejimi')
              }
              color={enteringMode === 'ariza' ? 'primary' : 'secondary'}
              onClick={handleToggleMode}
              disabled={busy}
              clickable={!busy}
              sx={{ fontWeight: 600, cursor: busy ? 'default' : 'pointer' }}
            />
          </Box>

          {pdfFiles.length > 0 && (
            <Chip label={`${pdfFiles.length} ta PDF fayl`} size="small" variant="outlined" sx={{ fontWeight: 600 }} />
          )}
        </Stack>

        {/* O'ng tomon: Avto kiritish (Makros), Rejim almashtirish, Tozalash va Tour Help */}
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          {pdfFiles.length > 0 && !isMacroRunning && (
            <Button
              variant="contained"
              color="success"
              size="small"
              disabled={busy || !runner}
              startIcon={<PlayArrowRounded />}
              onClick={handleStartMacroClick}
              sx={{ textTransform: 'none', fontWeight: 700 }}
            >
              Avto kiritish (Makros)
            </Button>
          )}

          {isMacroRunning && (
            <Button
              variant="contained"
              color="error"
              size="small"
              disabled={macroStatus === 'stopping'}
              startIcon={<StopRounded />}
              onClick={requestStop}
              sx={{ textTransform: 'none', fontWeight: 700 }}
            >
              {macroStatus === 'stopping' ? "To'xtatilmoqda..." : "To'xtatish"}
            </Button>
          )}

          <Button
            variant={enteringMode === 'manual' ? 'contained' : 'outlined'}
            color="secondary"
            size="small"
            disabled={busy}
            startIcon={enteringMode === 'manual' ? <NoteAltOutlined /> : <KeyboardOutlined />}
            onClick={handleToggleMode}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            {enteringMode === 'manual'
              ? t('importPage.backToArizaMode', 'Ariza rejimiga qaytish')
              : t('buttons.manualEntry', 'Qo‘lda kiritish')}
          </Button>

          {pdfFiles.length > 0 && (
            <Tooltip title={t('importPage.clearAllFiles', 'Barcha fayllarni tozalash')}>
              <span>
                <IconButton size="small" color="error" disabled={busy} onClick={handleClearAllFiles}>
                  <DeleteSweepOutlined />
                </IconButton>
              </span>
            </Tooltip>
          )}

          {onStartTour && <TourHelpButton onClick={onStartTour} />}
        </Stack>
      </Box>

      {/* Makros jarayoni paneli */}
      {isMacroRunning && (
        <Box
          sx={{
            p: 1.25,
            borderRadius: 1.5,
            bgcolor: 'action.hover',
            border: '1px solid',
            borderColor: 'primary.light'
          }}
        >
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', mb: 0.75 }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
              <AutoModeOutlined color="primary" fontSize="small" />
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }} noWrap>
                {currentFileName || 'Tayyorlanmoqda...'}
              </Typography>
              {currentStep && (
                <Chip size="small" color="primary" variant="outlined" label={STEP_LABELS[currentStep]} sx={{ fontWeight: 600 }} />
              )}
            </Stack>
            <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
              <Chip size="small" label={`${processedCount} / ${totalCount}`} sx={{ fontWeight: 700 }} />
              <Chip size="small" color="success" label={`Kiritildi: ${successCount}`} sx={{ fontWeight: 600 }} />
              {skippedCount > 0 && <Chip size="small" color="warning" label={`O'tkazildi: ${skippedCount}`} sx={{ fontWeight: 600 }} />}
              {errorCount > 0 && <Chip size="small" color="error" label={`Xato: ${errorCount}`} sx={{ fontWeight: 600 }} />}
            </Stack>
          </Stack>
          <LinearProgress variant="determinate" value={progressPercent} sx={{ height: 6, borderRadius: 1 }} />
        </Box>
      )}

      {/* Makros yakuni hisoboti */}
      {macroStatus === 'completed' && results.length > 0 && (
        <Alert
          severity={errorCount > 0 ? 'warning' : 'success'}
          action={
            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
              <Button
                size="small"
                color="inherit"
                endIcon={detailsOpen ? <ExpandLess /> : <ExpandMore />}
                onClick={() => setDetailsOpen((prev) => !prev)}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                {detailsOpen ? 'Yashirish' : 'Batafsil'}
              </Button>
              <IconButton size="small" color="inherit" onClick={resetMacro}>
                <Close fontSize="small" />
              </IconButton>
            </Stack>
          }
        >
          <Typography variant="body2" sx={{ fontWeight: 700 }}>
            Avto kiritish yakunlandi: {successCount} ta kiritildi, {skippedCount} ta o‘tkazib yuborildi, {errorCount} ta xato.
          </Typography>
          <Collapse in={detailsOpen}>
            <Stack spacing={0.5} sx={{ mt: 1, maxHeight: 180, overflowY: 'auto' }}>
              {results.map((r) => (
                <Stack key={r.fileName} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  {r.outcome === 'success' || r.outcome === 'pending' ? (
                    <CheckCircleOutlineOutlined fontSize="small" color="success" />
                  ) : r.outcome === 'skipped' ? (
                    <WarningAmberRounded fontSize="small" color="warning" />
                  ) : (
                    <ErrorOutlineOutlined fontSize="small" color="error" />
                  )}
                  <Typography variant="caption" sx={{ fontWeight: 700 }}>
                    {r.fileName}
                    {r.documentNumber ? ` (№ ${r.documentNumber})` : ''}
                    {r.licshet ? ` · ${r.licshet}` : ''}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    — {r.message}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </Collapse>
        </Alert>
      )}
    </Card>
  );
}

export default HeaderImportAbonentPetition;
