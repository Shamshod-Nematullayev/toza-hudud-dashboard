import React, { useState } from 'react';
import {
  Box,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  Popover,
  Stack,
  Tooltip,
  Typography
} from '@mui/material';
import { SmsOutlined as SmsIcon } from '@mui/icons-material';
import dayjs from 'dayjs';
import api from 'utils/api';
import { formatPhoneNumber } from 'views/tools/formatters';
import { DebitorSmsInfo } from '../Debitors/types';

interface SmsHistoryItem {
  _id: string;
  phone?: string;
  accountNumber?: string;
  debtAmount?: number;
  status?: 'pending' | 'sent' | 'failed';
  providerStatus?: string;
  message?: string;
  errorMessage?: string;
  createdAt?: string;
  sentAt?: string;
}

interface SmsHistoryResponse {
  phone: string | null;
  status: string;
  lastCheckedAt: string | null;
  lastSmsAt: string | null;
  lastDeliveredAt: string | null;
  verifiedUntil: string | null;
  items: SmsHistoryItem[];
}

const fmtDate = (val?: string | null) => (val && dayjs(val).isValid() ? dayjs(val).format('DD.MM.YYYY HH:mm') : '—');

const getStatusChip = (item: SmsHistoryItem) => {
  if (item.status === 'sent' || ['DELIVERED', 'DELIVRD'].includes(String(item.providerStatus || '').toUpperCase())) {
    return { label: 'Yetkazildi', color: 'success' as const };
  }
  if (item.status === 'failed') {
    return { label: 'Xatolik', color: 'error' as const };
  }
  return { label: 'Kutilmoqda', color: 'warning' as const };
};

interface SmsHistoryButtonProps {
  residentId?: number;
  sms?: DebitorSmsInfo | null;
}

export const SmsHistoryButton = ({ residentId, sms }: SmsHistoryButtonProps) => {
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<SmsHistoryResponse | null>(null);

  if (!residentId) return null;

  const open = Boolean(anchorEl);
  const quickDate = sms?.lastDeliveredAt || sms?.lastAttemptAt;
  const tooltipText = quickDate
    ? `Oxirgi SMS: ${fmtDate(quickDate)} (batafsil ko'rish)`
    : "SMS tarixini ko'rish";

  const handleOpen = async (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<{ success: boolean; data: SmsHistoryResponse }>(
        `/debitors/resident/${residentId}/sms-history`,
        { headers: { 'hide-error': true } }
      );
      setHistory(data.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'SMS tarixini yuklab bo‘lmadi');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  return (
    <>
      <Tooltip title={tooltipText} arrow>
        <IconButton
          size="small"
          color={sms?.status === 'delivered' ? 'success' : sms?.status === 'failed' ? 'error' : 'default'}
          onClick={handleOpen}
          aria-label="SMS tarixi"
          sx={{ p: 0.35 }}
        >
          <SmsIcon sx={{ fontSize: 16 }} />
        </IconButton>
      </Tooltip>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        slotProps={{ paper: { sx: { width: 340, maxWidth: '92vw', p: 1.5, borderRadius: 2 } } }}
      >
        <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.75 }}>
          SMS tarixi
        </Typography>

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 2.5 }}>
            <CircularProgress size={22} />
          </Box>
        ) : error ? (
          <Typography variant="caption" color="error.main">
            {error}
          </Typography>
        ) : (
          <Stack spacing={1}>
            <Box sx={{ fontSize: '0.75rem', color: 'text.secondary', display: 'grid', gap: 0.35 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                <span>Oxirgi SMS:</span>
                <Typography component="span" variant="caption" sx={{ fontWeight: 600, color: 'text.primary' }}>
                  {fmtDate(history?.lastSmsAt)}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                <span>Oxirgi yetkazilgan:</span>
                <Typography component="span" variant="caption" sx={{ fontWeight: 600, color: 'success.main' }}>
                  {fmtDate(history?.lastDeliveredAt)}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                <span>Tarix tekshirilgan:</span>
                <Typography component="span" variant="caption" sx={{ fontWeight: 500, color: 'text.secondary' }}>
                  {fmtDate(history?.lastCheckedAt)}
                </Typography>
              </Box>
            </Box>

            <Divider />

            {!history?.items?.length ? (
              <Typography variant="caption" color="text.secondary" sx={{ py: 0.5 }}>
                SMS tarixi topilmadi.
              </Typography>
            ) : (
              <Stack spacing={0.75} sx={{ maxHeight: 240, overflowY: 'auto', pr: 0.25 }}>
                {history.items.map((item) => {
                  const chip = getStatusChip(item);
                  const cleanPhone = String(item.phone || '').replace(/^998/, '');
                  return (
                    <Box
                      key={item._id}
                      sx={{
                        p: 0.9,
                        borderRadius: 1.5,
                        border: '1px solid',
                        borderColor: 'divider'
                      }}
                    >
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mb: 0.35 }}>
                        <Typography variant="caption" sx={{ fontWeight: 600 }}>
                          {fmtDate(item.sentAt || item.createdAt)}
                        </Typography>
                        <Chip
                          label={chip.label}
                          color={chip.color}
                          size="small"
                          variant="outlined"
                          sx={{ height: 18, fontSize: '0.65rem' }}
                        />
                      </Box>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                        {cleanPhone ? formatPhoneNumber(cleanPhone) : '—'}
                        {item.accountNumber ? ` • ${item.accountNumber}` : ''}
                      </Typography>
                      {(item.errorMessage || item.message) && (
                        <Typography
                          variant="caption"
                          color={item.status === 'failed' ? 'error.main' : 'text.secondary'}
                          sx={{
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                            mt: 0.25
                          }}
                        >
                          {item.errorMessage || item.message}
                        </Typography>
                      )}
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Stack>
        )}
      </Popover>
    </>
  );
};
