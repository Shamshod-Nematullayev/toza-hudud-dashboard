import React from 'react';
import { Box, Card, Chip, Container, Divider, Grid, Stack, Typography } from '@mui/material';
import { IconCheck, IconX } from '@tabler/icons-react';

import { LandingImageFrame, LandingTokens } from './landingThemeTokens';

interface EcosystemItem {
  title: string;
  desc: string;
}

interface ProblemCardItem {
  problem: string;
  problemDesc: string;
  solution: string;
  solutionDesc: string;
}

const ECOSYSTEM_ITEMS: EcosystemItem[] = [
  {
    title: 'Jismoniy Abonentlar (Individual Clients)',
    desc: 'Aholi soni, kadastr raqamlari, telefonlar, xatlov dalolatnomalari va elektr hisob kodlari.'
  },
  {
    title: 'Yuridik Shaxslar (Legal Entities)',
    desc: 'Tashkilotlar bilan shartnomalar, chiqindi hajmi hisobi, dalolatnomalar va yuridik da’volar.'
  },
  {
    title: 'Ichki Ish Oqimlari (Internal Workflows)',
    desc: 'Operatorlar, billing xodimlari, TozaMakon integratsiyasi va ommaviy ma’lumotlarni qayta ishlash.'
  },
  {
    title: 'Topshiriqlar Ijrosi (Task Executions)',
    desc: 'Aholi nazoratchilari harakati, Telegram bot orqali vazifalar ijrosi va shaffof monitoring.'
  }
];

const PROBLEM_CARDS: ProblemCardItem[] = [
  {
    problem: 'Pala-partish aloqa va yo‘qolgan ma’lumotlar',
    problemDesc:
      'Nazoratchilar va ofis o‘rtasidagi aloqa telefon, Telegram guruhlar va qog‘oz ro‘yxatlar orqali bo‘ladi. Telefon tushunarsiz yozilgani sabab kiritilmaydi, ma’lumotlar yo‘qoladi.',
    solution: 'Yagona Tizim & Telegram Bot',
    solutionDesc:
      'Nazoratchi ma’lumotni tizim orqali yuboradi. Ofis xodimi uni o‘ziga qulay vaqtda tekshiradi va tasdiqlaydi. Har bir raqam bazada aniq saqlanadi.'
  },
  {
    problem: 'Ko‘p bosqichli og‘ir dalolatnomalar va hisoblar',
    problemDesc:
      'Xodim ma’lumot yig‘adi, hisoblaydi, qog‘oz tayyorlaydi, tasdiqlatadi, yana tizimga kiritadi. Arizalar ko‘p bo‘lganda bu katta vaqt va qo‘l mehnati talab qiladi.',
    solution: 'QR-Arizalar & Ommaviy Excel Import',
    solutionDesc:
      'QR-kodli arizalar bilan murojaat tezkor qabul qilinadi. Yuzlab ommaviy dalolatnomalar Excel orqali bir necha soniyada bazaga yuklanadi.'
  },
  {
    problem: 'Elektrga ulanmagan va noaniq abonentlar',
    problemDesc:
      'Telefon raqami yoki elektr hisob kodi noto‘g‘ri bo‘lsa, to‘lovlarni hisoblash va undirish sekinlashadi, abonent bilan bog‘lanish imkonsiz bo‘ladi.',
    solution: 'Maqsadli Topshiriqlar & HET',
    solutionDesc:
      'Elektrga ulanmagan abonentlar bo‘yicha maqsadli topshiriqlar shakllanadi. Ma’lumot kiritilishi bilan ijro avtomatik yangilanadi va to‘lovlar tezlashadi.'
  },
  {
    problem: 'Bandlik illyuziyasi va nazorat yetishmasligi',
    problemDesc:
      'Xodimlar kun bo‘yi band, lekin korxona uchun samaradorlik past. Rahbariyat faqat og‘zaki hisobotlarga suyanishga majbur bo‘ladi.',
    solution: 'Shaffof KPI & Avtomat Hisobot',
    solutionDesc:
      'Kim qanday ish bajargani, qayerda to‘xtalish borligi va tushumlar holati yagona monitorda ko‘rinadi. Telegramga qo‘lda hisobot yozish to‘xtaydi.'
  }
];

interface LandingEcosystemAndProblemsProps {
  tokens: LandingTokens;
}

