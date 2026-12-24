import React, { useEffect, useState } from 'react';
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  Chip,
  Divider,
  Drawer,
  Grid,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Step,
  StepLabel,
  Stepper,
  TextField,
  Tooltip,
  Typography,
  alpha,
  useTheme
} from '@mui/material';
import {
  AttachFile as AttachIcon,
  Close as CloseIcon,
  CloudUploadOutlined as UploadIcon,
  DescriptionOutlined as DocIcon,
  OpenInNewOutlined as OpenIcon,
  SaveOutlined as SaveIcon,
  VerifiedUserOutlined as VerifiedIcon,
  WarningAmberOutlined as WarnIcon
} from '@mui/icons-material';
import dayjs from 'dayjs';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  COURT_DOCUMENT_TYPES,
  COURT_DOCUMENT_TYPE_LABELS,
  COURT_SESSION_STATUSES,
  COURT_STATUS_META,
  CourtDocumentType,
  CourtSessionItem,
  CourtSessionStatus,
  MONO_FONT,
  PostalDispatchItem,
  addCourtSessionDocumentApi,
  formatUzs,
  listPostalDispatchesApi,
  openStoredDocument,
  updateCourtSessionStatusApi,
  uploadEvidenceFile
} from 'services/courtPostalTarget.service';

const PIPELINE_STEPS: { key: CourtSessionStatus; label: string }[] = [
  { key: 'DRAFT', label: 'Qoralama' },
  { key: 'VERIFICATION', label: 'Tekshiruv' },
  { key: 'WARNING_SENT', label: 'Ogohlantirish' },
  { key: 'READY', label: 'Tayyor' },
  { key: 'FILED', label: 'Topshirildi' },
  { key: 'DECISION_RECEIVED', label: 'Sud qarori' },
  { key: 'COMPLETED', label: 'Yopildi' }
];

interface CourtSessionDrawerProps {
  session: CourtSessionItem | null;
  onClose: () => void;
  onUpdated: (updated: CourtSessionItem) => void;
}

