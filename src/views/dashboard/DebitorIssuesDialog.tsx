import { useCallback, useEffect, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Tabs,
  TextField,
  Typography,
  alpha,
  useTheme
} from '@mui/material';
import { CloseOutlined, OpenInNewOutlined, SearchOutlined } from '@mui/icons-material';
import api from 'utils/api';

export type DashboardIssueKey = 'unidentified' | 'no_phone' | 'no_het_account' | 'needs_het_sync' | 'sms_pending';

export interface IDebitorIssuesCounts {
  unidentified?: { count: number; totalDebt: number; activeCount?: number; activeDebt?: number };
  noPhone?: { count: number; totalDebt: number };
  noHetAccount?: { count: number; totalDebt: number };
  needsHetSync?: { count: number; totalDebt: number };
  smsPending?: { count: number; totalDebt: number };
}

interface Props {
  open: boolean;
  initialIssue: DashboardIssueKey;
  issues?: IDebitorIssuesCounts;
  onClose: () => void;
  onGoToDebtCollection: () => void;
}

const ISSUE_META: Record<
  DashboardIssueKey,
  { label: string; description: string; color: string; countKey: keyof IDebitorIssuesCounts }
> = {
  unidentified: {
    label: 'Identifikatsiyasiz',
    description: "1 oydan oshiq qarzdorligi bor, lekin identifikatsiyadan o'tmagan abonentlar",
    color: '#7c3aed',
    countKey: 'unidentified'
  },
  no_phone: {
    label: 'Telefonsiz',
    description: "Faol qarzdorlar ichida telefon raqami aniqlanmagan yoki yaroqsiz bo'lganlar",
    color: '#dc2626',
    countKey: 'noPhone'
  },
  no_het_account: {
    label: "ETK yo'q",
    description: 'Elektr hisob raqami (ETK) biriktirilmagan yoki HET bazasida topilmaganlar',
    color: '#ea580c',
    countKey: 'noHetAccount'
  },
  needs_het_sync: {
    label: 'HETga ulash kerak',
    description: 'SMS orqali raqami tasdiqlangan, lekin HET tizimiga hali kiritilmaganlar',
    color: '#0284c7',
    countKey: 'needsHetSync'
  },
  sms_pending: {
    label: 'SMS tekshiruvda',
    description: 'Ogohlantirish SMS yuborilgan va yetkazilish natijasi kutilmoqda',
    color: '#d97706',
    countKey: 'smsPending'
  }
};

const fmt = (n?: number) => Number(n || 0).toLocaleString('en-US');
const fmtMoney = (n?: number) => `${Math.round(Number(n || 0)).toLocaleString('en-US')} so'm`;

