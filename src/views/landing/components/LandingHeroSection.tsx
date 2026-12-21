import React from 'react';
import {
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  Container,
  Grid,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import { IconArrowRight, IconBrandTelegram, IconEye, IconEyeOff, IconShieldCheck, IconSparkles } from '@tabler/icons-react';

import { GoogleLoginButton } from '../../pages/authentication3/GoogleLoginButton';
import { LandingTokens } from './landingThemeTokens';
import { LoginValues } from '../hooks/useLandingAuth';

interface LandingHeroSectionProps {
  tokens: LandingTokens;
  loginValues: LoginValues;
  setLoginValues: React.Dispatch<React.SetStateAction<LoginValues>>;
  showPassword: boolean;
  setShowPassword: React.Dispatch<React.SetStateAction<boolean>>;
  isSubmitting: boolean;
  loginSectionRef: React.RefObject<HTMLDivElement | null>;
  onLoginSubmit: (e: React.FormEvent<HTMLFormElement>) => void | Promise<void>;
  onScrollToLogin: () => void;
  onScrollToSection: (id: string) => void;
}

export default function LandingHeroSection({
  tokens,
  loginValues,
  setLoginValues,
  showPassword,
  setShowPassword,
  isSubmitting,
  loginSectionRef,
  onLoginSubmit,
  onScrollToLogin,
  onScrollToSection
}: LandingHeroSectionProps) {
  const { isDark, bgCard, borderCard, primaryAccent, mintGlow, textTitle, textMuted } = tokens;

  return (
    <Container maxWidth="xl" sx={{ pt: { xs: 11, md: 14 }, pb: { xs: 5, md: 8 }, position: 'relative', zIndex: 1 }}>
      <Grid container spacing={{ xs: 4, lg: 6 }} sx={{ alignItems: 'center' }}>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Chip
            icon={<IconSparkles size={16} color={primaryAccent} />}
            label="Chiqindi xizmatlari korxonalari uchun yagona raqamli tizim"
            sx={{
              bgcolor: isDark ? 'rgba(16, 185, 129, 0.12)' : 'rgba(16, 185, 129, 0.08)',
              color: mintGlow,
              border: `1px solid ${borderCard}`,
              fontWeight: 700,
              fontSize: { xs: '0.75rem', sm: '0.85rem' },
              mb: 2.5,
              px: 1,
              py: 2.2,
              borderRadius: '30px'
            }}
          />

          <Typography
            variant="h1"
            sx={{
              fontWeight: 900,
              fontSize: { xs: '2.2rem', sm: '3rem', md: '3.6rem' },
              lineHeight: { xs: 1.15, sm: 1.12 },
              letterSpacing: '-0.03em',
              mb: 2.5,
              color: textTitle
            }}
          >
            Korxonaning butun ish mexanizmini{' '}
            <Box
              component="span"
              sx={{
                background: isDark
                  ? 'linear-gradient(135deg, #10B981 0%, #6EE7B7 100%)'
                  : 'linear-gradient(135deg, #059669 0%, #10B981 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                display: 'inline-block'
              }}
            >
              yagona raqamli tizimga
            </Box>{' '}
            birlashtiramiz.
          </Typography>

          <Typography
            variant="body1"
            sx={{ fontSize: { xs: '1rem', md: '1.2rem' }, lineHeight: 1.6, color: textMuted, maxWidth: '680px', mb: 4 }}
          >
            GreenZone faqat ayrim amallarni bajarish dasturi emas. Bu nazoratchilar, ofis billing xodimlari, TozaMakon va HET
            integratsiyasi, elektron dalolatnomalar hamda tushumlarni yagona intizomda boshqaradigan to‘liq korxona ekotizimi.
          </Typography>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 5 }}>
            <Button
              onClick={onScrollToLogin}
              variant="contained"
              size="large"
              endIcon={<IconArrowRight size={20} />}
              sx={{
                bgcolor: primaryAccent,
                color: '#fff',
                borderRadius: '12px',
                textTransform: 'none',
                fontSize: '1.05rem',
                fontWeight: 700,
                py: 1.5,
                px: 3.5,
                boxShadow: '0 8px 24px rgba(16, 185, 129, 0.35)',
                '&:hover': { bgcolor: '#059669' }
              }}
            >
              Tizimga kirish
            </Button>

            <Button
              onClick={() => onScrollToSection('haqida')}
              variant="outlined"
              size="large"
              sx={{
                borderColor: borderCard,
                color: textTitle,
                borderRadius: '12px',
                textTransform: 'none',
                fontSize: '1.02rem',
                fontWeight: 600,
                py: 1.5,
                px: 3,
                bgcolor: isDark ? 'rgba(255, 255, 255, 0.03)' : '#FFFFFF',
                '&:hover': {
                  borderColor: primaryAccent,
                  bgcolor: isDark ? 'rgba(16, 185, 129, 0.1)' : 'rgba(16, 185, 129, 0.05)'
                }
              }}
            >
              Imkoniyatlar bilan tanishish
            </Button>
          </Stack>

          <Grid container spacing={2} sx={{ pt: 2, borderTop: `1px solid ${borderCard}` }}>
            {[
              { number: '100%', label: 'Telegram & Ofis integratsiyasi' },
              { number: '3x', label: 'Dalolatnomalar rasmiylashtirish tezligi' },
              { number: '+45%', label: 'Elektrga bog‘lash orqali tushum oshishi' }
            ].map((stat, i) => (
              <Grid size={{ xs: 4 }} key={i}>
                <Typography
                  variant="h3"
                  sx={{ fontWeight: 800, fontSize: { xs: '1.4rem', sm: '1.8rem' }, color: mintGlow, lineHeight: 1.1 }}
                >
                  {stat.number}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{ color: textMuted, fontSize: { xs: '0.72rem', sm: '0.82rem' }, fontWeight: 500, display: 'block', mt: 0.5 }}
                >
                  {stat.label}
                </Typography>
              </Grid>
            ))}
          </Grid>
        </Grid>

        <Grid size={{ xs: 12, lg: 5 }} ref={loginSectionRef}>
          <Card
            sx={{
              bgcolor: bgCard,
              backdropFilter: 'blur(20px)',
              borderRadius: '24px',
              border: `1.5px solid ${borderCard}`,
              boxShadow: isDark
                ? '0 24px 60px rgba(0, 0, 0, 0.6), 0 0 40px rgba(16, 185, 129, 0.15)'
                : '0 20px 50px rgba(0, 0, 0, 0.08), 0 0 30px rgba(16, 185, 129, 0.1)',
              p: { xs: 2.5, sm: 4 },
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            <Box
              sx={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: '4px',
                background: 'linear-gradient(90deg, #10B981, #0284c7, #10B981)'
              }}
            />

            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2.5 }}>
              <Box>
                <Typography variant="h4" sx={{ fontWeight: 800, color: textTitle, letterSpacing: '-0.01em' }}>
                  Tizimga kirish
                </Typography>
                <Typography variant="body2" sx={{ color: textMuted, mt: 0.3 }}>
                  GreenZone boshqaruv portaliga xodim hisobi bilan kirish
                </Typography>
              </Box>
              <Chip
                label="Xavfsiz kirish"
                size="small"
                icon={<IconShieldCheck size={16} color={primaryAccent} />}
                sx={{
                  bgcolor: isDark ? 'rgba(16, 185, 129, 0.15)' : 'rgba(16, 185, 129, 0.08)',
                  color: mintGlow,
                  fontWeight: 600,
                  fontSize: '0.72rem'
                }}
              />
            </Stack>

            <Box component="form" onSubmit={onLoginSubmit} noValidate>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, color: textTitle, mb: 0.8 }}>
                Foydalanuvchi nomi (Login)
              </Typography>
              <TextField
                fullWidth
                id="greenzone-login-username"
                name="username"
                placeholder="Loginni kiriting..."
                value={loginValues.username}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setLoginValues({ ...loginValues, username: e.target.value })}
                variant="outlined"
                autoComplete="username"
                sx={{
                  mb: 2.5,
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                    bgcolor: isDark ? 'rgba(0, 0, 0, 0.25)' : 'rgba(0, 0, 0, 0.02)',
                    color: textTitle,
                    '& fieldset': { borderColor: borderCard },
                    '&:hover fieldset': { borderColor: primaryAccent },
                    '&.Mui-focused fieldset': { borderColor: primaryAccent }
                  }
                }}
              />

              <Typography variant="subtitle2" sx={{ fontWeight: 600, color: textTitle, mb: 0.8 }}>
                Maxfiy parol
              </Typography>
              <TextField
                fullWidth
                id="greenzone-login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Parolingizni kiriting..."
                value={loginValues.password}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setLoginValues({ ...loginValues, password: e.target.value })}
                variant="outlined"
                autoComplete="current-password"
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          onMouseDown={(e: React.MouseEvent<HTMLButtonElement>) => e.preventDefault()}
                          edge="end"
                          aria-label={showPassword ? 'Parolni yashirish' : "Parolni ko'rsatish"}
                          sx={{ color: textMuted, '&:hover': { color: primaryAccent } }}
                        >
                          {showPassword ? <IconEyeOff size={20} /> : <IconEye size={20} />}
                        </IconButton>
                      </InputAdornment>
                    )
                  }
                }}
                sx={{
                  mb: 3,
                  '& .MuiOutlinedInput-root': {
                    borderRadius: '12px',
                    bgcolor: isDark ? 'rgba(0, 0, 0, 0.25)' : 'rgba(0, 0, 0, 0.02)',
                    color: textTitle,
                    '& fieldset': { borderColor: borderCard },
                    '&:hover fieldset': { borderColor: primaryAccent },
                    '&.Mui-focused fieldset': { borderColor: primaryAccent }
                  }
                }}
              />

              <Button
                type="submit"
                fullWidth
                disabled={isSubmitting}
                variant="contained"
                size="large"
                sx={{
                  bgcolor: primaryAccent,
                  color: '#fff',
                  borderRadius: '12px',
                  py: 1.4,
                  fontSize: '1rem',
                  fontWeight: 700,
                  textTransform: 'none',
                  boxShadow: '0 6px 20px rgba(16, 185, 129, 0.35)',
                  '&:hover': { bgcolor: '#059669' },
                  '&:disabled': { bgcolor: isDark ? '#1e3a32' : '#cbd5e1' }
                }}
              >
                {isSubmitting ? (
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <CircularProgress size={20} color="inherit" />
                    <span>Tekshirilmoqda...</span>
                  </Stack>
                ) : (
                  'Portalga kirish'
                )}
              </Button>

              <Box sx={{ mt: 2 }}>
                <GoogleLoginButton />
              </Box>
            </Box>

            <Paper
              elevation={0}
              sx={{
                mt: 3,
                p: 1.8,
                borderRadius: '12px',
                bgcolor: isDark ? 'rgba(2, 132, 199, 0.1)' : 'rgba(2, 132, 199, 0.06)',
                border: `1px solid ${isDark ? 'rgba(2, 132, 199, 0.25)' : 'rgba(2, 132, 199, 0.15)'}`
              }}
            >
              <Stack direction="row" spacing={1.5} alignItems="flex-start">
                <IconBrandTelegram size={22} color="#0284c7" style={{ flexShrink: 0, marginTop: 2 }} />
                <Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: textTitle, fontSize: '0.85rem' }}>
                    Aholi nazoratchilari diqqatiga:
                  </Typography>
                  <Typography variant="caption" sx={{ color: textMuted, display: 'block', mt: 0.3, lineHeight: 1.4 }}>
                    Mahallalarda aholi bilan ishlovchi nazoratchilar ma’lumotlarni korxona Telegram boti orqali mustaqil yuborishi mumkin.
                  </Typography>
                </Box>
              </Stack>
            </Paper>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
}
