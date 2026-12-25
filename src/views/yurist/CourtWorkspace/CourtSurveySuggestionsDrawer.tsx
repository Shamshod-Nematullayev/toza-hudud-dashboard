import React, { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Chip,
  CircularProgress,
  Divider,
  Drawer,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
  alpha,
  useTheme
} from '@mui/material';
import {
  Add as AddIcon,
  AutoAwesomeOutlined as SuggestIcon,
  Close as CloseIcon,
  PersonOutlineOutlined as PersonIcon,
  RefreshOutlined as RefreshIcon
} from '@mui/icons-material';
import { toast } from 'react-toastify';
import {
  CourtSurveySuggestionItem,
  MONO_FONT,
  createCourtSurveyTaskApi,
  formatUzs,
  listCourtSurveySuggestionsApi
} from 'services/courtPostalTarget.service';

interface CourtSurveySuggestionsDrawerProps {
  open: boolean;
  onClose: () => void;
  onTaskCreated: () => void;
  onAssignManually: (item: CourtSurveySuggestionItem) => void;
}

const MIN_DEBT_OPTIONS = [
  { value: 0, label: 'Barchasi (0+)' },
  { value: 200000, label: '200 000+ so‘m' },
  { value: 500000, label: '500 000+ so‘m' },
  { value: 1000000, label: '1 000 000+ so‘m' },
  { value: 2000000, label: '2 000 000+ so‘m' }
];

