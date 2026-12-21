import React from 'react';
import { Alert, Box, Button, Chip, CircularProgress, IconButton, Paper, Stack, Tooltip, Typography, useTheme } from '@mui/material';
import {
  CalculateOutlined,
  CancelOutlined,
  ContentCopy,
  EditCalendarOutlined,
  MoveToInboxOutlined,
  Place,
  PrintOutlined,
  PublishedWithChanges,
  ReceiptLongOutlined,
  RestartAlt,
  WarningAmberOutlined
} from '@mui/icons-material';
import dayjs from 'dayjs';

interface ArizaAuditHeaderProps {
  ariza: any;
  docTypeTitle: string;
  isDvaynik: boolean;
  isMoneyTransfer: boolean;
  isRecalcType: boolean;
  isGps: boolean;
  isCancelled: boolean;
  isConfirmed: boolean;
  canEditRecalculation: boolean;
  currentLocation: { lat: number; lng: number; source?: string } | null;
  isUpdatingFromBilling: boolean;
  isPrintingThis: boolean;
  warningMessageText: string | null;
  warningDateText: string | null;
  cancellationText: string | null;
  cancellationDateText: string | null;
  cleanComment: string | null;
  onOpenAbonentActs: (licshet?: string, ownerName?: string) => void;
  onCopyLicshet: () => void;
  onOpenCalc: () => void;
  onOpenLocationPicker: () => void;
  onMoveToInbox?: (id: string) => void;
  onOpenActChanger: () => void;
  onSyncBilling: () => void;
  onEditRecalculation: () => void;
  onPrint?: (id: string) => void;
  onOpenRejectDialog?: (row: any) => void;
}

