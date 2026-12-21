import React from 'react';
import { Box, Button, Card, Chip, Container, Grid, Paper, Stack, Typography } from '@mui/material';
import { IconChartBar, IconLogin, IconPuzzle } from '@tabler/icons-react';

import { LandingImageFrame, LandingTokens } from './landingThemeTokens';
import { LandingChecklist } from './LandingWorkflowSections';

const MANAGEMENT_POINTS: string[] = [
  'Ish jarayonlarini tezlashtirish va ortiqcha qo‘l mehnatini 70% gacha kamaytirish',
  'Xodimlarning vazifalari va bajarilish holatini 100% ko‘rinadigan qilish',
  'Ma’lumotlar to‘liq kiritilmay qolishi xavfini butunlay bartaraf etish',
  'Takroriy ishlarni qisqartirib, xodim vaqtini muhimroq vazifalarga yo‘naltirish',
  'Mahallalar kesimida tushumlar tahlili va abonentlar bilan aniq ishlash',
  'Korxonaning ichki ish uslublari va amaliy tajribasini tizimda saqlab qolish'
];

interface LandingManagementAndCtaProps {
  tokens: LandingTokens;
  onScrollToLogin: () => void;
}

export default function LandingManagementAndCta({ tokens, onScrollToLogin }: LandingManagementAndCtaProps) {
  const { isDark, borderCard, primaryAccent, mintGlow, textTitle, textMuted } = tokens;

  return (
    <>
      {/* 8. RAHBARIYAT MONITORINGI */}
      <Box id="rahbariyat" sx={{ py: { xs: 8, md: 12 } }}>
        <Container maxWidth="xl">
          <Grid container spacing={6} sx={{ alignItems: 'center' }}>
            <Grid size={{ xs: 12, lg: 6 }}>
              <Chip
                icon={<IconChartBar size={16} color="#f59e0b" />}
                label="Rahbariyat uchun asosiy qiymat"
                size="small"
                sx={{
                  bgcolor: isDark ? 'rgba(245, 158, 11, 0.15)' : 'rgba(245, 158, 11, 0.08)',
                  color: '#fbbf24',
                  fontWeight: 800,
                  fontSize: '0.78rem',
                  mb: 2
                }}
              />
              <Typography
                variant="h2"
                sx={{ fontWeight: 900, fontSize: { xs: '1.9rem', sm: '2.6rem' }, letterSpacing: '-0.02em', mb: 2.5, color: textTitle }}
              >
                Og‘zaki hisobotlar o‘rniga tizimda qayd etilgan natijalar
              </Typography>
              <Typography variant="body1" sx={{ color: textMuted, fontSize: '1.05rem', lineHeight: 1.7, mb: 4 }}>
                GreenZone rahbariyatga korxonadagi ishlarni faqat xodimlarning og‘zaki hisoboti orqali emas, balki tizimda qayd etilgan real
                jarayonlar va natijalar orqali kuzatish imkonini yaratadi.
              </Typography>
              <LandingChecklist points={MANAGEMENT_POINTS} textTitle={textTitle} isDark={isDark} color={primaryAccent} />
            </Grid>

            <Grid size={{ xs: 12, lg: 6 }}>
              <Stack spacing={3} sx={{ maxWidth: { xs: '100%', sm: '540px' }, mx: 'auto' }}>
                <LandingImageFrame
                  src="/images/landing/command-center.webp"
                  alt="Rahbariyat Monitoringi va Ish stoli"
                  tokens={tokens}
                  maxWidth="100%"
                />
                <LandingImageFrame
                  src="/images/landing/operations-hub.webp"
                  alt="Korxona Raqamli Operatsion Markazi"
                  tokens={tokens}
                  maxWidth="100%"
                />
              </Stack>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* 9. MOSLASHUVCHANLIK VA DASTURCHILAR */}
      <Box
        sx={{
          py: { xs: 8, md: 12 },
          bgcolor: isDark ? 'rgba(11, 33, 26, 0.5)' : '#FFFFFF',
          borderTop: `1px solid ${borderCard}`,
          borderBottom: `1px solid ${borderCard}`
        }}
      >
        <Container maxWidth="xl">
          <Grid container spacing={6} sx={{ alignItems: 'center' }}>
            <Grid size={{ xs: 12, lg: 6 }}>
              <LandingImageFrame src="/images/landing/modular.webp" alt="Moslashuvchan tizim va dasturchilar jamoasi" tokens={tokens} />
            </Grid>

            <Grid size={{ xs: 12, lg: 6 }}>
              <Chip
                icon={<IconPuzzle size={16} color={primaryAccent} />}
                label="Moslashuvchan yondashuv va hamkorlik"
                size="small"
                sx={{
                  bgcolor: isDark ? 'rgba(16, 185, 129, 0.15)' : 'rgba(16, 185, 129, 0.08)',
                  color: mintGlow,
                  fontWeight: 800,
                  fontSize: '0.78rem',
                  mb: 2
                }}
              />
              <Typography
                variant="h2"
                sx={{ fontWeight: 900, fontSize: { xs: '1.9rem', sm: '2.6rem' }, letterSpacing: '-0.02em', mb: 2.5, color: textTitle }}
              >
                Siz faqat dastur olmaysiz — doimiy hamkor jamoa bilan ishlaysiz
              </Typography>
              <Typography variant="body1" sx={{ color: textMuted, fontSize: '1.05rem', lineHeight: 1.7, mb: 3 }}>
                Har bir chiqindi tashkilotining ichki talablari va hududiy o‘ziga xosliklari bir xil emas. GreenZone qotib qolgan dastur
                emas — u tashkilotingiz ehtiyojlariga mos ravishda rivojlantiriladi.
              </Typography>

              <Paper
                elevation={0}
                sx={{
                  p: 2.5,
                  borderRadius: '16px',
                  bgcolor: isDark ? '#050D0A' : '#F1F5F9',
                  border: `1px solid ${borderCard}`,
                  mb: 3
                }}
              >
                <Typography variant="subtitle2" sx={{ fontWeight: 800, color: mintGlow, mb: 0.5 }}>
                  Asosiy tamoyilimiz:
                </Typography>
                <Typography variant="body2" sx={{ color: textTitle, fontStyle: 'italic', lineHeight: 1.6 }}>
                  «GreenZone’ning vazifasi — tashkilotga faqat dastur berish emas, balki uning ish mexanizmlari samaraliroq ishlashiga
                  yordam berishdir.»
                </Typography>
              </Paper>

              <Button
                onClick={onScrollToLogin}
                variant="contained"
                size="large"
                startIcon={<IconLogin size={20} />}
                sx={{
                  bgcolor: primaryAccent,
                  color: '#fff',
                  borderRadius: '12px',
                  py: 1.4,
                  px: 3.5,
                  fontWeight: 800,
                  textTransform: 'none',
                  fontSize: '1rem',
                  boxShadow: '0 6px 20px rgba(16, 185, 129, 0.35)',
                  '&:hover': { bgcolor: '#059669' }
                }}
              >
                Portalga kirish
              </Button>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* 10. CALL TO ACTION BANNER */}
      <Container maxWidth="xl" sx={{ py: { xs: 6, md: 8 } }}>
        <Card
          sx={{
            background: isDark ? 'linear-gradient(135deg, #092B21 0%, #061912 100%)' : 'linear-gradient(135deg, #E6F4EA 0%, #FFFFFF 100%)',
            borderRadius: '24px',
            border: `2px solid ${primaryAccent}`,
            p: { xs: 3.5, sm: 6 },
            position: 'relative',
            overflow: 'hidden',
            boxShadow: isDark ? '0 20px 50px rgba(0,0,0,0.5)' : '0 10px 30px rgba(16,185,129,0.1)'
          }}
        >
          <Grid container spacing={4} sx={{ alignItems: 'center' }}>
            <Grid size={{ xs: 12, md: 8 }}>
              <Chip
                label="Raqamli intizom"
                size="small"
                sx={{ bgcolor: primaryAccent, color: '#fff', fontWeight: 800, fontSize: '0.75rem', mb: 1.5 }}
              />
              <Typography variant="h3" sx={{ fontWeight: 900, color: textTitle, mb: 1.5, fontSize: { xs: '1.6rem', sm: '2.2rem' } }}>
                Korxonangiz chiqindi boshqaruvini raqamlashtirishga tayyormisiz?
              </Typography>
              <Typography variant="body1" sx={{ color: textMuted, maxWidth: '700px', fontSize: '1.02rem', lineHeight: 1.6 }}>
                GreenZone platformasi bilan korxona ichki ish mexanizmlari tartibga solinadi, takroriy ishlar qisqaradi va rahbariyat real
                vaqtda har bir xodim va mahallani to‘liq nazorat qiladi.
              </Typography>
            </Grid>

            <Grid size={{ xs: 12, md: 4 }} sx={{ textAlign: { xs: 'left', md: 'right' } }}>
              <Button
                onClick={onScrollToLogin}
                variant="contained"
                size="large"
                startIcon={<IconLogin size={22} />}
                sx={{
                  bgcolor: primaryAccent,
                  color: '#fff',
                  borderRadius: '14px',
                  py: 1.8,
                  px: 4,
                  fontWeight: 800,
                  fontSize: '1.05rem',
                  textTransform: 'none',
                  boxShadow: '0 8px 30px rgba(16, 185, 129, 0.4)',
                  '&:hover': { bgcolor: '#059669' }
                }}
              >
                Tizimga kirish
              </Button>
            </Grid>
          </Grid>
        </Card>
      </Container>
    </>
  );
}
