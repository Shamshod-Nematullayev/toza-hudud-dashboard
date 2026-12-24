import React, { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Grid,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
  alpha,
  useTheme
} from '@mui/material';
import {
  CloudUploadOutlined as UploadIcon,
  Link as LinkIcon,
  LocalPostOfficeOutlined as MailIcon,
  SaveOutlined as SaveIcon
} from '@mui/icons-material';
import dayjs from 'dayjs';
import { toast } from 'react-toastify';
import AbonentLookupPicker from 'views/yurist/shared/AbonentLookupPicker';
import {
  AbonentLookupItem,
  COURT_STATUS_META,
  CourtSessionItem,
  MONO_FONT,
  POSTAL_CATEGORIES,
  POSTAL_CATEGORY_LABELS,
  POSTAL_CHANNELS,
  POSTAL_CHANNEL_LABELS,
  POSTAL_STATUSES,
  POSTAL_STATUS_META,
  PostalCategory,
  PostalChannel,
  PostalDispatchItem,
  PostalStatus,
  createPostalDispatchApi,
  formatUzs,
  listCourtSessionsApi,
  updateCourtSessionStatusApi,
  updatePostalDispatchApi,
  uploadEvidenceFile
} from 'services/courtPostalTarget.service';

// ─── 1. Yangi pochta jo'natmasi yaratish (+ CourtSession bog'lash) ──────────
interface CreatePostalDispatchModalProps {
  open: boolean;
  initialSessionParams?: {
    sessionId?: string;
    abonentId?: string;
    accountNumber?: string;
  };
  onClose: () => void;
  onCreated: () => void;
}