export const ArizaAuditHeader: React.FC<ArizaAuditHeaderProps> = ({
  ariza,
  docTypeTitle,
  isDvaynik,
  isMoneyTransfer,
  isRecalcType,
  isGps,
  isCancelled,
  isConfirmed,
  canEditRecalculation,
  currentLocation,
  isUpdatingFromBilling,
  isPrintingThis,
  warningMessageText,
  warningDateText,
  cancellationText,
  cancellationDateText,
  cleanComment,
  onOpenAbonentActs,
  onCopyLicshet,
  onOpenCalc,
  onOpenLocationPicker,
  onMoveToInbox,
  onOpenActChanger,
  onSyncBilling,
  onEditRecalculation,
  onPrint,
  onOpenRejectDialog
}) => {
  const theme = useTheme();

  return (
    <Paper
      elevation={0}
      sx={{
        p: 2,
        borderRadius: 2.5,
        border: '1px solid',
        borderColor: isCancelled ? 'error.light' : isConfirmed ? 'success.light' : 'divider',
        bgcolor: 'background.paper'
      }}
    >
      <Stack spacing={1.5}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
            <Typography variant="h3" sx={{ fontWeight: 800, color: 'text.primary', fontFamily: 'monospace' }}>
              № {ariza?.document_number || '---'}
            </Typography>

            <Chip label={docTypeTitle} color={isDvaynik ? 'secondary' : isMoneyTransfer ? 'info' : 'primary'} sx={{ fontWeight: 700 }} />

            <Chip
              label={
                isCancelled
                  ? 'Bekor qilingan'
                  : isConfirmed
                    ? 'Tasdiqlangan'
                    : ariza.status === 'akt_kiritilgan'
                      ? 'Akt kiritilgan'
                      : ariza.status || 'Yangi'
              }
              color={isConfirmed ? 'success' : isCancelled ? 'error' : 'primary'}
              sx={{ fontWeight: 700 }}
            />

            {ariza?.licshet && (
              <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                <Tooltip title="Ushbu hisob raqamidagi barcha aktlarni ko‘rish">
                  <Chip
                    icon={<ReceiptLongOutlined sx={{ fontSize: '14px !important' }} />}
                    label={ariza.licshet}
                    onClick={() => onOpenAbonentActs(ariza.licshet, ariza.fullName || ariza.fio)}
                    variant="outlined"
                    color="primary"
                    sx={{ fontFamily: 'monospace', fontWeight: 700, cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' } }}
                  />
                </Tooltip>
                <Tooltip title="Hisob raqamini nusxalash">
                  <IconButton size="small" onClick={onCopyLicshet}>
                    <ContentCopy sx={{ fontSize: 14 }} />
                  </IconButton>
                </Tooltip>
              </Stack>
            )}

            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary' }}>
              {ariza?.fullName || ariza?.fio || '—'}
            </Typography>
          </Stack>

          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            {isRecalcType && (
              <Button
                variant="outlined"
                color="inherit"
                size="small"
                startIcon={<CalculateOutlined />}
                onClick={onOpenCalc}
                sx={{ textTransform: 'none', fontWeight: 600, color: 'text.secondary' }}
              >
                Kalkulyator
              </Button>
            )}

            {(isGps || currentLocation) && (
              <Button
                variant="outlined"
                color={currentLocation ? 'error' : 'warning'}
                size="small"
                startIcon={<Place />}
                onClick={onOpenLocationPicker}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                {currentLocation ? 'Xarita nuqtasi' : 'Xaritada belgilash'}
              </Button>
            )}

            {onMoveToInbox && ariza?.status === 'yangi' && (
              <Button
                variant="contained"
                color="primary"
                size="small"
                startIcon={<MoveToInboxOutlined />}
                onClick={() => onMoveToInbox(ariza._id)}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Qabul qilish
              </Button>
            )}

            <Button
              variant="contained"
              color="primary"
              size="small"
              startIcon={<PublishedWithChanges />}
              onClick={onOpenActChanger}
              sx={{ textTransform: 'none', fontWeight: 700 }}
            >
              Qayta akt qilish
            </Button>

            <Tooltip
              title={
                ariza?.billingUpdatedAt
                  ? `Oxirgi yangilanish: ${dayjs(ariza.billingUpdatedAt).format('DD.MM.YYYY HH:mm')}`
                  : 'Hali billingdan yangilanmagan'
              }
            >
              <Button
                variant="outlined"
                color="success"
                size="small"
                startIcon={isUpdatingFromBilling ? <CircularProgress size={14} /> : <RestartAlt />}
                disabled={isUpdatingFromBilling}
                onClick={onSyncBilling}
                sx={{ textTransform: 'none', fontWeight: 600, py: 0.4, px: 1.2, lineHeight: 1.15 }}
              >
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                  <span>Billingdan yangilash</span>
                  <Typography component="span" sx={{ fontSize: '10px', fontWeight: 500, color: 'text.secondary', lineHeight: 1.1 }}>
                    {ariza?.billingUpdatedAt ? `Oxirgi: ${dayjs(ariza.billingUpdatedAt).format('DD.MM.YY HH:mm')}` : 'Yangilanmagan'}
                  </Typography>
                </Box>
              </Button>
            </Tooltip>

            {canEditRecalculation && (
              <Button
                variant="contained"
                color="warning"
                size="small"
                startIcon={<EditCalendarOutlined />}
                onClick={onEditRecalculation}
                sx={{ textTransform: 'none', fontWeight: 700, boxShadow: 1 }}
              >
                Hisob-kitobni tahrirlash
              </Button>
            )}

            {onPrint && (
              <Button
                variant="outlined"
                color="info"
                size="small"
                startIcon={isPrintingThis ? <CircularProgress size={14} /> : <PrintOutlined />}
                disabled={isPrintingThis}
                onClick={() => onPrint(ariza._id)}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Chop etish
              </Button>
            )}

            {onOpenRejectDialog && !isCancelled && !isConfirmed && (
              <Button
                variant="outlined"
                color="error"
                size="small"
                startIcon={<CancelOutlined />}
                onClick={() => onOpenRejectDialog(ariza)}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Bekor qilish
              </Button>
            )}
          </Stack>
        </Stack>

        {warningMessageText && (
          <Alert
            severity="warning"
            variant="outlined"
            icon={<WarningAmberOutlined />}
            sx={{ borderRadius: 2, py: 0.5, bgcolor: theme.palette.mode === 'dark' ? 'rgba(245, 158, 11, 0.08)' : '#fffbeb' }}
          >
            <Typography variant="body2" sx={{ fontWeight: 700, color: 'warning.dark' }}>
              Viloyat ogohlantirishi {warningDateText ? `(${warningDateText})` : ''}: «{warningMessageText}»
            </Typography>
          </Alert>
        )}

        {isCancelled && (
          <Alert
            severity="error"
            variant="outlined"
            icon={<CancelOutlined />}
            sx={{ borderRadius: 2, py: 0.5, bgcolor: theme.palette.mode === 'dark' ? 'rgba(239, 68, 68, 0.08)' : '#fef2f2' }}
          >
            <Typography variant="body2" sx={{ fontWeight: 700, color: 'error.dark' }}>
              Bekor qilish asosi {cancellationDateText ? `(${cancellationDateText})` : ''}: «
              {cancellationText || ariza?.canceling_description || 'Sabab ko‘rsatilmagan'}»
              {ariza?.akt_id && ` · Tegishli akt: №${ariza.akt_id}`}
            </Typography>
          </Alert>
        )}

        {cleanComment && (
          <Box sx={{ px: 1.5, py: 0.8, borderRadius: 1.5, bgcolor: 'action.hover', borderLeft: '3px solid', borderColor: 'primary.main' }}>
            <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block' }}>
              Asoslantiruvchi dalolatnoma / ariza izohi:
            </Typography>
            <Typography variant="body2" sx={{ fontStyle: 'italic', fontWeight: 500, color: 'text.primary', mt: 0.2 }}>
              «{cleanComment}»
            </Typography>
          </Box>
        )}
      </Stack>
    </Paper>
  );
};
