import React, { useState } from 'react';
import { Box, Button, Container, IconButton, Menu, MenuItem, Stack, Tooltip, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { KeyboardArrowDown } from '@mui/icons-material';
import { IconDashboard, IconLogin, IconMoon, IconSun } from '@tabler/icons-react';

import useCustomizationStore from 'store/customizationStore';
import { languageOptions } from 'store/constant';
import { LandingTokens } from './landingThemeTokens';

interface LandingHeaderProps {
  tokens: LandingTokens;
  existingToken?: string;
  onScrollToSection: (id: string) => void;
  onScrollToLogin: () => void;
}

export default function LandingHeader({ tokens, existingToken, onScrollToSection, onScrollToLogin }: LandingHeaderProps) {
  const { isDark, bgCard, borderCard, primaryAccent, mintGlow, textTitle, textMuted } = tokens;
  const { i18n } = useTranslation();
  const { setCustomization, language, setLanguage } = useCustomizationStore();
  const [langAnchorEl, setLangAnchorEl] = useState<HTMLElement | null>(null);

  const currentLangObj = languageOptions.find((l) => l.value === language) || languageOptions[0];

  const handleToggleTheme = () => {
    setCustomization({ mode: isDark ? 'light' : 'dark' });
  };

  const handleLanguageChange = (val: string) => {
    setLanguage(val);
    i18n.changeLanguage(val);
    setLangAnchorEl(null);
  };

  return (
    <Box
      component="header"
      sx={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        width: '100%',
        zIndex: 1300,
        bgcolor: isDark ? 'rgba(6, 19, 14, 0.92)' : 'rgba(255, 255, 255, 0.94)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        borderBottom: `1px solid ${borderCard}`,
        boxShadow: isDark ? '0 4px 20px rgba(0,0,0,0.45)' : '0 2px 14px rgba(0,0,0,0.05)',
        py: 1.5,
        transition: 'all 0.25s ease'
      }}
    >
      <Container maxWidth="xl">
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ minHeight: '44px' }}>
          <Box component={RouterLink} to="/" sx={{ display: 'flex', alignItems: 'center', textDecoration: 'none', py: 0.5 }}>
            <Box
              component="img"
              src={isDark ? '/images/greenzone-logo-dark.png' : '/images/greenzone-logo-full.png'}
              alt="GreenZone"
              sx={{
                height: { xs: 28, sm: 34 },
                width: 'auto',
                display: 'block',
                objectFit: 'contain',
                filter: isDark
                  ? 'drop-shadow(0 0 1px rgba(255,255,255,0.8)) drop-shadow(0 2px 10px rgba(16,185,129,0.35))'
                  : 'drop-shadow(0 1px 3px rgba(0,0,0,0.06))',
                transition: 'filter 0.3s ease'
              }}
            />
          </Box>

          <Stack direction="row" spacing={{ md: 4, lg: 5 }} sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center' }}>
            {[
              { label: 'Tizim haqida', id: 'haqida' },
              { label: 'Imkoniyatlar', id: 'muammolar' },
              { label: 'Jarayon', id: 'ish-oqimi' },
              { label: 'Aloqa', id: 'aloqa' }
            ].map((item) => (
              <Typography
                key={item.id}
                onClick={() => onScrollToSection(item.id)}
                sx={{
                  color: textMuted,
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '0.94rem',
                  px: 0.5,
                  py: 0.5,
                  transition: 'color 0.2s ease',
                  '&:hover': { color: mintGlow }
                }}
              >
                {item.label}
              </Typography>
            ))}
          </Stack>

          <Stack direction="row" spacing={{ xs: 1.5, sm: 2 }} alignItems="center">
            <Button
              size="small"
              onClick={(e: React.MouseEvent<HTMLButtonElement>) => setLangAnchorEl(e.currentTarget)}
              sx={{
                color: textTitle,
                textTransform: 'none',
                borderRadius: '24px',
                px: 1.6,
                py: 0.65,
                fontSize: '0.84rem',
                fontWeight: 600,
                whiteSpace: 'nowrap',
                border: `1px solid ${borderCard}`,
                bgcolor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
                boxShadow: isDark ? 'none' : '0 1px 4px rgba(0,0,0,0.04)',
                '&:hover': {
                  bgcolor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.04)',
                  borderColor: primaryAccent
                }
              }}
              endIcon={<KeyboardArrowDown sx={{ fontSize: 16 }} />}
            >
              <Box
                component="span"
                className={`fi fi-${currentLangObj.img}`}
                style={{ width: 18, height: 13, marginRight: 6, borderRadius: '2px' }}
              />
              {currentLangObj.label}
            </Button>
            <Menu
              anchorEl={langAnchorEl}
              open={Boolean(langAnchorEl)}
              onClose={() => setLangAnchorEl(null)}
              PaperProps={{
                sx: {
                  bgcolor: bgCard,
                  border: `1px solid ${borderCard}`,
                  borderRadius: '14px',
                  boxShadow: '0 8px 30px rgba(0,0,0,0.15)',
                  mt: 1
                }
              }}
            >
              {languageOptions.map((opt) => (
                <MenuItem
                  key={opt.value}
                  onClick={() => handleLanguageChange(opt.value)}
                  selected={language === opt.value}
                  sx={{ display: 'flex', gap: 1.5, fontSize: '0.88rem', fontWeight: 600, color: textTitle }}
                >
                  <Box component="span" className={`fi fi-${opt.img}`} style={{ width: 18, height: 14, borderRadius: '2px' }} />
                  {opt.label}
                </MenuItem>
              ))}
            </Menu>

            <Tooltip title={isDark ? 'Yorug‘ rejimga o‘tish' : 'Qorong‘u rejimga o‘tish'}>
              <IconButton
                onClick={handleToggleTheme}
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: '50%',
                  border: `1.5px solid ${isDark ? 'rgba(52, 211, 153, 0.4)' : 'rgba(16, 185, 129, 0.28)'}`,
                  bgcolor: isDark ? 'rgba(16, 185, 129, 0.12)' : '#FFFFFF',
                  color: textTitle,
                  boxShadow: isDark ? '0 2px 10px rgba(0,0,0,0.45), inset 0 0 8px rgba(16, 185, 129, 0.1)' : '0 2px 8px rgba(0,0,0,0.06)',
                  transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  '&:hover': {
                    bgcolor: isDark ? 'rgba(16, 185, 129, 0.24)' : 'rgba(16, 185, 129, 0.08)',
                    borderColor: primaryAccent,
                    transform: 'scale(1.06)'
                  }
                }}
              >
                {isDark ? <IconSun size={20} color="#f59e0b" /> : <IconMoon size={20} color="#059669" />}
              </IconButton>
            </Tooltip>

            {existingToken ? (
              <Button
                component={RouterLink}
                to="/"
                variant="contained"
                size="small"
                startIcon={<IconDashboard size={18} />}
                sx={{
                  bgcolor: primaryAccent,
                  color: '#fff',
                  borderRadius: '24px',
                  textTransform: 'none',
                  fontWeight: 700,
                  px: 2.8,
                  py: 0.8,
                  boxShadow: '0 4px 14px rgba(16, 185, 129, 0.4)',
                  '&:hover': { bgcolor: '#059669' }
                }}
              >
                Dashboard
              </Button>
            ) : (
              <Button
                onClick={onScrollToLogin}
                variant="contained"
                size="small"
                startIcon={<IconLogin size={18} />}
                sx={{
                  bgcolor: primaryAccent,
                  color: '#fff',
                  borderRadius: '24px',
                  textTransform: 'none',
                  fontWeight: 700,
                  px: { xs: 2.2, sm: 2.8 },
                  py: 0.85,
                  fontSize: '0.9rem',
                  whiteSpace: 'nowrap',
                  boxShadow: '0 4px 14px rgba(16, 185, 129, 0.4)',
                  '&:hover': { bgcolor: '#059669', boxShadow: '0 6px 20px rgba(16, 185, 129, 0.5)' }
                }}
              >
                Kirish
              </Button>
            )}
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
}
