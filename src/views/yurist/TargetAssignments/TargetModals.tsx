import React, { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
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
  CheckCircleOutlined as VerifyIcon,
  CloudUploadOutlined as UploadIcon,
  PictureAsPdfOutlined as PdfIcon,
  QrCodeScanner as QrIcon
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import AbonentLookupPicker from 'views/yurist/shared/AbonentLookupPicker';
import {
  AbonentLookupItem,
  InspectorAssigneeOption,
  MONO_FONT,
  TargetItem,
  createAdminAssignedTargetApi,
  downloadTargetActPdf,
  extractQrFromFile,
  uploadEvidenceFile,
  verifyTargetActApi,
  verifyTargetByQrApi
} from 'services/courtPostalTarget.service';

// ─── 1. Admin topshirig'i yaratish modali ───────────────────────────────────
interface CreateAdminTargetModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  inspectors: InspectorAssigneeOption[];
}

export function CreateAdminTargetModal({ open, onClose, onSuccess, inspectors }: CreateAdminTargetModalProps) {
  const [selectedAbonent, setSelectedAbonent] = useState<AbonentLookupItem | null>(null);
  const [abonentId, setAbonentId] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [fullName, setFullName] = useState('');
  const [mahallaName, setMahallaName] = useState('');
  const [debtAmount, setDebtAmount] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const DEFAULT_TASK_NOTE =
    "Abonentning shu mahallada yashashi, ikkilamchi yoki boshqa hisob raqami yo'qligi va to'lov qilish so'ralganda bosh tortganligini dalolatnoma bilan tasdiqlang";
  const [taskNote, setTaskNote] = useState(DEFAULT_TASK_NOTE);
  const [autoDownloadPdf, setAutoDownloadPdf] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      setSelectedAbonent(null);
      setAbonentId('');
      setAccountNumber('');
      setFullName('');
      setMahallaName('');
      setDebtAmount('');
      setAssignedTo('');
      setTaskNote(DEFAULT_TASK_NOTE);
    }
  }, [open]);

  const handleAbonentSelect = (item: AbonentLookupItem | null) => {
    setSelectedAbonent(item);
    if (item) {
      setAbonentId(String(item.abonentId));
      setAccountNumber(item.accountNumber);
      setFullName(item.fullName || '');
      setMahallaName(item.mahallaName || '');
      setDebtAmount(item.debtAmount !== undefined ? String(Math.round(item.debtAmount)) : '');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedId = Number(abonentId);
    if (!Number.isFinite(parsedId) || parsedId <= 0 || !accountNumber.trim()) {
      toast.warn('Abonentni tanlang yoki ID va hisob raqamini kiriting');
      return;
    }

    setSubmitting(true);
    try {
      const selectedInspector = inspectors.find((ins) => ins._id === assignedTo);
      const res = await createAdminAssignedTargetApi({
        abonentId: parsedId,
        accountNumber: accountNumber.trim(),
        fullName: fullName.trim() || undefined,
        mahallaName: mahallaName.trim() || undefined,
        debtAmount: debtAmount !== '' ? Number(debtAmount) : undefined,
        assignedTo: assignedTo || undefined,
        inspectorName: selectedInspector?.name,
        taskNote: taskNote.trim() || undefined
      });

      toast.success('Admin topshirig‘i yaratildi');
      const createdId = res?.data?._id;
      if (autoDownloadPdf && createdId) {
        await downloadTargetActPdf(String(createdId), accountNumber.trim());
      }
      onSuccess();
      onClose();
    } catch {
      // Xatolik api interceptor tomonidan ko'rsatiladi
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={submitting ? undefined : onClose} maxWidth="sm" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ fontWeight: 700 }}>Nazoratchiga dalolatnoma topshirig‘i biriktirish</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.25}>
            <AbonentLookupPicker value={selectedAbonent} onSelect={handleAbonentSelect} />

            <Divider sx={{ my: 0.5 }}>
              <Typography variant="caption" color="text.secondary">
                Abonent tafsilotlari (qo‘lda tahrirlash mumkin)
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
              <Grid size={{ xs: 12, sm: 7 }}>
                <TextField fullWidth size="small" label="Abonent F.I.Sh." value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </Grid>
              <Grid size={{ xs: 12, sm: 5 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Joriy qarzdorlik (so‘m)"
                  type="number"
                  value={debtAmount}
                  onChange={(e) => setDebtAmount(e.target.value)}
                  slotProps={{ input: { sx: { fontFamily: MONO_FONT } } }}
                />
              </Grid>
            </Grid>

            <TextField
              select
              fullWidth
              size="small"
              label="Mas’ul aholi nazoratchisi (assignedTo)"
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              helperText="Tanlansa holat ASSIGNED bo‘ladi, tanlanmasa DRAFT qoladi"
            >
              <MenuItem value="">— Hozircha biriktirmaslik (DRAFT) —</MenuItem>
              {inspectors.map((ins) => (
                <MenuItem key={ins._id} value={ins._id}>
                  {ins.name} (#{ins.id})
                </MenuItem>
              ))}
            </TextField>

            <TextField
              fullWidth
              multiline
              minRows={2}
              size="small"
              label="Nazoratchiga topshiriq matni (taskNote)"
              value={taskNote}
              onChange={(e) => setTaskNote(e.target.value)}
            />

            <FormControlLabel
              control={<Checkbox checked={autoDownloadPdf} onChange={(e) => setAutoDownloadPdf(e.target.checked)} />}
              label={
                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                  <PdfIcon fontSize="small" color="primary" />
                  <Typography variant="body2">Saqlangach QR-kodli PDF dalolatnoma blankini darhol yuklab olish</Typography>
                </Stack>
              }
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={submitting} color="inherit">
            Bekor qilish
          </Button>
          <Button type="submit" variant="contained" disabled={submitting}>
            {submitting ? 'Saqlanmoqda...' : 'Topshiriq yaratish'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

// ─── 2. Qatordagi Dalolatnomani tasdiqlash modali ───────────────────────────
interface VerifyTargetRowModalProps {
  target: TargetItem | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function VerifyTargetRowModal({ target, onClose, onSuccess }: VerifyTargetRowModalProps) {
  const theme = useTheme();
  const [decision, setDecision] = useState<'VERIFIED' | 'REJECTED'>('VERIFIED');
  const [file, setFile] = useState<File | null>(null);
  const [manualUrl, setManualUrl] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (target) {
      setDecision('VERIFIED');
      setFile(null);
      setManualUrl(target.actDocumentUrl || '');
      setNote(target.taskNote || '');
    }
  }, [target]);

  if (!target) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      let resolvedUrl = manualUrl.trim();
      if (file) {
        resolvedUrl = await uploadEvidenceFile(file);
      }

      if (decision === 'VERIFIED' && !resolvedUrl) {
        toast.warn('Tasdiqlash uchun imzolangan dalolatnoma faylini yuklang yoki havolasini kiriting');
        setSubmitting(false);
        return;
      }

      await verifyTargetActApi(target._id, {
        verificationStatus: decision,
        actDocumentUrl: resolvedUrl || undefined,
        taskNote: note.trim() || undefined
      });

      toast.success(decision === 'VERIFIED' ? 'Dalolatnoma tasdiqlandi (VERIFIED)' : 'Topshiriq rad etildi (REJECTED)');
      onSuccess();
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
    <Dialog open={Boolean(target)} onClose={submitting ? undefined : onClose} maxWidth="sm" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle sx={{ fontWeight: 700 }}>Dalolatnomani ko‘rib chiqish va tasdiqlash</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Paper
              variant="outlined"
              sx={{
                p: 1.5,
                borderRadius: 2,
                bgcolor: alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.08 : 0.04)
              }}
            >
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                {target.fullName || 'Abonent'}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ fontFamily: MONO_FONT }}>
                Hisob raqami: {target.accountNumber} | ID: {target.abonent_id}
              </Typography>
            </Paper>

            <TextField
              select
              fullWidth
              size="small"
              label="Tekshiruv natijasi"
              value={decision}
              onChange={(e) => setDecision(e.target.value as 'VERIFIED' | 'REJECTED')}
            >
              <MenuItem value="VERIFIED">Qarzdorlik haqqoniy — Tasdiqlash (VERIFIED)</MenuItem>
              <MenuItem value="REJECTED">Qarzdorlik tasdiqlanmadi — Rad etish (REJECTED)</MenuItem>
            </TextField>

            <Box>
              <Button component="label" variant="outlined" startIcon={<UploadIcon />} fullWidth sx={{ py: 1.1 }}>
                {file ? `Tanlangan fayl: ${file.name}` : 'Imzolangan dalolatnoma faylini tanlash (PDF / Rasm)'}
                <input type="file" hidden accept="application/pdf,image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} />
              </Button>
            </Box>

            <TextField
              fullWidth
              size="small"
              label="Yoki hujjat havolasi (actDocumentUrl)"
              placeholder="/fetchTelegram/... yoki https://..."
              value={manualUrl}
              onChange={(e) => setManualUrl(e.target.value)}
            />

            <TextField
              fullWidth
              multiline
              minRows={2}
              size="small"
              label="Yakuniy izoh"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={submitting} color="inherit">
            Bekor qilish
          </Button>
          <Button
            type="submit"
            variant="contained"
            color={decision === 'VERIFIED' ? 'success' : 'error'}
            startIcon={<VerifyIcon />}
            disabled={submitting}
          >
            {submitting ? 'Saqlanmoqda...' : decision === 'VERIFIED' ? 'Tasdiqlash' : 'Rad etish'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

// ─── 3. QR orqali tezkor tasdiqlash modali ──────────────────────────────────
interface QuickQrVerifyModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function QuickQrVerifyModal({ open, onClose, onSuccess }: QuickQrVerifyModalProps) {
  const theme = useTheme();
  const [file, setFile] = useState<File | null>(null);
  const [qrPayload, setQrPayload] = useState('');
  const [detectedTargetId, setDetectedTargetId] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [manualUrl, setManualUrl] = useState('');
  const [taskNote, setTaskNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      setFile(null);
      setQrPayload('');
      setDetectedTargetId(null);
      setScanning(false);
      setManualUrl('');
      setTaskNote('');
    }
  }, [open]);

  const parsePreviewTargetId = (raw: string): string | null => {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    if (trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        return typeof parsed?.targetId === 'string' ? parsed.targetId : null;
      } catch {
        return null;
      }
    }
    if (trimmed.startsWith('GZ_TARGET:')) {
      return trimmed.slice('GZ_TARGET:'.length).trim() || null;
    }
    return /^[a-f\d]{24}$/i.test(trimmed) ? trimmed : null;
  };

  const handleFilePick = async (picked: File | null) => {
    setFile(picked);
    if (!picked) return;
    setScanning(true);
    try {
      const qr = await extractQrFromFile(picked);
      if (qr) {
        setQrPayload(qr);
        setDetectedTargetId(parsePreviewTargetId(qr));
        toast.success('Hujjatdan QR-kod muvaffaqiyatli o‘qildi');
      } else {
        toast.warn('Fayldan QR-kod avtomatik topilmadi — quyida QR matni yoki Target ID kiriting');
      }
    } catch {
      toast.warn('QR-kodni o‘qib bo‘lmadi — QR matnini qo‘lda kiritishingiz mumkin');
    } finally {
      setScanning(false);
    }
  };

  const handleQrChange = (val: string) => {
    setQrPayload(val);
    setDetectedTargetId(parsePreviewTargetId(val));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrPayload.trim()) {
      toast.warn('Skanerlangan faylni tanlang yoki QR payload / Target ID kiriting');
      return;
    }

    setSubmitting(true);
    try {
      let resolvedUrl = manualUrl.trim();
      if (file) {
        resolvedUrl = await uploadEvidenceFile(file);
      }
      if (!resolvedUrl) {
        toast.warn('Imzolangan dalolatnoma faylini tanlang yoki hujjat havolasini kiriting');
        setSubmitting(false);
        return;
      }

      await verifyTargetByQrApi({
        qrPayload: qrPayload.trim(),
        verificationStatus: 'VERIFIED',
        actDocumentUrl: resolvedUrl,
        taskNote: taskNote.trim() || undefined
      });

      toast.success('QR-kod orqali dalolatnoma bog‘landi va VERIFIED holatiga o‘tkazildi');
      onSuccess();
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
            <QrIcon color="primary" />
            <span>QR orqali dalolatnomani tezkor tasdiqlash</span>
          </Stack>
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Paper
              component="label"
              variant="outlined"
              sx={{
                p: 2.5,
                textAlign: 'center',
                cursor: 'pointer',
                borderStyle: 'dashed',
                borderWidth: 1.5,
                borderColor: file ? 'success.main' : 'primary.main',
                borderRadius: 2,
                bgcolor: alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.08 : 0.03),
                transition: 'background-color 0.15s ease',
                '&:hover': {
                  bgcolor: alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.14 : 0.06)
                }
              }}
            >
              <input type="file" hidden accept="application/pdf,image/*" onChange={(e) => handleFilePick(e.target.files?.[0] || null)} />
              <Stack spacing={0.75} sx={{ alignItems: 'center' }}>
                {scanning ? <CircularProgress size={28} /> : <QrIcon color={file ? 'success' : 'primary'} sx={{ fontSize: 34 }} />}
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                  {file ? file.name : 'Imzolangan PDF yoki rasm skanerini tanlang'}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Fayl ichidagi QR-kod brauzerning o‘zida avtomatik o‘qiladi va Target bilan bog‘lanadi
                </Typography>
              </Stack>
            </Paper>

            {detectedTargetId && (
              <Alert severity="success" sx={{ py: 0.5 }}>
                Aniqlangan Target ID:{' '}
                <Box component="span" sx={{ fontFamily: MONO_FONT, fontWeight: 700 }}>
                  {detectedTargetId}
                </Box>
              </Alert>
            )}

            <TextField
              fullWidth
              required
              size="small"
              label="QR payload yoki Target ID"
              placeholder='{"v":1,"type":"TARGET_ACT","targetId":"..."} yoki 24 xonali ID'
              value={qrPayload}
              onChange={(e) => handleQrChange(e.target.value)}
              slotProps={{ input: { sx: { fontFamily: MONO_FONT, fontSize: '0.82rem' } } }}
            />

            <TextField
              fullWidth
              size="small"
              label="Hujjat havolasi (fayl tanlanmagan bo‘lsa)"
              placeholder="/fetchTelegram/... yoki https://..."
              value={manualUrl}
              onChange={(e) => setManualUrl(e.target.value)}
            />

            <TextField
              fullWidth
              size="small"
              label="Qo‘shimcha izoh (ixtiyoriy)"
              value={taskNote}
              onChange={(e) => setTaskNote(e.target.value)}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={submitting} color="inherit">
            Bekor qilish
          </Button>
          <Button type="submit" variant="contained" color="success" startIcon={<VerifyIcon />} disabled={submitting || scanning}>
            {submitting ? 'Tasdiqlanmoqda...' : 'QR orqali tasdiqlash'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
