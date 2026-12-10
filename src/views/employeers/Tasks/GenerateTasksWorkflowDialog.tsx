import React, { useEffect, useMemo, useState } from 'react';
import {
  AddOutlined,
  BoltOutlined,
  CalculateOutlined,
  CheckBox,
  CheckBoxOutlineBlank,
  CloseOutlined,
  DeleteOutlined,
  PhoneOutlined,
  PlayArrowOutlined,
  SaveOutlined
} from '@mui/icons-material';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  Grid,
  IconButton,
  InputLabel,
  List,
  ListItemButton,
  ListItemText,
  MenuItem,
  Paper,
  Radio,
  RadioGroup,
  Select,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  alpha,
  useTheme
} from '@mui/material';
import {
  CountMode,
  ISpecialTaskWorkflow,
  ITaskGenerationConfig,
  ITaskGenerationResult,
  LimitMode,
  SortByMode,
  TaskGenerationType,
  useTasksStore
} from './useTasksStore';

const DEFAULT_DRAFT: ITaskGenerationConfig & { name: string; description: string } = {
  name: 'Yangi workflow',
  description: '',
  mahallaIds: [],
  types: ['electricity', 'phone'],
  limitMode: 'per_type',
  countMode: 'cap',
  totalLimit: 100,
  electricityLimit: 50,
  phoneLimit: 50,
  syncExisting: true,
  excludeUnassignedMahallas: true,
  sortBy: 'debt_desc'
};

function formatLimitBadge(wf: ISpecialTaskWorkflow): string {
  if (wf.limitMode === 'unlimited') return 'Cheklovsiz';
  const suffix = wf.countMode === 'cap' ? 'chegara' : "qo'shimcha";
  if (wf.limitMode === 'per_type') {
    const parts: string[] = [];
    if (wf.types.includes('electricity')) parts.push(`E:${wf.electricityLimit ?? '∞'}`);
    if (wf.types.includes('phone')) parts.push(`T:${wf.phoneLimit ?? '∞'}`);
    return `${parts.join(' / ')} (${suffix})`;
  }
  return `Jami: ${wf.totalLimit ?? '∞'} (${suffix})`;
}