export default function CourtSurveySuggestionsDrawer({
  open,
  onClose,
  onTaskCreated,
  onAssignManually
}: CourtSurveySuggestionsDrawerProps) {
  const theme = useTheme();
  const [minDebt, setMinDebt] = useState<number>(500000);
  const [items, setItems] = useState<CourtSurveySuggestionItem[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [addingId, setAddingId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchSuggestions = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await listCourtSurveySuggestionsApi({ minDebt, limit: 50 });
      setItems(res.data);
      setTotal(res.total);
    } catch {
      setErrorMsg('Takliflarni yuklab bo‘lmadi. Qayta urinib ko‘ring.');
    } finally {
      setLoading(false);
    }
  }, [minDebt]);

  useEffect(() => {
    if (open) {
      fetchSuggestions();
    }
  }, [open, fetchSuggestions]);

  const handleQuickAssign = async (item: CourtSurveySuggestionItem) => {
    if (!item.assignedInspectorMongoId) {
      onAssignManually(item);
      return;
    }

    setAddingId(item.abonentId);
    try {
      await createCourtSurveyTaskApi({
        abonentId: item.abonentId,
        accountNumber: item.accountNumber,
        fullName: item.fullName,
        mahallaId: item.mahallaId,
        debtAmount: item.debtAmount,
        assignedTo: item.assignedInspectorMongoId,
        inspectorName: item.assignedInspectorName,
        taskNote: 'Majburiy undiruvga qaratish oldidan xatlov so‘rovnomasi'
      });
      setItems((prev) => prev.filter((x) => x.abonentId !== item.abonentId));
      setTotal((prev) => Math.max(0, prev - 1));
      toast.success(`${item.accountNumber} — ${item.assignedInspectorName || 'nazoratchi'}ga topshiriq sifatida biriktirildi`);
      onTaskCreated();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Topshiriq yaratib bo‘lmadi');
    } finally {
      setAddingId(null);
    }
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          sx: {
            width: { xs: '100%', sm: 460 },
            display: 'flex',
            flexDirection: 'column',
            bgcolor: 'background.paper'
          }
        }
      }}
    >
      {/* Header */}
      <Box sx={{ px: 2.5, py: 2, borderBottom: `1px solid ${theme.palette.divider}` }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <Stack spacing={0.4}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <SuggestIcon color="primary" fontSize="small" />
              <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                GreenZone takliflari
              </Typography>
              {!loading && (
                <Chip
                  size="small"
                  label={`${total} ta`}
                  color="primary"
                  variant="outlined"
                  sx={{ height: 20, fontSize: '0.72rem', fontFamily: MONO_FONT, fontWeight: 600 }}
                />
              )}
            </Stack>
            <Typography variant="caption" color="text.secondary">
              Elektr raqami topilmagan, sudga qo‘shilmagan va qarzdorligi yuqori debitorlar
            </Typography>
          </Stack>
          <Stack direction="row" spacing={0.25}>
            <Tooltip title="Yangilash">
              <IconButton size="small" onClick={fetchSuggestions} disabled={loading}>
                <RefreshIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Yopish">
              <IconButton size="small" onClick={onClose}>
                <CloseIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        </Stack>

        <TextField
          select
          fullWidth
          size="small"
          label="Minimal qarzdorlik"
          value={minDebt}
          onChange={(e) => setMinDebt(Number(e.target.value))}
          sx={{ mt: 1.75 }}
        >
          {MIN_DEBT_OPTIONS.map((opt) => (
            <MenuItem key={opt.value} value={opt.value}>
              {opt.label}
            </MenuItem>
          ))}
        </TextField>
      </Box>

      {/* Content */}
      <Box sx={{ flex: 1, overflowY: 'auto' }}>
        {loading ? (
          <Stack spacing={1.5} sx={{ alignItems: 'center', justifyContent: 'center', py: 8 }}>
            <CircularProgress size={28} />
            <Typography variant="caption" color="text.secondary">
              Debitorlar tahlil qilinmoqda...
            </Typography>
          </Stack>
        ) : errorMsg ? (
          <Stack spacing={1.25} sx={{ alignItems: 'center', px: 3, py: 8, textAlign: 'center' }}>
            <Typography variant="body2" color="error.main">
              {errorMsg}
            </Typography>
            <IconButton onClick={fetchSuggestions} color="primary" size="small">
              <RefreshIcon fontSize="small" />
            </IconButton>
          </Stack>
        ) : items.length === 0 ? (
          <Stack spacing={0.75} sx={{ alignItems: 'center', px: 3, py: 8, textAlign: 'center' }}>
            <SuggestIcon sx={{ fontSize: 34, color: 'text.disabled' }} />
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              Mos nomzodlar topilmadi
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Minimal qarzdorlik chegarasini pasaytirib ko‘ring yoki yangilab tekshiring.
            </Typography>
          </Stack>
        ) : (
          <Stack divider={<Divider flexItem />}>
            {items.map((item) => {
              const isAdding = addingId === item.abonentId;
              const hasInspector = Boolean(item.assignedInspectorMongoId);
              return (
                <Stack
                  key={item.abonentId}
                  direction="row"
                  spacing={1.25}
                  sx={{
                    px: 2.5,
                    py: 1.5,
                    alignItems: 'center',
                    transition: 'background-color 140ms ease',
                    '&:hover': {
                      bgcolor: alpha(theme.palette.primary.main, 0.04)
                    }
                  }}
                >
                  <Stack spacing={0.4} sx={{ flex: 1, minWidth: 0 }}>
                    <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap title={item.fullName}>
                        {item.fullName || `Abonent #${item.abonentId}`}
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{
                          fontFamily: MONO_FONT,
                          fontWeight: 700,
                          color: 'error.main',
                          whiteSpace: 'nowrap',
                          fontSize: '0.82rem'
                        }}
                      >
                        {formatUzs(item.debtAmount)}
                      </Typography>
                    </Stack>

                    <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                      <Typography variant="caption" sx={{ fontFamily: MONO_FONT, color: 'text.secondary' }}>
                        {item.accountNumber}
                      </Typography>
                      {item.mahallaName && (
                        <Typography variant="caption" color="text.secondary" noWrap>
                          • {item.mahallaName}
                        </Typography>
                      )}
                      {item.debtMonths ? (
                        <Typography variant="caption" color="text.secondary">
                          • {item.debtMonths} oy
                        </Typography>
                      ) : null}
                    </Stack>

                    <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', pt: 0.25, flexWrap: 'wrap' }}>
                      <Chip
                        size="small"
                        label="Elektr raqamsiz"
                        color="warning"
                        variant="outlined"
                        sx={{ height: 19, fontSize: '0.67rem' }}
                      />
                      <Stack direction="row" spacing={0.35} sx={{ alignItems: 'center', minWidth: 0 }}>
                        <PersonIcon sx={{ fontSize: 13, color: hasInspector ? 'text.secondary' : 'error.main' }} />
                        <Typography
                          variant="caption"
                          noWrap
                          sx={{
                            color: hasInspector ? 'text.secondary' : 'error.main',
                            fontSize: '0.72rem'
                          }}
                        >
                          {item.assignedInspectorName || 'Nazoratchi biriktirilmagan'}
                        </Typography>
                      </Stack>
                    </Stack>
                  </Stack>

                  <Tooltip
                    title={
                      hasInspector
                        ? `${item.assignedInspectorName || 'Nazoratchi'}ga topshiriq sifatida biriktirish`
                        : 'Nazoratchini qo‘lda tanlab topshiriq yaratish'
                    }
                  >
                    <span>
                      <IconButton
                        size="small"
                        color="primary"
                        disabled={isAdding}
                        onClick={() => handleQuickAssign(item)}
                        sx={{
                          width: 34,
                          height: 34,
                          border: `1px solid ${alpha(theme.palette.primary.main, 0.35)}`,
                          bgcolor: alpha(theme.palette.primary.main, 0.08),
                          '&:hover': {
                            bgcolor: theme.palette.primary.main,
                            color: theme.palette.primary.contrastText
                          }
                        }}
                      >
                        {isAdding ? <CircularProgress size={16} color="inherit" /> : <AddIcon fontSize="small" />}
                      </IconButton>
                    </span>
                  </Tooltip>
                </Stack>
              );
            })}
          </Stack>
        )}
      </Box>
    </Drawer>
  );
}
