import React, { useEffect, useState } from 'react';
import {
  Alert,
  AlertTitle,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  MenuItem,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import { Block as BlockIcon, CheckCircleOutlined as EligibleIcon, GavelOutlined as GavelIcon } from '@mui/icons-material';
import dayjs from 'dayjs';
import { toast } from 'react-toastify';
import AbonentLookupPicker from 'views/yurist/shared/AbonentLookupPicker';
import {
  AbonentLookupItem,
  COURT_STATUS_META,
  CourtCooldownCheck,
  MONO_FONT,
  TargetItem,
  checkCourtSessionCooldownApi,
  createCourtSessionApi,
  listAdminAssignedTargets
} from 'services/courtPostalTarget.service';

interface CreateCourtSessionModalProps {
  open: boolean;
  initialParams?: {
    abonentId?: string;
    accountNumber?: string;
    debtAmount?: string;
    targetId?: string;
  };
  onClose: () => void;
  onCreated: () => void;
}

export default function CreateCourtSessionModal({ open, initialParams, onClose, onCreated }: CreateCourtSessionModalProps) {
  const [selectedAbonent, setSelectedAbonent] = useState<AbonentLookupItem | null>(null);
  const [abonentId, setAbonentId] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [debtAmountAtFiling, setDebtAmountAtFiling] = useState('');
  const [targetId, setTargetId] = useState('');
  const [notes, setNotes] = useState('');

  const [availableTargets, setAvailableTargets] = useState<TargetItem[]>([]);
  const [cooldown, setCooldown] = useState<CourtCooldownCheck | null>(null);
  const [checkingCooldown, setCheckingCooldown] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setSelectedAbonent(null);
      setAbonentId(initialParams?.abonentId || '');
      setAccountNumber(initialParams?.accountNumber || '');
      setDebtAmountAtFiling(initialParams?.debtAmount || '');
      setTargetId(initialParams?.targetId || '');
      setNotes('');
      setCooldown(null);
      setApiError(null);
    }
  }, [open, initialParams]);

  // Abonent ID o'zgarganda avtomatik 90 kunlik cooldown tekshiruvi + abonentga tegishli targetlarni olish
  useEffect(() => {
    if (!open) return undefined;
    const parsedId = Number(abonentId);
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      setCooldown(null);
      setAvailableTargets([]);
      return undefined;
    }

    let active = true;
    const timer = setTimeout(async () => {
      setCheckingCooldown(true);
      setApiError(null);
      try {
        const res = await checkCourtSessionCooldownApi(parsedId);
        if (active) {
          setCooldown(res);
        }
      } catch (err: any) {
        if (active) {
          setCooldown(null);
          setApiError(err?.response?.data?.message || '90 kunlik cheklovni tekshirishda xatolik');
        }
      } finally {
        if (active) setCheckingCooldown(false);
      }
    }, 260);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [abonentId, open]);

  useEffect(() => {
    if (!open || !accountNumber.trim()) {
      setAvailableTargets([]);
      return undefined;
    }
    let active = true;
    listAdminAssignedTargets({ accountNumber: accountNumber.trim(), limit: 10 })
      .then((res) => {
        if (active) {
          setAvailableTargets(res.data || []);
        }
      })
      .catch(() => {
        if (active) setAvailableTargets([]);
      });
    return () => {
      active = false;
    };
  }, [accountNumber, open]);

  const handleAbonentSelect = (item: AbonentLookupItem | null) => {
    setSelectedAbonent(item);
    if (item) {
      setAbonentId(String(item.abonentId));
      setAccountNumber(item.accountNumber);
      if (item.debtAmount !== undefined) {
        setDebtAmountAtFiling(String(Math.round(item.debtAmount)));
      }
    }
  };

  const isCooldownBlocked = cooldown !== null && !cooldown.allowed;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isCooldownBlocked) return;

    const parsedAbonentId = Number(abonentId);
    const parsedDebt = Number(debtAmountAtFiling);
    if (!Number.isInteger(parsedAbonentId) || parsedAbonentId <= 0 || !accountNumber.trim()) {
      toast.warn('Abonent ID va hisob raqamini kiriting');
      return;
    }
    if (!Number.isFinite(parsedDebt) || parsedDebt < 0) {
      toast.warn('Sudga berish vaqtidagi qarzdorlik summasini to‘g‘ri kiriting');
      return;
    }

    setSubmitting(true);
    setApiError(null);
    try {
      await createCourtSessionApi({
        abonentId: parsedAbonentId,
        accountNumber: accountNumber.trim(),
        debtAmountAtFiling: parsedDebt,
        targetId: targetId || undefined,
        notes: notes.trim() || undefined
      });
      toast.success('Yangi sud sessiyasi muvaffaqiyatli ochildi');
      onCreated();
      onClose();
    } catch (err: any) {
      const status = err?.response?.status;
      const issues = err?.response?.data?.issues;
      const msg = err?.response?.data?.message || err?.message || 'Sessiya yaratishda xatolik';
      setApiError(msg);
      if (status === 409 && issues) {
        setCooldown({
          allowed: false,
          cooldownDays: issues.cooldownDays || 90,
          lastSessionId: issues.lastSessionId,
          lastSessionStatus: issues.lastSessionStatus,
          lastSessionCreatedAt: issues.lastSessionCreatedAt,
          nextAllowedAt: issues.nextAllowedAt,
          remainingDays: issues.remainingDays
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={submitting ? undefined : onClose} maxWidth="sm" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ fontWeight: 700 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <GavelIcon color="primary" />
            <span>Yangi sud sessiyasini ochish (Pilot / Manual)</span>
          </Stack>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.25}>
            <AbonentLookupPicker value={selectedAbonent} onSelect={handleAbonentSelect} />

            {/* 90 kunlik blokirovka holati banneri */}
            {checkingCooldown && (
              <Alert severity="info" icon={<CircularProgress size={18} />}>
                90 kunlik cheklov holati tekshirilmoqda...
              </Alert>
            )}

            {!checkingCooldown && cooldown && cooldown.allowed && (
              <Alert severity="success" icon={<EligibleIcon fontSize="inherit" />}>
                <AlertTitle sx={{ fontWeight: 700, mb: 0.25 }}>90 kunlik cheklov mavjud emas</AlertTitle>
                Ushbu abonent bo‘yicha yangi sud sessiyasi ochish mumkin.
                {cooldown.lastSessionCreatedAt && (
                  <Typography variant="caption" sx={{ display: 'block', mt: 0.3, fontFamily: MONO_FONT }}>
                    Oxirgi sessiya: {dayjs(cooldown.lastSessionCreatedAt).format('DD.MM.YYYY')}
                  </Typography>
                )}
              </Alert>
            )}

            {!checkingCooldown && isCooldownBlocked && (
              <Alert severity="error" icon={<BlockIcon fontSize="inherit" />}>
                <AlertTitle sx={{ fontWeight: 700 }}>90 kunlik rasmiy cheklov aktiv — sessiya ochib bo‘lmaydi</AlertTitle>
                <Typography variant="body2">
                  Ushbu abonent bo‘yicha oxirgi 3 oy ichida sud sessiyasi ochilgan (holati:{' '}
                  <strong>{cooldown.lastSessionStatus ? COURT_STATUS_META[cooldown.lastSessionStatus]?.label : 'Faol'}</strong>
                  ).
                </Typography>
                <Typography variant="body2" sx={{ mt: 0.75, fontFamily: MONO_FONT, fontWeight: 700 }}>
                  Qayta topshirish mumkin bo‘lgan sana: {cooldown.nextAllowedAt ? dayjs(cooldown.nextAllowedAt).format('DD.MM.YYYY') : '—'}{' '}
                  ({cooldown.remainingDays ?? '?'} kun qoldi)
                </Typography>
                <Typography variant="caption" sx={{ display: 'block', mt: 0.5 }}>
                  Istisno: agar avvalgi sessiya xatolik bilan ochilgan bo‘lsa, uni CANCELLED holatiga o‘tkazgach cheklov bekor bo‘ladi.
                </Typography>
              </Alert>
            )}

            {apiError && !isCooldownBlocked && <Alert severity="error">{apiError}</Alert>}

            <Divider sx={{ my: 0.5 }}>
              <Typography variant="caption" color="text.secondary">
                Sessiya ma’lumotlari
              </Typography>
            </Divider>

            <Grid container spacing={1.5}>
              <Grid size={{ xs: 12, sm: 5 }}>
                <TextField
                  fullWidth
                  required
                  size="small"
                  label="Abonent ID"
                  type="number"
                  value={abonentId}
                  onChange={(e) => setAbonentId(e.target.value)}
                  slotProps={{ input: { sx: { fontFamily: MONO_FONT } } }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 7 }}>
                <TextField
                  fullWidth
                  required
                  size="small"
                  label="Shaxsiy hisob raqami"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  slotProps={{ input: { sx: { fontFamily: MONO_FONT } } }}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  required
                  size="small"
                  type="number"
                  label="Sudga berish paytidagi qarzdorlik snapshot’i (so‘m)"
                  value={debtAmountAtFiling}
                  onChange={(e) => setDebtAmountAtFiling(e.target.value)}
                  slotProps={{ input: { sx: { fontFamily: MONO_FONT } } }}
                />
              </Grid>
            </Grid>

            <TextField
              select
              fullWidth
              size="small"
              label="Dalolatnoma topshirig‘ini (Target) bog‘lash (ixtiyoriy)"
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              helperText="Abonent bo‘yicha ADMIN_ASSIGNED topshiriq mavjud bo‘lsa, shu yerda bog‘lanadi"
            >
              <MenuItem value="">— Target bog‘lamasdan ochish —</MenuItem>
              {availableTargets.map((t) => (
                <MenuItem key={t._id} value={t._id}>
                  {t.accountNumber} — {t.verificationStatus} ({dayjs(t.createdAt).format('DD.MM.YYYY')})
                </MenuItem>
              ))}
              {targetId && !availableTargets.some((t) => t._id === targetId) && (
                <MenuItem value={targetId}>Tanlangan Target: {targetId}</MenuItem>
              )}
            </TextField>

            <TextField
              fullWidth
              multiline
              minRows={2}
              size="small"
              label="Izoh (notes)"
              placeholder="Masalan: Elektr hisob raqami aniqlanmagan yuqori qarzdor (10 talik pilot)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={submitting} color="inherit">
            Bekor qilish
          </Button>
          <Button type="submit" variant="contained" disabled={submitting || checkingCooldown || isCooldownBlocked}>
            {submitting ? 'Ochilmoqda...' : 'Sud sessiyasini ochish'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