function GenerateTasksWorkflowDialog() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const {
    openWorkflowDialog,
    setOpenWorkflowDialog,
    workflows,
    workflowsLoading,
    fetchWorkflows,
    createWorkflow,
    updateWorkflow,
    deleteWorkflow,
    previewGenerateTasks,
    triggerGenerateTasks,
    mahallalar,
    fetchMahallas
  } = useTasksStore();

  const [selectedId, setSelectedId] = useState<string | 'new'>('new');
  const [name, setName] = useState(DEFAULT_DRAFT.name);
  const [description, setDescription] = useState(DEFAULT_DRAFT.description);
  const [mahallaIds, setMahallaIds] = useState<number[]>(DEFAULT_DRAFT.mahallaIds);
  const [types, setTypes] = useState<TaskGenerationType[]>(DEFAULT_DRAFT.types);
  const [limitMode, setLimitMode] = useState<LimitMode>(DEFAULT_DRAFT.limitMode);
  const [countMode, setCountMode] = useState<CountMode>(DEFAULT_DRAFT.countMode);
  const [totalLimit, setTotalLimit] = useState<string>('100');
  const [electricityLimit, setElectricityLimit] = useState<string>('50');
  const [phoneLimit, setPhoneLimit] = useState<string>('50');
  const [syncExisting, setSyncExisting] = useState<boolean>(true);
  const [excludeUnassignedMahallas, setExcludeUnassignedMahallas] = useState<boolean>(true);
  const [sortBy, setSortBy] = useState<SortByMode>('debt_desc');

  const [preview, setPreview] = useState<ITaskGenerationResult | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!openWorkflowDialog) return;
    if (mahallalar.length === 0) {
      fetchMahallas();
    }
    fetchWorkflows().then((list) => {
      if (list.length > 0) {
        applyWorkflowToForm(list[0]);
      } else {
        handleNewWorkflow();
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openWorkflowDialog]);

  const applyWorkflowToForm = (wf: ISpecialTaskWorkflow) => {
    setSelectedId(wf._id);
    setName(wf.name);
    setDescription(wf.description || '');
    setMahallaIds(wf.mahallaIds || []);
    setTypes(wf.types?.length ? wf.types : ['electricity', 'phone']);
    setLimitMode(wf.limitMode || 'per_type');
    setCountMode(wf.countMode || 'cap');
    setTotalLimit(wf.totalLimit !== null && wf.totalLimit !== undefined ? String(wf.totalLimit) : '');
    setElectricityLimit(
      wf.electricityLimit !== null && wf.electricityLimit !== undefined ? String(wf.electricityLimit) : ''
    );
    setPhoneLimit(wf.phoneLimit !== null && wf.phoneLimit !== undefined ? String(wf.phoneLimit) : '');
    setSyncExisting(wf.syncExisting !== false);
    setExcludeUnassignedMahallas(wf.excludeUnassignedMahallas ?? true);
    setSortBy(wf.sortBy || 'debt_desc');
    setPreview(null);
  };

  const handleNewWorkflow = () => {
    setSelectedId('new');
    setName(DEFAULT_DRAFT.name);
    setDescription('');
    setMahallaIds([]);
    setTypes(['electricity', 'phone']);
    setLimitMode('per_type');
    setCountMode('cap');
    setTotalLimit('100');
    setElectricityLimit('50');
    setPhoneLimit('50');
    setSyncExisting(true);
    setExcludeUnassignedMahallas(true);
    setSortBy('debt_desc');
    setPreview(null);
  };

  const selectedMahallaObjects = useMemo(() => {
    const idSet = new Set(mahallaIds);
    return mahallalar.filter((m) => idSet.has(m.id));
  }, [mahallalar, mahallaIds]);

  const buildConfigPayload = (): ITaskGenerationConfig => ({
    workflowId: selectedId !== 'new' ? selectedId : undefined,
    mahallaIds,
    types,
    limitMode,
    countMode,
    totalLimit: totalLimit.trim() === '' ? null : Math.max(0, Number(totalLimit)),
    electricityLimit: electricityLimit.trim() === '' ? null : Math.max(0, Number(electricityLimit)),
    phoneLimit: phoneLimit.trim() === '' ? null : Math.max(0, Number(phoneLimit)),
    syncExisting,
    excludeUnassignedMahallas,
    sortBy
  });

  const handleToggleType = (target: TaskGenerationType) => {
    setPreview(null);
    if (types.includes(target)) {
      if (types.length === 1) return; // Kamida 1 ta tur tanlangan bo'lishi kerak
      setTypes(types.filter((t) => t !== target));
    } else {
      setTypes([...types, target]);
    }
  };

  const handlePreview = async () => {
    setPreviewLoading(true);
    try {
      const res = await previewGenerateTasks(buildConfigPayload());
      if (res) setPreview(res);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      const payload = {
        ...buildConfigPayload(),
        name: name.trim(),
        description: description.trim() || undefined
      };
      if (selectedId === 'new') {
        const created = await createWorkflow(payload);
        if (created) applyWorkflowToForm(created);
      } else {
        const updated = await updateWorkflow(selectedId, payload);
        if (updated) applyWorkflowToForm(updated);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const ok = await deleteWorkflow(id);
    if (ok && selectedId === id) {
      const remaining = workflows.filter((w) => w._id !== id);
      if (remaining.length > 0) {
        applyWorkflowToForm(remaining[0]);
      } else {
        handleNewWorkflow();
      }
    }
  };

  const handleRun = async () => {
    setRunning(true);
    try {
      const res = await triggerGenerateTasks(buildConfigPayload());
      if (res) {
        setOpenWorkflowDialog(false);
      }
    } finally {
      setRunning(false);
    }
  };

  return (
    <Dialog
      open={openWorkflowDialog}
      onClose={() => !running && setOpenWorkflowDialog(false)}
      maxWidth="lg"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 2,
          overflow: 'hidden'
        }
      }}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid',
          borderColor: 'divider',
          py: 1.75,
          px: 2.5
        }}
      >
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700 }}>
            Debitorlardan maxsus topshiriqlarni yuklash (Workflow)
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Mahalla, tur va har bir nazoratchi uchun aniq limitlar asosida topshiriqlarni taqsimlash
          </Typography>
        </Box>
        <IconButton onClick={() => setOpenWorkflowDialog(false)} disabled={running} size="small">
          <CloseOutlined />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 0 }}>
        <Grid container sx={{ minHeight: 540 }}>
          {/* Chap panel: Saqlangan workflowlar ro'yxati */}
          <Grid
            size={{ xs: 12, md: 3.5 }}
            sx={{
              borderRight: { md: '1px solid' },
              borderBottom: { xs: '1px solid', md: 'none' },
              borderColor: 'divider',
              bgcolor: isDark ? alpha(theme.palette.common.white, 0.02) : alpha(theme.palette.grey[500], 0.04),
              p: 2,
              display: 'flex',
              flexDirection: 'column',
              gap: 1.5
            }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Typography variant="subtitle2" sx={{ fontWeight: 700, textTransform: 'uppercase', fontSize: 11 }}>
                Workflowlar ({workflows.length})
              </Typography>
              <Button
                size="small"
                startIcon={<AddOutlined />}
                onClick={handleNewWorkflow}
                sx={{ textTransform: 'none', fontWeight: 600 }}
              >
                Yangi
              </Button>
            </Stack>

            {workflowsLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                <CircularProgress size={24} />
              </Box>
            ) : (
              <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {workflows.map((wf) => {
                  const isSelected = selectedId === wf._id;
                  return (
                    <ListItemButton
                      key={wf._id}
                      selected={isSelected}
                      onClick={() => applyWorkflowToForm(wf)}
                      sx={{
                        borderRadius: 1.5,
                        border: '1px solid',
                        borderColor: isSelected ? 'primary.main' : 'divider',
                        bgcolor: isSelected ? alpha(theme.palette.primary.main, 0.08) : 'background.paper',
                        alignItems: 'flex-start',
                        p: 1.25
                      }}
                    >
                      <ListItemText
                        primary={
                          <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={0.5}>
                            <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
                              {wf.name}
                            </Typography>
                            {workflows.length > 1 && (
                              <IconButton
                                size="small"
                                color="error"
                                onClick={(e) => handleDelete(wf._id, e)}
                                sx={{ p: 0.25 }}
                              >
                                <DeleteOutlined sx={{ fontSize: 16 }} />
                              </IconButton>
                            )}
                          </Stack>
                        }
                        secondary={
                          <Box sx={{ mt: 0.75, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                            <Typography variant="caption" color="text.secondary">
                              {formatLimitBadge(wf)}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {wf.mahallaIds?.length ? `${wf.mahallaIds.length} ta mahalla` : 'Barcha mahallalar'}
                            </Typography>
                            {wf.lastRunSummary && (
                              <Typography variant="caption" color="primary.main" sx={{ fontWeight: 600 }}>
                                Oxirgi: +{wf.lastRunSummary.totalAdded} ta
                              </Typography>
                            )}
                          </Box>
                        }
                      />
                    </ListItemButton>
                  );
                })}
              </List>
            )}
          </Grid>

          {/* O'ng panel: Filtrlar va Oldindan ko'rish */}
          <Grid size={{ xs: 12, md: 8.5 }} sx={{ p: 2.5, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Alert severity="info" sx={{ py: 0.5 }}>
              Har bir nazoratchiga <strong>{"faqat o'ziga biriktirilgan mahallalardagi"}</strong> debitorlardan topshiriq
              beriladi. Agar debitorlarda topshiriq yetarli {"bo'lmasa"}, faqat mavjudlari yuklanadi.
            </Alert>

            <Grid container spacing={2}>
              {/* Workflow nomi */}
              <Grid size={{ xs: 12, sm: 7 }}>
                <TextField
                  label="Workflow nomi"
                  size="small"
                  fullWidth
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </Grid>

              {/* Saralash */}
              <Grid size={{ xs: 12, sm: 5 }}>
                <FormControl size="small" fullWidth>
                  <InputLabel>Debitorlarni tanlash tartibi</InputLabel>
                  <Select
                    label="Debitorlarni tanlash tartibi"
                    value={sortBy}
                    onChange={(e) => {
                      setSortBy(e.target.value as SortByMode);
                      setPreview(null);
                    }}
                  >
                    <MenuItem value="debt_desc">Eng katta qarzdorlardan</MenuItem>
                    <MenuItem value="debt_asc">Eng kichik qarzdorlardan</MenuItem>
                    <MenuItem value="newest">Eng yangi qo'shilganlardan</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              {/* Mahallalar filtri */}
              <Grid size={{ xs: 12 }}>
                <Autocomplete
                  multiple
                  disableCloseOnSelect
                  size="small"
                  options={mahallalar}
                  value={selectedMahallaObjects}
                  onChange={(_, newValue) => {
                    setMahallaIds(newValue.map((m) => m.id));
                    setPreview(null);
                  }}
                  getOptionLabel={(option) =>
                    `${option.name}${
                      option.biriktirilganNazoratchi?.inspector_name
                        ? ` (${option.biriktirilganNazoratchi.inspector_name})`
                        : ' (Biriktirilmagan)'
                    }`
                  }
                  renderOption={(props, option, { selected }) => (
                    <li {...props} key={option.id}>
                      <Checkbox
                        icon={<CheckBoxOutlineBlank fontSize="small" />}
                        checkedIcon={<CheckBox fontSize="small" />}
                        style={{ marginRight: 8 }}
                        checked={selected}
                      />
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {option.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Nazoratchi: {option.biriktirilganNazoratchi?.inspector_name || 'Biriktirilmagan'}
                        </Typography>
                      </Box>
                    </li>
                  )}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Mahallalar (bo'sh qoldirilsa — barcha mahallalar)"
                      placeholder="Mahallani tanlang..."
                    />
                  )}
                />
              </Grid>

              {/* Topshiriq turlari */}
              <Grid size={{ xs: 12, sm: 5 }}>
                <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
                  Topshiriq turlari
                </Typography>
                <Stack direction="row" spacing={1}>
                  <Chip
                    icon={<BoltOutlined />}
                    label="Elektr (ETK)"
                    clickable
                    color={types.includes('electricity') ? 'warning' : 'default'}
                    variant={types.includes('electricity') ? 'filled' : 'outlined'}
                    onClick={() => handleToggleType('electricity')}
                    sx={{ fontWeight: 600 }}
                  />
                  <Chip
                    icon={<PhoneOutlined />}
                    label="Telefon"
                    clickable
                    color={types.includes('phone') ? 'info' : 'default'}
                    variant={types.includes('phone') ? 'filled' : 'outlined'}
                    onClick={() => handleToggleType('phone')}
                    sx={{ fontWeight: 600 }}
                  />
                </Stack>
              </Grid>

              {/* Limit rejimi */}
              <Grid size={{ xs: 12, sm: 7 }}>
                <Typography variant="subtitle2" sx={{ mb: 0.5, fontWeight: 600 }}>
                  Nazoratchi boshiga limit rejimi
                </Typography>
                <RadioGroup
                  row
                  value={limitMode}
                  onChange={(e) => {
                    setLimitMode(e.target.value as LimitMode);
                    setPreview(null);
                  }}
                >
                  <FormControlLabel value="total" control={<Radio size="small" />} label="Umumiy (farqi yo'q)" />
                  <FormControlLabel value="per_type" control={<Radio size="small" />} label="Tur bo'yicha" />
                  <FormControlLabel value="unlimited" control={<Radio size="small" />} label="Cheklovsiz" />
                </RadioGroup>
              </Grid>

              {/* Limit qiymatlari va hisoblash usuli */}
              {limitMode !== 'unlimited' && (
                <>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormControl size="small" fullWidth>
                      <InputLabel>Hisoblash usuli</InputLabel>
                      <Select
                        label="Hisoblash usuli"
                        value={countMode}
                        onChange={(e) => {
                          setCountMode(e.target.value as CountMode);
                          setPreview(null);
                        }}
                      >
                        <MenuItem value="cap">
                          Mavjud faol topshiriqlar bilan chegara (masalan, 90 + 10 = 100)
                        </MenuItem>
                        <MenuItem value="add">
                          Yangi qo'shiladiganlar soni (masalan, 90 + 100 = 190)
                        </MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>

                  {limitMode === 'total' ? (
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        label="Nazoratchiga jami topshiriq soni"
                        type="number"
                        size="small"
                        fullWidth
                        inputProps={{ min: 0 }}
                        value={totalLimit}
                        onChange={(e) => {
                          setTotalLimit(e.target.value);
                          setPreview(null);
                        }}
                      />
                    </Grid>
                  ) : (
                    <>
                      {types.includes('electricity') && (
                        <Grid size={{ xs: 6, sm: 3 }}>
                          <TextField
                            label="Elektr limiti"
                            type="number"
                            size="small"
                            fullWidth
                            inputProps={{ min: 0 }}
                            value={electricityLimit}
                            onChange={(e) => {
                              setElectricityLimit(e.target.value);
                              setPreview(null);
                            }}
                          />
                        </Grid>
                      )}
                      {types.includes('phone') && (
                        <Grid size={{ xs: 6, sm: 3 }}>
                          <TextField
                            label="Telefon limiti"
                            type="number"
                            size="small"
                            fullWidth
                            inputProps={{ min: 0 }}
                            value={phoneLimit}
                            onChange={(e) => {
                              setPhoneLimit(e.target.value);
                              setPreview(null);
                            }}
                          />
                        </Grid>
                      )}
                    </>
                  )}
                </>
              )}

              {/* Qo'shimcha switchlar */}
              <Grid size={{ xs: 12 }}>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <FormControlLabel
                    control={
                      <Switch
                        size="small"
                        checked={syncExisting}
                        onChange={(e) => setSyncExisting(e.target.checked)}
                      />
                    }
                    label={
                      <Typography variant="body2">
                        Mavjud topshiriqlarning ism va nazoratchisini sinxronlash
                      </Typography>
                    }
                  />
                  <FormControlLabel
                    control={
                      <Switch
                        size="small"
                        checked={excludeUnassignedMahallas}
                        onChange={(e) => {
                          setExcludeUnassignedMahallas(e.target.checked);
                          setPreview(null);
                        }}
                      />
                    }
                    label={
                      <Typography variant="body2">{"Nazoratchisiz mahallalarni o'tkazib yuborish"}</Typography>
                    }
                  />
                </Stack>
              </Grid>
            </Grid>

            <Divider />

            {/* Preview bo'limi */}
            <Box>
              <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                  {"Oldindan ko'rish (Nazoratchilar kesimida)"}
                </Typography>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={previewLoading ? <CircularProgress size={16} /> : <CalculateOutlined />}
                  onClick={handlePreview}
                  disabled={previewLoading || running}
                  sx={{ textTransform: 'none', fontWeight: 600 }}
                >
                  Hisoblash (Preview)
                </Button>
              </Stack>

              {preview && (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    <Chip
                      label={`Jami qo'shiladi: ${preview.totalAdded} ta`}
                      color="primary"
                      size="small"
                      sx={{ fontWeight: 700 }}
                    />
                    <Chip
                      label={`Elektr: +${preview.addedElectricityTasks}`}
                      color="warning"
                      variant="outlined"
                      size="small"
                    />
                    <Chip
                      label={`Telefon: +${preview.addedPhoneTasks}`}
                      color="info"
                      variant="outlined"
                      size="small"
                    />
                    <Chip label={`Nazoratchilar: ${preview.inspectorCount} ta`} size="small" />
                  </Stack>

                  <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 230 }}>
                    <Table size="small" stickyHeader>
                      <TableHead>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 700 }}>Nazoratchi</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Mahallalar</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700 }}>
                            Mavjud faol (E/T)
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700 }}>
                            Debitorlarda (E/T)
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700 }}>
                            {"Qo'shiladi (+E/+T)"}
                          </TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700 }}>
                            Yakuniy jami
                          </TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {preview.perInspector.map((row) => (
                          <TableRow key={row.inspectorId} hover>
                            <TableCell sx={{ fontWeight: 600 }}>{row.inspectorName}</TableCell>
                            <TableCell>
                              <Tooltip title={row.mahallaNames.join(', ')}>
                                <Typography variant="caption" noWrap sx={{ maxWidth: 160, display: 'block' }}>
                                  {row.mahallaNames.length} ta: {row.mahallaNames.join(', ')}
                                </Typography>
                              </Tooltip>
                            </TableCell>
                            <TableCell align="right">
                              {row.existingActive.total} ({row.existingActive.electricity}/{row.existingActive.phone})
                            </TableCell>
                            <TableCell align="right">
                              {row.availableInDebitors.total} ({row.availableInDebitors.electricity}/
                              {row.availableInDebitors.phone})
                            </TableCell>
                            <TableCell align="right">
                              <Typography
                                variant="body2"
                                sx={{
                                  fontWeight: 700,
                                  color: row.willAdd.total > 0 ? 'success.main' : 'text.secondary'
                                }}
                              >
                                +{row.willAdd.total} (+{row.willAdd.electricity}/+{row.willAdd.phone})
                              </Typography>
                            </TableCell>
                            <TableCell align="right" sx={{ fontWeight: 700 }}>
                              {row.projectedTotal.total}
                            </TableCell>
                          </TableRow>
                        ))}
                        {preview.perInspector.length === 0 && (
                          <TableRow>
                            <TableCell colSpan={6} align="center" sx={{ py: 2, color: 'text.secondary' }}>
                              {"Tanlangan filtrlar bo'yicha nazoratchilar topilmadi"}
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Box>
              )}
            </Box>
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions
        sx={{
          px: 2.5,
          py: 1.75,
          borderTop: '1px solid',
          borderColor: 'divider',
          justifyContent: 'space-between'
        }}
      >
        <Button onClick={() => setOpenWorkflowDialog(false)} disabled={running} color="inherit">
          Bekor qilish
        </Button>

        <Stack direction="row" spacing={1.25}>
          <Button
            variant="outlined"
            startIcon={saving ? <CircularProgress size={16} /> : <SaveOutlined />}
            onClick={handleSave}
            disabled={saving || running || !name.trim()}
            sx={{ textTransform: 'none', fontWeight: 600 }}
          >
            {selectedId === 'new' ? 'Yangi workflow sifatida saqlash' : 'Workflowni saqlash'}
          </Button>
          <Button
            variant="contained"
            color="primary"
            startIcon={running ? <CircularProgress size={16} color="inherit" /> : <PlayArrowOutlined />}
            onClick={handleRun}
            disabled={running || saving}
            sx={{ textTransform: 'none', fontWeight: 700, px: 2.5 }}
          >
            Ishga tushirish (Yuklash)
          </Button>
        </Stack>
      </DialogActions>
    </Dialog>
  );
}

export default GenerateTasksWorkflowDialog;