export function CreatePostalDispatchModal({ open, initialSessionParams, onClose, onCreated }: CreatePostalDispatchModalProps) {
  const theme = useTheme();
  const [selectedAbonent, setSelectedAbonent] = useState<AbonentLookupItem | null>(null);
  const [abonentId, setAbonentId] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientAddress, setRecipientAddress] = useState('');
  const [channel, setChannel] = useState<PostalChannel>('TRADITIONAL');
  const [category, setCategory] = useState<PostalCategory>('DEBT_WARNING');
  const [letterNumber, setLetterNumber] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [hybridExternalId, setHybridExternalId] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [documentUrl, setDocumentUrl] = useState('');

  // DEBT_WARNING uchun CourtSession bog'lash
  const [candidateSessions, setCandidateSessions] = useState<CourtSessionItem[]>([]);
  const [linkedSessionId, setLinkedSessionId] = useState('');
  const [advanceToWarningSent, setAdvanceToWarningSent] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSelectedAbonent(null);
    setAbonentId(initialSessionParams?.abonentId || '');
    setAccountNumber(initialSessionParams?.accountNumber || '');
    setRecipientName('');
    setRecipientAddress('');
    setChannel('TRADITIONAL');
    setCategory('DEBT_WARNING');
    setLetterNumber(`WARN-${dayjs().format('YYYYMMDD')}-${String(Math.floor(100 + Math.random() * 900))}`);
    setTrackingNumber('');
    setHybridExternalId('');
    setDocFile(null);
    setDocumentUrl('');
    setLinkedSessionId(initialSessionParams?.sessionId || '');
    setAdvanceToWarningSent(true);
  }, [open, initialSessionParams]);

  useEffect(() => {
    if (!open || category !== 'DEBT_WARNING') {
      setCandidateSessions([]);
      return undefined;
    }

    let active = true;
    const query: Record<string, any> = { limit: 25 };
    if (accountNumber.trim()) {
      query.accountNumber = accountNumber.trim();
    } else if (abonentId.trim() && Number.isFinite(Number(abonentId))) {
      query.abonentId = Number(abonentId);
    }

    listCourtSessionsApi(query)
      .then((res) => {
        if (!active) return;
        const openOnes = (res.data || []).filter((s) => !['COMPLETED', 'CANCELLED'].includes(s.status));
        setCandidateSessions(openOnes);
        if (!linkedSessionId && openOnes.length === 1 && (accountNumber.trim() || abonentId.trim())) {
          setLinkedSessionId(openOnes[0]._id);
        }
      })
      .catch(() => {
        if (active) setCandidateSessions([]);
      });

    return () => {
      active = false;
    };
  }, [open, category, accountNumber, abonentId, linkedSessionId]);

  const handleAbonentSelect = (item: AbonentLookupItem | null) => {
    setSelectedAbonent(item);
    if (item) {
      setAbonentId(String(item.abonentId));
      setAccountNumber(item.accountNumber);
      if (item.fullName) setRecipientName(item.fullName);
      if (item.address || item.mahallaName) setRecipientAddress(item.address || item.mahallaName || '');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientName.trim() || !recipientAddress.trim() || !letterNumber.trim()) {
      toast.warn('Qabul qiluvchi F.I.Sh., manzil va xat raqami majburiy');
      return;
    }

    setSubmitting(true);
    try {
      let resolvedDocUrl = documentUrl.trim();
      if (docFile) {
        resolvedDocUrl = await uploadEvidenceFile(docFile);
      }

      const createdRes = await createPostalDispatchApi({
        abonentId: abonentId.trim() ? Number(abonentId) : undefined,
        accountNumber: accountNumber.trim() || undefined,
        recipientName: recipientName.trim(),
        recipientAddress: recipientAddress.trim(),
        channel,
        category,
        letterNumber: letterNumber.trim(),
        trackingNumber: trackingNumber.trim() || undefined,
        hybridExternalId: channel === 'HYBRID' && hybridExternalId.trim() ? hybridExternalId.trim() : undefined,
        documentUrl: resolvedDocUrl || undefined
      });

      const createdDispatch: PostalDispatchItem | undefined = createdRes?.data;

      if (category === 'DEBT_WARNING' && linkedSessionId && createdDispatch?._id) {
        const targetSession = candidateSessions.find((s) => s._id === linkedSessionId);
        const nextStatus = advanceToWarningSent ? 'WARNING_SENT' : targetSession?.status || 'WARNING_SENT';
        try {
          await updateCourtSessionStatusApi(linkedSessionId, {
            status: nextStatus,
            warningDispatchId: createdDispatch._id
          });
          toast.success('Pochta jo‘natmasi yaratildi va Sud sessiyasiga bog‘landi');
        } catch (linkErr: any) {
          toast.warn(
            linkErr?.response?.data?.message ||
              'Pochta yaratildi, ammo sud sessiyasiga bog‘lashda xatolik bo‘ldi — ro‘yxatdan qayta bog‘lashingiz mumkin'
          );
        }
      } else {
        toast.success('Yangi pochta jo‘natmasi yaratildi');
      }

      onCreated();
      onClose();
    } catch (err: any) {
      if (!err?.response) {
        toast.error(err?.message || 'Faylni yuklashda xatolik');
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
            <MailIcon color="primary" />
            <span>Yangi pochta jo‘natmasini ro‘yxatga olish</span>
          </Stack>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <AbonentLookupPicker
              value={selectedAbonent}
              onSelect={handleAbonentSelect}
              endpoint="/postal-dispatches/abonent-lookup"
              label="Abonentni tanlash (ixtiyoriy — sud / ogohlantirish xatlari uchun)"
              helperText="Umumiy xat va tashqi shartnomalar uchun bo‘sh qoldirib, quyida qabul qiluvchini yozishingiz mumkin"
            />

            <Grid container spacing={1.5}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Jo‘natma kategoriyasi"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as PostalCategory)}
                >
                  {POSTAL_CATEGORIES.map((cat) => (
                    <MenuItem key={cat} value={cat}>
                      {POSTAL_CATEGORY_LABELS[cat]}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Yuborish kanali"
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as PostalChannel)}
                >
                  {POSTAL_CHANNELS.map((ch) => (
                    <MenuItem key={ch} value={ch}>
                      {POSTAL_CHANNEL_LABELS[ch]}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  required
                  size="small"
                  label="Xat tartib raqami (letterNumber)"
                  value={letterNumber}
                  onChange={(e) => setLetterNumber(e.target.value)}
                  slotProps={{ input: { sx: { fontFamily: MONO_FONT } } }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Pochta shtrix / treking raqami"
                  placeholder="Masalan: RZ123456789UZ"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  slotProps={{ input: { sx: { fontFamily: MONO_FONT } } }}
                />
              </Grid>

              {channel === 'HYBRID' && (
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Gibrid pochta tashqi ID (hybridExternalId — ixtiyoriy)"
                    value={hybridExternalId}
                    onChange={(e) => setHybridExternalId(e.target.value)}
                    slotProps={{ input: { sx: { fontFamily: MONO_FONT } } }}
                  />
                </Grid>
              )}

              <Grid size={{ xs: 12, sm: 5 }}>
                <TextField
                  fullWidth
                  size="small"
                  type="number"
                  label="Abonent ID (ixtiyoriy)"
                  value={abonentId}
                  onChange={(e) => setAbonentId(e.target.value)}
                  slotProps={{ input: { sx: { fontFamily: MONO_FONT } } }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 7 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Shaxsiy hisob raqami (ixtiyoriy)"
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
                  label="Qabul qiluvchi F.I.Sh. yoki tashkilot nomi"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  required
                  multiline
                  minRows={2}
                  size="small"
                  label="Qabul qiluvchi manzili (recipientAddress)"
                  value={recipientAddress}
                  onChange={(e) => setRecipientAddress(e.target.value)}
                />
              </Grid>
            </Grid>

            <Grid container spacing={1.25} sx={{ alignItems: 'center' }}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Button component="label" variant="outlined" startIcon={<UploadIcon />} fullWidth sx={{ height: 40 }}>
                  <Typography variant="caption" noWrap>
                    {docFile ? docFile.name : 'Xat PDF nusxasini yuklash'}
                  </Typography>
                  <input type="file" hidden accept="application/pdf,image/*" onChange={(e) => setDocFile(e.target.files?.[0] || null)} />
                </Button>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Yoki xat fayli URL (documentUrl)"
                  value={documentUrl}
                  onChange={(e) => setDocumentUrl(e.target.value)}
                />
              </Grid>
            </Grid>

            {category === 'DEBT_WARNING' && (
              <Paper
                variant="outlined"
                sx={{
                  p: 1.75,
                  borderRadius: 2,
                  bgcolor: alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.08 : 0.03)
                }}
              >
                <Stack spacing={1.25}>
                  <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                    <LinkIcon fontSize="small" color="primary" />
                    <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                      Sud sessiyasiga (CourtSession) bog‘lash
                    </Typography>
                  </Stack>

                  <TextField
                    select
                    fullWidth
                    size="small"
                    label="Tegishli sud sessiyasini tanlang (ixtiyoriy)"
                    value={linkedSessionId}
                    onChange={(e) => setLinkedSessionId(e.target.value)}
                  >
                    <MenuItem value="">— Hozircha bog‘lamaslik —</MenuItem>
                    {candidateSessions.map((s) => (
                      <MenuItem key={s._id} value={s._id}>
                        {s.accountNumber} · {COURT_STATUS_META[s.status]?.label || s.status} · {formatUzs(s.debtAmountAtFiling)}
                      </MenuItem>
                    ))}
                    {linkedSessionId && !candidateSessions.some((s) => s._id === linkedSessionId) && (
                      <MenuItem value={linkedSessionId}>Tanlangan sessiya: {linkedSessionId}</MenuItem>
                    )}
                  </TextField>

                  {linkedSessionId && (
                    <FormControlLabel
                      control={
                        <Checkbox size="small" checked={advanceToWarningSent} onChange={(e) => setAdvanceToWarningSent(e.target.checked)} />
                      }
                      label={
                        <Typography variant="caption">
                          Sud sessiyasi statusini avtomatik <strong>WARNING_SENT</strong> (Ogohlantirish yuborilgan) ga o‘tkazish
                        </Typography>
                      }
                    />
                  )}
                </Stack>
              </Paper>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={submitting} color="inherit">
            Bekor qilish
          </Button>
          <Button type="submit" variant="contained" disabled={submitting}>
            {submitting ? 'Saqlanmoqda...' : 'Jo‘natmani yaratish'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

// ─── 2. Status va yetkazilganlik chekini yangilash modali ───────────────────
interface UpdatePostalDispatchModalProps {
  dispatch: PostalDispatchItem | null;
  onClose: () => void;
  onUpdated: () => void;
}

export function UpdatePostalDispatchModal({ dispatch, onClose, onUpdated }: UpdatePostalDispatchModalProps) {
  const [status, setStatus] = useState<PostalStatus>('DRAFT');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [sentAt, setSentAt] = useState('');
  const [deliveredAt, setDeliveredAt] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [deliveryReceiptUrl, setDeliveryReceiptUrl] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [documentUrl, setDocumentUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!dispatch) return;
    setStatus(dispatch.status);
    setTrackingNumber(dispatch.trackingNumber || '');
    setSentAt(dispatch.sentAt ? dayjs(dispatch.sentAt).format('YYYY-MM-DD') : '');
    setDeliveredAt(dispatch.deliveredAt ? dayjs(dispatch.deliveredAt).format('YYYY-MM-DD') : '');
    setReceiptFile(null);
    setDeliveryReceiptUrl(dispatch.deliveryReceiptUrl || '');
    setDocFile(null);
    setDocumentUrl(dispatch.documentUrl || '');
  }, [dispatch]);

  if (!dispatch) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      let resolvedReceiptUrl = deliveryReceiptUrl.trim();
      if (receiptFile) {
        resolvedReceiptUrl = await uploadEvidenceFile(receiptFile);
      }

      let resolvedDocUrl = documentUrl.trim();
      if (docFile) {
        resolvedDocUrl = await uploadEvidenceFile(docFile);
      }

      await updatePostalDispatchApi(dispatch._id, {
        status,
        trackingNumber: trackingNumber.trim(),
        ...(resolvedDocUrl && { documentUrl: resolvedDocUrl }),
        ...(resolvedReceiptUrl && { deliveryReceiptUrl: resolvedReceiptUrl }),
        ...(sentAt && { sentAt: new Date(sentAt).toISOString() }),
        ...(deliveredAt && { deliveredAt: new Date(deliveredAt).toISOString() })
      });

      toast.success('Pochta jo‘natmasi va chek ma’lumotlari yangilandi');
      onUpdated();
      onClose();
    } catch (err: any) {
      if (!err?.response) {
        toast.error(err?.message || 'Faylni yuklashda xatolik');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={Boolean(dispatch)} onClose={submitting ? undefined : onClose} maxWidth="sm" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ fontWeight: 700 }}>Jo‘natma holati va yetkazilganlik chekini yangilash ({dispatch.letterNumber})</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Grid container spacing={1.5}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Jo‘natma statusi"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as PostalStatus)}
                >
                  {POSTAL_STATUSES.map((st) => (
                    <MenuItem key={st} value={st}>
                      {POSTAL_STATUS_META[st].label}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Treking / shtrix raqami"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  slotProps={{ input: { sx: { fontFamily: MONO_FONT } } }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  type="date"
                  label="Yuborilgan sana (sentAt)"
                  value={sentAt}
                  onChange={(e) => setSentAt(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  type="date"
                  label="Yetkazilgan sana (deliveredAt)"
                  value={deliveredAt}
                  onChange={(e) => setDeliveredAt(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Grid>
            </Grid>

            <Divider>
              <Typography variant="caption" color="text.secondary">
                Yetkazilganlik cheki va xat fayli
              </Typography>
            </Divider>

            <Box>
              <Button component="label" variant="outlined" color="success" startIcon={<UploadIcon />} fullWidth sx={{ mb: 1 }}>
                {receiptFile ? `Chek: ${receiptFile.name}` : 'Pochta yetkazilganlik chekini yuklash (PDF / Rasm)'}
                <input type="file" hidden accept="application/pdf,image/*" onChange={(e) => setReceiptFile(e.target.files?.[0] || null)} />
              </Button>
              <TextField
                fullWidth
                size="small"
                label="Yetkazilganlik cheki havolasi (deliveryReceiptUrl)"
                value={deliveryReceiptUrl}
                onChange={(e) => setDeliveryReceiptUrl(e.target.value)}
              />
            </Box>

            <Box>
              <Button component="label" variant="outlined" startIcon={<UploadIcon />} fullWidth sx={{ mb: 1 }}>
                {docFile ? `Xat fayli: ${docFile.name}` : 'Xat hujjati faylini yangilash (ixtiyoriy)'}
                <input type="file" hidden accept="application/pdf,image/*" onChange={(e) => setDocFile(e.target.files?.[0] || null)} />
              </Button>
              <TextField
                fullWidth
                size="small"
                label="Xat hujjati havolasi (documentUrl)"
                value={documentUrl}
                onChange={(e) => setDocumentUrl(e.target.value)}
              />
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={submitting} color="inherit">
            Bekor qilish
          </Button>
          <Button type="submit" variant="contained" startIcon={<SaveIcon />} disabled={submitting}>
            {submitting ? 'Saqlanmoqda...' : 'Saqlash'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

// ─── 3. Mavjud DEBT_WARNING jo'natmasini CourtSession bilan bog'lash modali ─
interface LinkDispatchToCourtModalProps {
  dispatch: PostalDispatchItem | null;
  onClose: () => void;
  onLinked: () => void;
}

export function LinkDispatchToCourtModal({ dispatch, onClose, onLinked }: LinkDispatchToCourtModalProps) {
  const [sessions, setSessions] = useState<CourtSessionItem[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [moveToWarningSent, setMoveToWarningSent] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!dispatch) return;
    setSelectedSessionId('');
    setMoveToWarningSent(true);
    setErrorMsg(null);

    const params: Record<string, any> = { limit: 30 };
    if (dispatch.accountNumber) params.accountNumber = dispatch.accountNumber;
    else if (dispatch.abonentId) params.abonentId = dispatch.abonentId;

    listCourtSessionsApi(params)
      .then((res) => {
        const activeOnes = (res.data || []).filter((s) => !['COMPLETED', 'CANCELLED'].includes(s.status));
        setSessions(activeOnes);
        if (activeOnes.length === 1) {
          setSelectedSessionId(activeOnes[0]._id);
        }
      })
      .catch(() => setSessions([]));
  }, [dispatch]);

  if (!dispatch) return null;

  const handleLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSessionId) {
      toast.warn('Sud sessiyasini tanlang');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const target = sessions.find((s) => s._id === selectedSessionId);
      const nextStatus = moveToWarningSent ? 'WARNING_SENT' : target?.status || 'WARNING_SENT';
      await updateCourtSessionStatusApi(selectedSessionId, {
        status: nextStatus,
        warningDispatchId: dispatch._id
      });
      toast.success(`Xat (${dispatch.letterNumber}) sud sessiyasiga muvaffaqiyatli bog‘landi`);
      onLinked();
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Bog‘lashda xatolik yuz berdi');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={Boolean(dispatch)} onClose={submitting ? undefined : onClose} maxWidth="sm" fullWidth>
      <form onSubmit={handleLink}>
        <DialogTitle sx={{ fontWeight: 700 }}>Ogohlantirish xatini Sud sessiyasiga bog‘lash ({dispatch.letterNumber})</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            {errorMsg && <Alert severity="error">{errorMsg}</Alert>}

            {sessions.length === 0 ? (
              <Alert severity="info">
                Ushbu hisob raqami ({dispatch.accountNumber || 'ko‘rsatilmagan'}) bo‘yicha ochiq sud sessiyasi topilmadi. Avval Sud
                sessiyalari bo‘limida yangi sessiya oching.
              </Alert>
            ) : (
              <>
                <TextField
                  select
                  fullWidth
                  required
                  size="small"
                  label="Sud sessiyasini tanlang"
                  value={selectedSessionId}
                  onChange={(e) => setSelectedSessionId(e.target.value)}
                >
                  {sessions.map((s) => (
                    <MenuItem key={s._id} value={s._id}>
                      {s.accountNumber} · {COURT_STATUS_META[s.status]?.label || s.status} · {formatUzs(s.debtAmountAtFiling)}
                    </MenuItem>
                  ))}
                </TextField>

                <FormControlLabel
                  control={<Checkbox checked={moveToWarningSent} onChange={(e) => setMoveToWarningSent(e.target.checked)} size="small" />}
                  label={
                    <Typography variant="body2">
                      Sessiya statusini <strong>WARNING_SENT</strong> holatiga o‘tkazish
                    </Typography>
                  }
                />
              </>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={submitting} color="inherit">
            Yopish
          </Button>
          <Button
            type="submit"
            variant="contained"
            startIcon={<LinkIcon />}
            disabled={submitting || sessions.length === 0 || !selectedSessionId}
          >
            {submitting ? 'Bog‘lanmoqda...' : 'Bog‘lash'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