export default function CourtSessionDrawer({ session, onClose, onUpdated }: CourtSessionDrawerProps) {
  const theme = useTheme();
  const navigate = useNavigate();

  const [nextStatus, setNextStatus] = useState<CourtSessionStatus>('DRAFT');
  const [courtCaseNumber, setCourtCaseNumber] = useState('');
  const [filedAt, setFiledAt] = useState('');
  const [warningDispatchId, setWarningDispatchId] = useState('');
  const [notes, setNotes] = useState('');
  const [statusError, setStatusError] = useState<{ message: string; code?: string } | null>(null);
  const [savingStatus, setSavingStatus] = useState(false);

  const [warningDispatches, setWarningDispatches] = useState<PostalDispatchItem[]>([]);

  // Parallel hujjat formasi
  const [docType, setDocType] = useState<CourtDocumentType>('ACT');
  const [docTitle, setDocTitle] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docUrl, setDocUrl] = useState('');
  const [uploadingDoc, setUploadingDoc] = useState(false);

  useEffect(() => {
    if (!session) return;
    setNextStatus(session.status);
    setCourtCaseNumber(session.courtCaseNumber || '');
    setFiledAt(session.filedAt ? dayjs(session.filedAt).format('YYYY-MM-DD') : '');
    setWarningDispatchId(session.warningDispatchId || '');
    setNotes(session.notes || '');
    setStatusError(null);
    setDocType('ACT');
    setDocTitle('');
    setDocFile(null);
    setDocUrl('');

    listPostalDispatchesApi({
      category: 'DEBT_WARNING',
      accountNumber: session.accountNumber,
      limit: 20
    })
      .then((res) => setWarningDispatches(res.data || []))
      .catch(() => setWarningDispatches([]));
  }, [session]);

  if (!session) return null;

  const currentMeta = COURT_STATUS_META[session.status] || COURT_STATUS_META.DRAFT;
  const activeStepIndex = currentMeta.stepIndex;

  const handleSaveStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingStatus(true);
    setStatusError(null);
    try {
      const res = await updateCourtSessionStatusApi(session._id, {
        status: nextStatus,
        courtCaseNumber: courtCaseNumber.trim() || undefined,
        filedAt: filedAt ? new Date(filedAt).toISOString() : undefined,
        warningDispatchId: warningDispatchId || undefined,
        notes: notes.trim()
      });
      toast.success('Sud sessiyasi holati yangilandi');
      onUpdated(res.data);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Statusni yangilashda xatolik';
      const code = err?.response?.data?.issues?.code;
      setStatusError({ message: msg, code });
    } finally {
      setSavingStatus(false);
    }
  };

  const handleAddDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim()) {
      toast.warn('Hujjat sarlavhasini kiriting');
      return;
    }

    setUploadingDoc(true);
    try {
      let resolvedUrl = docUrl.trim();
      if (docFile) {
        resolvedUrl = await uploadEvidenceFile(docFile);
      }
      if (!resolvedUrl) {
        toast.warn('Hujjat faylini tanlang yoki havolasini kiriting');
        setUploadingDoc(false);
        return;
      }

      const res = await addCourtSessionDocumentApi(session._id, {
        type: docType,
        title: docTitle.trim(),
        fileUrl: resolvedUrl
      });

      toast.success('Hujjat sud dosyesiga zahiralandi');
      setDocTitle('');
      setDocFile(null);
      setDocUrl('');
      onUpdated(res.data);
    } catch (err: any) {
      if (!err?.response) {
        toast.error(err?.message || 'Hujjatni yuklashda xatolik');
      }
    } finally {
      setUploadingDoc(false);
    }
  };

  return (
    <Drawer
      anchor="right"
      open={Boolean(session)}
      onClose={onClose}
      slotProps={{
        paper: {
          sx: {
            width: { xs: '100%', sm: 580, md: 660 },
            bgcolor: 'background.paper',
            backgroundImage: 'none'
          }
        }
      }}
    >
      <Box sx={{ p: 2.5, borderBottom: `1px solid ${theme.palette.divider}` }}>
        <Stack direction="row" spacing={1.5} sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Box>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.5 }}>
              <Typography variant="h4" sx={{ fontWeight: 700 }}>
                Sud ishi dosyesi
              </Typography>
              <Chip size="small" label={currentMeta.label} color={currentMeta.color} />
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ fontFamily: MONO_FONT }}>
              Hisob: <strong>{session.accountNumber}</strong> · Abonent ID: {session.abonentId} · Snapshot:{' '}
              <strong>{formatUzs(session.debtAmountAtFiling)}</strong>
            </Typography>
          </Box>
          <IconButton onClick={onClose} size="small">
            <CloseIcon />
          </IconButton>
        </Stack>
      </Box>

      <Box sx={{ p: 2.5, overflowY: 'auto', flex: 1 }}>
        <Stack spacing={2.5}>
          {/* 1. Status zanjiri (Stepper) */}
          <Paper
            variant="outlined"
            sx={{
              p: 2,
              borderRadius: 2,
              bgcolor: alpha(theme.palette.primary.main, theme.palette.mode === 'dark' ? 0.05 : 0.02)
            }}
          >
            {activeStepIndex >= 0 ? (
              <Stepper activeStep={activeStepIndex} alternativeLabel>
                {PIPELINE_STEPS.map((st) => (
                  <Step key={st.key} completed={activeStepIndex > PIPELINE_STEPS.findIndex((p) => p.key === st.key)}>
                    <StepLabel>{st.label}</StepLabel>
                  </Step>
                ))}
              </Stepper>
            ) : (
              <Alert severity={session.status === 'REJECTED' ? 'error' : session.status === 'UNRESOLVED' ? 'warning' : 'info'}>
                Sessiya maxsus holatda: <strong>{currentMeta.label}</strong>
              </Alert>
            )}
          </Paper>

          {/* 2. Dalolatnoma (debtVerification) va Ogohlantirish xati holati */}
          <Grid container spacing={1.5}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, height: '100%' }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.5 }}>
                  {session.debtVerification.isVerified ? (
                    <VerifiedIcon color="success" fontSize="small" />
                  ) : (
                    <WarnIcon color={session.debtVerification.isRequired ? 'warning' : 'disabled'} fontSize="small" />
                  )}
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    Dalolatnoma tekshiruvi
                  </Typography>
                </Stack>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  Talab: {session.debtVerification.isRequired ? 'Majburiy (kompaniya sozlamasi)' : 'Ixtiyoriy'}
                </Typography>
                <Typography
                  variant="caption"
                  color={session.debtVerification.isVerified ? 'success.main' : 'warning.main'}
                  sx={{ fontWeight: 600, display: 'block' }}
                >
                  Holati:{' '}
                  {session.debtVerification.isVerified
                    ? `Tasdiqlangan (${session.debtVerification.verifiedAt ? dayjs(session.debtVerification.verifiedAt).format('DD.MM.YYYY') : 'VERIFIED'})`
                    : 'Tasdiqlanmagan'}
                </Typography>
              </Paper>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, height: '100%' }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>
                  Pochta ogohlantirish xati
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontFamily: MONO_FONT }}>
                  Xat raqami: {session.warningLetterNumber || 'Bog‘lanmagan'}
                </Typography>
                <Button
                  size="small"
                  sx={{ mt: 0.5, textTransform: 'none', p: 0, minWidth: 0 }}
                  onClick={() =>
                    navigate(
                      `/yurist/court-workspace?tab=postal&sessionId=${session._id}&abonentId=${session.abonentId}&accountNumber=${encodeURIComponent(
                        session.accountNumber
                      )}`
                    )
                  }
                >
                  Pochta bo‘limida ochish →
                </Button>
              </Paper>
            </Grid>
          </Grid>

          {/* 3. Status va sud rekvizitlarini yangilash */}
          <Paper component="form" onSubmit={handleSaveStatus} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1.5 }}>
              Bosqich va sud rekvizitlarini boshqarish
            </Typography>

            {statusError && (
              <Alert
                severity="error"
                sx={{ mb: 2 }}
                action={
                  statusError.code === 'DEBT_VERIFICATION_REQUIRED' ? (
                    <Button
                      color="inherit"
                      size="small"
                      onClick={() => navigate('/yurist/court-workspace?tab=targets')}
                      sx={{ textTransform: 'none', fontWeight: 700 }}
                    >
                      Target bo‘limi
                    </Button>
                  ) : undefined
                }
              >
                <AlertTitle sx={{ fontWeight: 700 }}>
                  {statusError.code === 'DEBT_VERIFICATION_REQUIRED'
                    ? 'Dalolatnoma tasdig‘i talab etiladi'
                    : 'Statusni o‘zgartirib bo‘lmadi'}
                </AlertTitle>
                {statusError.message}
              </Alert>
            )}

            <Grid container spacing={1.5}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Sessiya statusi"
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as CourtSessionStatus)}
                >
                  {COURT_SESSION_STATUSES.map((st) => (
                    <MenuItem key={st} value={st}>
                      {COURT_STATUS_META[st].label}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  select
                  fullWidth
                  size="small"
                  label="Ogohlantirish xatini bog‘lash"
                  value={warningDispatchId}
                  onChange={(e) => setWarningDispatchId(e.target.value)}
                >
                  <MenuItem value="">— Tanlanmagan —</MenuItem>
                  {warningDispatches.map((d) => (
                    <MenuItem key={d._id} value={d._id}>
                      {d.letterNumber} ({d.status})
                    </MenuItem>
                  ))}
                  {warningDispatchId && !warningDispatches.some((d) => d._id === warningDispatchId) && (
                    <MenuItem value={warningDispatchId}>Xat: {session.warningLetterNumber || warningDispatchId}</MenuItem>
                  )}
                </TextField>
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Sud ishi raqami (courtCaseNumber)"
                  placeholder="Masalan: 4-1401-2601/125"
                  value={courtCaseNumber}
                  onChange={(e) => setCourtCaseNumber(e.target.value)}
                  slotProps={{ input: { sx: { fontFamily: MONO_FONT } } }}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  type="date"
                  label="Sudga topshirilgan sana (filedAt)"
                  value={filedAt}
                  onChange={(e) => setFiledAt(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  multiline
                  minRows={2}
                  size="small"
                  label="Ish bo‘yicha izoh (notes)"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </Grid>
            </Grid>

            <Stack direction="row" sx={{ justifyContent: 'flex-end', mt: 1.75 }}>
              <Button type="submit" variant="contained" startIcon={<SaveIcon />} disabled={savingStatus} sx={{ textTransform: 'none' }}>
                {savingStatus ? 'Saqlanmoqda...' : 'O‘zgarishlarni saqlash'}
              </Button>
            </Stack>
          </Paper>

          {/* 4. Parallel hujjatlar zahirasi (courtDocuments) */}
          <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                  Parallel hujjatlar zahirasi (courtDocuments)
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Sessiya ochilganidan yopilgunicha barcha asoslantiruvchi hujjatlarni shu yerda jamlab boring
                </Typography>
              </Box>
              <Chip size="small" icon={<AttachIcon />} label={`${session.courtDocuments?.length || 0} ta hujjat`} />
            </Stack>

            <Stack spacing={1} sx={{ mb: 2 }}>
              {(!session.courtDocuments || session.courtDocuments.length === 0) && (
                <Typography variant="body2" color="text.secondary" sx={{ py: 1.5, textAlign: 'center' }}>
                  Hozircha hujjat zahiralanmagan. Quyidagi shakl orqali birinchi hujjatni qo‘shing.
                </Typography>
              )}

              {session.courtDocuments?.map((doc, index) => (
                <Paper
                  key={doc._id || `${doc.fileUrl}-${index}`}
                  variant="outlined"
                  sx={{
                    p: 1.25,
                    borderRadius: 1.5,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 1
                  }}
                >
                  <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
                    <DocIcon color="primary" fontSize="small" />
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                        {doc.title}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ fontFamily: MONO_FONT }}>
                        {COURT_DOCUMENT_TYPE_LABELS[doc.type] || doc.type} ·{' '}
                        {doc.uploadedAt ? dayjs(doc.uploadedAt).format('DD.MM.YYYY HH:mm') : ''}
                      </Typography>
                    </Box>
                  </Stack>

                  <Tooltip title="Hujjatni ko‘rish / yuklab olish">
                    <IconButton size="small" color="primary" onClick={() => openStoredDocument(doc.fileUrl, `${doc.title}.pdf`)}>
                      <OpenIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Paper>
              ))}
            </Stack>

            {session.status !== 'CANCELLED' && (
              <>
                <Divider sx={{ mb: 1.75 }} />
                <Box component="form" onSubmit={handleAddDocument}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.25 }}>
                    Yangi hujjat zahiralash
                  </Typography>
                  <Grid container spacing={1.25}>
                    <Grid size={{ xs: 12, sm: 5 }}>
                      <TextField
                        select
                        fullWidth
                        size="small"
                        label="Hujjat turi"
                        value={docType}
                        onChange={(e) => setDocType(e.target.value as CourtDocumentType)}
                      >
                        {COURT_DOCUMENT_TYPES.map((t) => (
                          <MenuItem key={t} value={t}>
                            {COURT_DOCUMENT_TYPE_LABELS[t]}
                          </MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 7 }}>
                      <TextField
                        fullWidth
                        required
                        size="small"
                        label="Hujjat nomi (title)"
                        placeholder="Masalan: Ogohlantirish xati cheki"
                        value={docTitle}
                        onChange={(e) => setDocTitle(e.target.value)}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <Button component="label" variant="outlined" startIcon={<UploadIcon />} fullWidth sx={{ height: 40 }}>
                        <Typography variant="caption" noWrap>
                          {docFile ? docFile.name : 'Fayl tanlash (PDF / Rasm)'}
                        </Typography>
                        <input
                          type="file"
                          hidden
                          accept="application/pdf,image/*"
                          onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                        />
                      </Button>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        fullWidth
                        size="small"
                        label="Yoki tayyor fayl URL"
                        placeholder="/fetchTelegram/... yoki https://..."
                        value={docUrl}
                        onChange={(e) => setDocUrl(e.target.value)}
                      />
                    </Grid>
                  </Grid>
                  <Stack direction="row" sx={{ justifyContent: 'flex-end', mt: 1.5 }}>
                    <Button
                      type="submit"
                      variant="outlined"
                      color="primary"
                      startIcon={<AttachIcon />}
                      disabled={uploadingDoc}
                      sx={{ textTransform: 'none', fontWeight: 600 }}
                    >
                      {uploadingDoc ? 'Yuklanmoqda...' : 'Hujjatni zahiralash'}
                    </Button>
                  </Stack>
                </Box>
              </>
            )}
          </Paper>
        </Stack>
      </Box>
    </Drawer>
  );
}