export default function DebitorIssuesDialog({ open, initialIssue, issues, onClose, onGoToDebtCollection }: Props) {
  const theme = useTheme();
  const [activeIssue, setActiveIssue] = useState<DashboardIssueKey>(initialIssue);
  const [selectedMahallaId, setSelectedMahallaId] = useState<number | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(15);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<{
    summary: { count: number; totalDebt: number };
    mahallaBreakdown: Array<{ mahallaId: number | null; mahallaName: string; count: number; totalDebt: number }>;
    items: any[];
    meta: { total: number; page: number; limit: number };
  } | null>(null);

  useEffect(() => {
    if (open) {
      setActiveIssue(initialIssue);
      setSelectedMahallaId(null);
      setSearchInput('');
      setDebouncedSearch('');
      setPage(0);
    }
  }, [open, initialIssue]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(0);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchIssueData = useCallback(async () => {
    if (!open) return;
    setLoading(true);
    try {
      const params: Record<string, any> = {
        issue: activeIssue,
        page: page + 1,
        limit: rowsPerPage
      };
      if (selectedMahallaId) params.mahallaId = selectedMahallaId;
      if (debouncedSearch) params.search = debouncedSearch;

      const res = await api.get('/debitors/dashboard-issues', { params });
      setData(res.data?.data || null);
    } catch (err) {
      console.error('Failed to load dashboard issue details:', err);
    } finally {
      setLoading(false);
    }
  }, [open, activeIssue, selectedMahallaId, debouncedSearch, page, rowsPerPage]);

  useEffect(() => {
    fetchIssueData();
  }, [fetchIssueData]);

  const meta = ISSUE_META[activeIssue];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: '18px',
          overflow: 'hidden',
          maxHeight: '88vh'
        }
      }}
    >
      <DialogTitle
        sx={{
          px: 3,
          py: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid',
          borderColor: 'divider'
        }}
      >
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: 'text.primary' }}>
            Debitorlik muammolari hisoboti
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            {meta.description}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Button
            size="small"
            variant="outlined"
            endIcon={<OpenInNewOutlined sx={{ fontSize: 15 }} />}
            onClick={() => {
              onClose();
              onGoToDebtCollection();
            }}
            sx={{ textTransform: 'none', fontWeight: 700, borderRadius: '8px' }}
          >
            Undiruv markazi
          </Button>
          <IconButton size="small" onClick={onClose}>
            <CloseOutlined fontSize="small" />
          </IconButton>
        </Stack>
      </DialogTitle>

      {/* Issue Switcher Tabs */}
      <Box sx={{ px: 2, borderBottom: '1px solid', borderColor: 'divider', bgcolor: alpha(theme.palette.primary.main, 0.02) }}>
        <Tabs
          value={activeIssue}
          onChange={(_, val: DashboardIssueKey) => {
            setActiveIssue(val);
            setSelectedMahallaId(null);
            setPage(0);
          }}
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            minHeight: 46,
            '& .MuiTab-root': {
              minHeight: 46,
              textTransform: 'none',
              fontWeight: 700,
              fontSize: '0.82rem'
            }
          }}
        >
          {(Object.keys(ISSUE_META) as DashboardIssueKey[]).map((key) => {
            const info = ISSUE_META[key];
            const cnt = issues?.[info.countKey]?.count ?? 0;
            return (
              <Tab
                key={key}
                value={key}
                label={
                  <Stack direction="row" spacing={0.8} sx={{ alignItems: 'center' }}>
                    <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: info.color }} />
                    <span>{info.label}</span>
                    <Chip
                      label={fmt(cnt)}
                      size="small"
                      sx={{
                        height: 20,
                        fontSize: '0.7rem',
                        fontWeight: 800,
                        bgcolor: alpha(info.color, 0.12),
                        color: info.color
                      }}
                    />
                  </Stack>
                }
              />
            );
          })}
        </Tabs>
      </Box>

      <DialogContent sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
        {/* Summary + Search */}
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
        >
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <Box
              sx={{
                px: 2,
                py: 1,
                borderRadius: '10px',
                bgcolor: alpha(meta.color, 0.08),
                border: `1px solid ${alpha(meta.color, 0.2)}`
              }}
            >
              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontWeight: 600 }}>
                Jami muammoli abonentlar
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 800, color: meta.color }}>
                {fmt(data?.summary?.count ?? issues?.[meta.countKey]?.count ?? 0)} ta
              </Typography>
            </Box>
            <Box
              sx={{
                px: 2,
                py: 1,
                borderRadius: '10px',
                bgcolor: 'action.hover',
                border: '1px solid',
                borderColor: 'divider'
              }}
            >
              <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontWeight: 600 }}>
                Umumiy qarzdorlik summasi
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 800, color: 'text.primary' }}>
                {fmtMoney(data?.summary?.totalDebt ?? issues?.[meta.countKey]?.totalDebt ?? 0)}
              </Typography>
            </Box>
          </Stack>

          <TextField
            size="small"
            placeholder="F.I.Sh, hisob raqam, ETK, telefon..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            sx={{ minWidth: { xs: '100%', sm: 280 } }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchOutlined fontSize="small" sx={{ color: 'text.secondary' }} />
                </InputAdornment>
              )
            }}
          />
        </Stack>

        {/* Mahalla Breakdown Chips */}
        {data?.mahallaBreakdown && data.mahallaBreakdown.length > 0 && (
          <Box>
            <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', mb: 0.75, display: 'block' }}>
              Mahallalar kesimida (filtrlash uchun bosing):
            </Typography>
            <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', gap: 0.75 }}>
              <Chip
                label="Barchasi"
                size="small"
                color={selectedMahallaId === null ? 'primary' : 'default'}
                variant={selectedMahallaId === null ? 'filled' : 'outlined'}
                onClick={() => {
                  setSelectedMahallaId(null);
                  setPage(0);
                }}
                sx={{ fontWeight: 700, fontSize: '0.75rem' }}
              />
              {data.mahallaBreakdown.map((m) => {
                const isSelected = selectedMahallaId !== null && selectedMahallaId === m.mahallaId;
                return (
                  <Chip
                    key={`${m.mahallaId ?? 'none'}-${m.mahallaName}`}
                    label={`${m.mahallaName} · ${fmt(m.count)} ta`}
                    size="small"
                    color={isSelected ? 'primary' : 'default'}
                    variant={isSelected ? 'filled' : 'outlined'}
                    onClick={() => {
                      if (!m.mahallaId) return;
                      setSelectedMahallaId(isSelected ? null : m.mahallaId);
                      setPage(0);
                    }}
                    sx={{ fontWeight: 600, fontSize: '0.74rem' }}
                  />
                );
              })}
            </Stack>
          </Box>
        )}

        {/* Table */}
        <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '12px', overflow: 'hidden' }}>
          <TableContainer sx={{ maxHeight: 360 }}>
            <Table stickyHeader size="small">
              <TableHead>
                <TableRow
                  sx={{
                    '& th': {
                      bgcolor: 'background.paper',
                      backgroundImage: `linear-gradient(${alpha(meta.color, 0.08)}, ${alpha(meta.color, 0.08)})`,
                      fontWeight: 700,
                      fontSize: '0.76rem',
                      whiteSpace: 'nowrap',
                      zIndex: 2
                    }
                  }}
                >
                  <TableCell>#</TableCell>
                  <TableCell>F.I.Sh</TableCell>
                  <TableCell>Hisob raqam</TableCell>
                  <TableCell>Mahalla</TableCell>
                  <TableCell>Telefon</TableCell>
                  <TableCell>Elektr kodi (ETK)</TableCell>
                  <TableCell align="right">Qarzdorlik</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                      <CircularProgress size={26} />
                    </TableCell>
                  </TableRow>
                ) : !data?.items?.length ? (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" color="text.secondary">
                        Ushbu muammo bo&apos;yicha abonentlar topilmadi
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  data.items.map((row, idx) => (
                    <TableRow key={row._id || row.residentId || idx} hover>
                      <TableCell sx={{ color: 'text.secondary', fontSize: '0.75rem' }}>
                        {page * rowsPerPage + idx + 1}
                      </TableCell>
                      <TableCell sx={{ fontWeight: 600, fontSize: '0.8rem' }}>{row.fullName || '-'}</TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.78rem' }}>{row.accountNumber || '-'}</TableCell>
                      <TableCell sx={{ fontSize: '0.78rem' }}>{row.mahallaName || '-'}</TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.78rem' }}>
                        {row.primaryPhone ? `+998${row.primaryPhone}` : row.phone || '-'}
                      </TableCell>
                      <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.78rem' }}>
                        {row.accountNumberEtk || '-'}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 700, color: '#dc2626', whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                        {fmtMoney(row.debtAmount)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>

          <TablePagination
            component="div"
            count={data?.meta?.total || 0}
            page={page}
            onPageChange={(_, newPage) => setPage(newPage)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(parseInt(e.target.value, 10));
              setPage(0);
            }}
            rowsPerPageOptions={[15, 25, 50]}
            labelRowsPerPage="Qator:"
          />
        </Box>
      </DialogContent>
    </Dialog>
  );
}