export default function LandingEcosystemAndProblems({ tokens }: LandingEcosystemAndProblemsProps) {
  const { isDark, bgCard, borderCard, primaryAccent, mintGlow, textTitle, textMuted } = tokens;

  return (
    <>
      {/* 3. SYSTEM ARCHITECTURE & ECOSYSTEM */}
      <Box
        id="haqida"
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
              <Chip
                label="Yagona raqamli ekotizim"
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
                sx={{
                  fontWeight: 900,
                  fontSize: { xs: '1.9rem', sm: '2.6rem' },
                  letterSpacing: '-0.02em',
                  mb: 2.5,
                  color: textTitle
                }}
              >
                Chiqindi xizmatining 4 ta ustuvor yo‘nalishi yagona platformada
              </Typography>
              <Typography variant="body1" sx={{ color: textMuted, fontSize: '1.05rem', lineHeight: 1.7, mb: 3 }}>
                GreenZone korxonaning barcha ichki va tashqi mexanizmlarini yagona boshqaruv markaziga birlashtiradi:
              </Typography>

              <Stack spacing={2.5}>
                {ECOSYSTEM_ITEMS.map((item, idx) => (
                  <Box
                    key={idx}
                    sx={{
                      p: 2,
                      borderRadius: '14px',
                      bgcolor: isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
                      border: `1px solid ${borderCard}`
                    }}
                  >
                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: textTitle, mb: 0.3 }}>
                      {item.title}
                    </Typography>
                    <Typography variant="body2" sx={{ color: textMuted, fontSize: '0.9rem' }}>
                      {item.desc}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            </Grid>

            <Grid size={{ xs: 12, lg: 6 }}>
              <LandingImageFrame src="/images/landing/ecosystem.webp" alt="GreenZone Yagona Ekotizim Arxitekturasi" tokens={tokens} />
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* 4. MUAMMO VA YECHIM */}
      <Box id="muammolar" sx={{ py: { xs: 8, md: 12 } }}>
        <Container maxWidth="xl">
          <Box sx={{ textAlign: 'center', maxWidth: '820px', mx: 'auto', mb: 6 }}>
            <Chip
              label="Muammo va yechim"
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
              sx={{
                fontWeight: 900,
                fontSize: { xs: '1.9rem', sm: '2.8rem' },
                letterSpacing: '-0.02em',
                mb: 2,
                color: textTitle
              }}
            >
              Tartibsizlik va qog‘ozbozlikdan — yagona raqamli intizomga
            </Typography>
            <Typography variant="body1" sx={{ color: textMuted, fontSize: '1.1rem' }}>
              Chiqindi sohasidagi ko‘p yillik muammolarga chek qo‘yuvchi amaliy yechimlar:
            </Typography>
          </Box>

          <LandingImageFrame
            src="/images/landing/before-after.webp"
            alt="Avval vs GreenZone Bilan — Muammo va Yechim"
            tokens={tokens}
            maxWidth={{ xs: '100%', sm: '650px', md: '750px' }}
            sx={{ mb: 6 }}
          />

          <Grid container spacing={3}>
            {PROBLEM_CARDS.map((card, idx) => (
              <Grid size={{ xs: 12, md: 6 }} key={idx}>
                <Card
                  sx={{
                    bgcolor: bgCard,
                    borderRadius: '20px',
                    border: `1.5px solid ${borderCard}`,
                    p: { xs: 2.5, sm: 3.5 },
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between'
                  }}
                >
                  <Box sx={{ mb: 2 }}>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                      <Box
                        sx={{
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          bgcolor: 'rgba(239, 68, 68, 0.15)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <IconX size={15} color="#ef4444" />
                      </Box>
                      <Typography variant="caption" sx={{ color: '#ef4444', fontWeight: 800, letterSpacing: '0.04em' }}>
                        Avvalgi holat:
                      </Typography>
                    </Stack>
                    <Typography variant="h5" sx={{ fontWeight: 800, color: textTitle, mb: 0.8 }}>
                      {card.problem}
                    </Typography>
                    <Typography variant="body2" sx={{ color: textMuted, lineHeight: 1.6 }}>
                      {card.problemDesc}
                    </Typography>
                  </Box>

                  <Divider sx={{ my: 1.5, borderColor: borderCard }} />

                  <Box>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                      <Box
                        sx={{
                          width: 24,
                          height: 24,
                          borderRadius: '50%',
                          bgcolor: 'rgba(16, 185, 129, 0.15)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <IconCheck size={15} color={primaryAccent} />
                      </Box>
                      <Typography variant="caption" sx={{ color: mintGlow, fontWeight: 800, letterSpacing: '0.04em' }}>
                        GreenZone yechimi:
                      </Typography>
                    </Stack>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: mintGlow, mb: 0.5 }}>
                      {card.solution}
                    </Typography>
                    <Typography variant="body2" sx={{ color: textTitle, lineHeight: 1.6 }}>
                      {card.solutionDesc}
                    </Typography>
                  </Box>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>
    </>
  );
}
