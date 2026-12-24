import React, { useEffect, useState } from 'react';
import { Autocomplete, Box, Chip, CircularProgress, Stack, TextField, Typography, alpha, useTheme } from '@mui/material';
import { AbonentLookupItem, MONO_FONT, fetchLiveAbonentByAccount, formatUzs, lookupAbonents } from 'services/courtPostalTarget.service';

interface AbonentLookupPickerProps {
  value: AbonentLookupItem | null;
  onSelect: (abonent: AbonentLookupItem | null) => void;
  endpoint?: '/court-sessions/abonent-lookup' | '/postal-dispatches/abonent-lookup';
  label?: string;
  helperText?: string;
}

export default function AbonentLookupPicker({
  value,
  onSelect,
  endpoint = '/court-sessions/abonent-lookup',
  label = 'Abonentni qidirish (hisob raqami, F.I.Sh. yoki ID)',
  helperText = 'Pilot abonent hisob raqamini yoki F.I.Sh. kiriting (kamida 2 ta belgi)'
}: AbonentLookupPickerProps) {
  const theme = useTheme();
  const [inputValue, setInputValue] = useState('');
  const [options, setOptions] = useState<AbonentLookupItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const trimmed = inputValue.trim();
    if (trimmed.length < 2) {
      setOptions(value ? [value] : []);
      return undefined;
    }

    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const found = await lookupAbonents(trimmed, endpoint);
        if (active) {
          setOptions(found);
        }
      } catch {
        if (active) setOptions([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 280);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [inputValue, endpoint, value]);

  const handleChange = async (_: React.SyntheticEvent, selected: AbonentLookupItem | null) => {
    onSelect(selected);
    if (selected?.accountNumber && selected.debtAmount === undefined) {
      const live = await fetchLiveAbonentByAccount(selected.accountNumber);
      if (live && live.debtAmount !== undefined) {
        onSelect({
          ...selected,
          debtAmount: live.debtAmount,
          address: selected.address || live.address,
          mahallaName: selected.mahallaName || live.mahallaName
        });
      }
    }
  };

  return (
    <Autocomplete
      value={value}
      options={options}
      loading={loading}
      filterOptions={(x) => x}
      isOptionEqualToValue={(opt, val) => opt.abonentId === val.abonentId}
      getOptionLabel={(opt) => `${opt.accountNumber} — ${opt.fullName || `ID: ${opt.abonentId}`}`}
      onInputChange={(_, newInput) => setInputValue(newInput)}
      onChange={handleChange}
      noOptionsText={
        inputValue.trim().length < 2 ? 'Qidirish uchun kamida 2 ta belgi yozing' : 'Abonent topilmadi — quyida qo‘lda kiritishingiz mumkin'
      }
      renderOption={(props, opt) => (
        <Box
          component="li"
          {...props}
          key={`${opt.abonentId}-${opt.accountNumber}`}
          sx={{
            py: 1,
            px: 1.5,
            borderBottom: `1px solid ${theme.palette.divider}`
          }}
        >
          <Stack spacing={0.4} sx={{ width: '100%' }}>
            <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {opt.fullName || 'F.I.Sh. ko‘rsatilmagan'}
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  fontFamily: MONO_FONT,
                  px: 0.8,
                  py: 0.2,
                  borderRadius: 1,
                  bgcolor: alpha(theme.palette.primary.main, 0.12),
                  color: 'primary.main',
                  fontWeight: 600
                }}
              >
                {opt.accountNumber}
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="caption" color="text.secondary">
                {opt.address || opt.mahallaName || `ID: ${opt.abonentId}`}
              </Typography>
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                {!opt.electricityAccountNumber && (
                  <Chip label="Elektr raqamsiz" size="small" variant="outlined" color="warning" sx={{ height: 20, fontSize: '0.68rem' }} />
                )}
                {opt.debtAmount !== undefined && (
                  <Typography variant="caption" sx={{ fontFamily: MONO_FONT, fontWeight: 600, color: 'error.main' }}>
                    {formatUzs(opt.debtAmount)}
                  </Typography>
                )}
              </Stack>
            </Stack>
          </Stack>
        </Box>
      )}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          helperText={helperText}
          size="small"
          slotProps={{
            ...params.slotProps,
            input: {
              ...params.slotProps.input,
              endAdornment: (
                <>
                  {loading ? <CircularProgress color="inherit" size={18} /> : null}
                  {params.slotProps.input.endAdornment}
                </>
              )
            }
          }}
        />
      )}
    />
  );
}
