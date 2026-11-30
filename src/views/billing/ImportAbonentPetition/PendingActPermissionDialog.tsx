import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Stack,
  Typography
} from '@mui/material';
import { useState } from 'react';
import api from 'utils/api';
import { toast } from 'react-toastify';
import { CheckCircleOutlined, BlockOutlined } from '@mui/icons-material';

export interface PendingActModalInfo {
  pendingActId: string;
  accountNumber?: string;
  documentType?: string;
  actAmount?: number;
  isMuzlatish?: boolean;
}

interface PendingActPermissionDialogProps {
  open: boolean;
  actInfo: PendingActModalInfo | null;
  onClose: () => void;
  onDone: () => void;
}

export function PendingActPermissionDialog({
  open,
  actInfo,
  onClose,
  onDone
}: PendingActPermissionDialogProps) {
  const [loading, setLoading] = useState(false);

  if (!actInfo) return null;

  const handleDecision = async (enabled: boolean) => {
    if (!actInfo.pendingActId) {
      onClose();
      onDone();
      return;
    }

    setLoading(true);
    try {
      await api.put(`/pending-acts/${actInfo.pendingActId}`, {
        autoAdjustEnabled: enabled
      });

      if (enabled) {
        toast.success("Auto-adjust yoqildi (keyingi oyda kiritilsa avtomatik qo'shiladi)");
      } else {
        toast.info("Auto-adjust o'chirildi (akt summasi o'zgarmasdan kiritiladi)");
      }
      onClose();
      onDone();
    } catch (err: any) {
      console.error('Pending akt yangilashda xatolik:', err);
      toast.error(err.response?.data?.message || "Holatni saqlashda xatolik yuz berdi");
    } finally {
      setLoading(false);
    }
  };

  const formattedAmount = Number(actInfo.actAmount || 0).toLocaleString('uz-UZ');

  return (
    <Dialog open={open} onClose={() => !loading && onClose()} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ fontWeight: 600, pb: 1, color: 'text.primary' }}>
        Kutilayotgan akt (Pending Act)
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          <Alert severity="warning" sx={{ fontSize: '0.92rem' }}>
            TozaMakon tizimida akt ruxsati hozirda yopiq bo‘lganligi sababli ushbu akt <strong>kutilayotgan aktlar (Pending)</strong> ro‘yxatiga qo‘shildi.
          </Alert>

          <Box
            sx={{
              p: 2,
              borderRadius: 2,
              bgcolor: 'background.default',
              border: '1px solid',
              borderColor: 'divider',
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: 1.5
            }}
          >
            {actInfo.accountNumber && (
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Hisob raqam:
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {actInfo.accountNumber}
                </Typography>
              </Box>
            )}
            {actInfo.documentType && (
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Akt turi:
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {actInfo.documentType === 'gps' && actInfo.isMuzlatish ? 'GPS (Muzlatilgan)' : actInfo.documentType}
                </Typography>
              </Box>
            )}
            <Box>
              <Typography variant="caption" color="text.secondary">
                Dastlabki akt summasi:
              </Typography>
              <Typography variant="body2" fontWeight={600} color="primary.main">
                {formattedAmount} so‘m
              </Typography>
            </Box>
          </Box>

          <Divider />

          <Box>
            <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 0.5 }}>
              Keyingi oyda kiritilsa agar Auto-adjust qo‘shilsinmi?
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Eslatma: Agar TozaMakon ruxsati <strong>shu oyning o‘zida</strong> ochilib kiritilsa, Auto-adjust qilinmaydi. Ushbu parametr faqat akt kelgusi oylarga surilib kiritilganda qo‘shimcha oylar uchun avtomatik qayta hisoblashni belgilaydi.
            </Typography>
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
        <Button
          onClick={() => handleDecision(false)}
          disabled={loading}
          variant="outlined"
          color="inherit"
          startIcon={<BlockOutlined />}
        >
          Yo‘q, qo‘shilmasin
        </Button>
        <Button
          onClick={() => handleDecision(true)}
          disabled={loading}
          variant="contained"
          color="primary"
          startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <CheckCircleOutlined />}
        >
          Ha, qo‘shilsin (Auto-adjust)
        </Button>
      </DialogActions>
    </Dialog>
  );
}
