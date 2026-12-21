import React from 'react';
import { Box, Chip, Container, Grid, Stack, Typography } from '@mui/material';
import { IconBolt, IconBrandTelegram, IconCheck, IconQrcode } from '@tabler/icons-react';

import { LandingImageFrame, LandingTokens } from './landingThemeTokens';

interface LandingChecklistProps {
  points: string[];
  textTitle: string;
  isDark: boolean;
  color?: string;
  bgLight?: string;
  bgDark?: string;
}

export function LandingChecklist({
  points,
  textTitle,
  isDark,
  color = '#10B981',
  bgLight = 'rgba(16, 185, 129, 0.1)',
  bgDark = 'rgba(16, 185, 129, 0.2)'
}: LandingChecklistProps) {
  return (
    <Stack spacing={2}>
      {points.map((point, idx) => (
        <Stack direction="row" spacing={1.5} alignItems="flex-start" key={idx}>
          <Box
            sx={{
              width: 22,
              height: 22,
              borderRadius: '50%',
              bgcolor: isDark ? bgDark : bgLight,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              mt: 0.3
            }}
          >
            <IconCheck size={15} color={color} />
          </Box>
          <Typography variant="body1" sx={{ color: textTitle, fontWeight: 500, fontSize: '0.96rem' }}>
            {point}
          </Typography>
        </Stack>
      ))}
    </Stack>
  );
}

interface QrItem {
  title: string;
  desc: string;
}

const FIELD_POINTS: string[] = [
  'Nazoratchilarning kompyuterchiga telefon qilib vaqt yo‘qotishiga chek qo‘yiladi',
  'Ofis xodimi ma’lumotlarni o‘ziga qulay vaqtda tekshirib, nazoratni to‘liq saqlab qoladi',
  'Nazoratchilar abonentga oid ma’lumotlarni Telegram botdan mustaqil oladi',
  'Ofis xodimining vaqti takroriy savollarga emas, murakkabroq ishlarga sarflanadi'
];

const QR_ITEMS: QrItem[] = [
  {
    title: 'QR-kodli arizalar oqimi',
    desc: 'Murojaat ma’lumotlarini QR-kod orqali zudlik bilan qabul qilish, tegishli hujjatlarni biriktirish va bir xil ma’lumotni qayta-qayta kiritishni to‘xtatish.'
  },
  {
    title: 'Ommaviy Excel Import',
    desc: 'Yuzlab dalolatnomalarni Excel orqali soniyalar ichida import qilish. Ikkilamchi hisob raqamlarini bekor qilish va to‘lovlarni xavfsiz ko‘chirish.'
  },
  {
    title: 'TozaMakon vaqtinchalik yopilishini yengish',
    desc: 'TozaMakon tizimida dalolatnomalar kiritish vaqtincha to‘xtagan davrlarda ham GreenZone hujjatlarni oldindan tayyorlab, ochilishi bilan avtomatik kiritadi.'
  }
];

const ELECTRIC_POINTS: string[] = [
  'Elektrga ulanmagan abonentlar bo‘yicha xodimlarga aniq topshiriqlar shakllanadi',
  'Ma’lumotlar kiritilishi bilan topshiriqlar ijrosi avtomatik yangilanib boradi',
  'HET billing bilan muvofiqlashtirish orqali to‘lovlarning to‘liq kelib tushishi ta’minlanadi',
  'Xodimlarning harakatlari aniq yo‘naltiriladi va vaqt tejaladi'
];

interface LandingWorkflowSectionsProps {
  tokens: LandingTokens;
}

export default function LandingWorkflowSections({ tokens }: LandingWorkflowSectionsProps) {
  const { isDark, borderCard, primaryAccent, mintGlow, textTitle, textMuted } = tokens;

  return (
    <>
      {/* 5. AHOLI VA OFIS ISH OQIMI */}
      <Box
        id="ish-oqimi"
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
              <LandingImageFrame
                src="/images/landing/field-to-office.webp"
                alt="Aholi nazoratchisi va ofis xodimi aloqasi"
                tokens={tokens}
              />
            </Grid>

            <Grid size={{ xs: 12, lg: 6 }}>
              <Chip
                icon={<IconBrandTelegram size={16} color="#0088cc" />}
                label="Aholi nazorati va ofis integratsiyasi"
                size="small"
                sx={{
                  bgcolor: isDark ? 'rgba(0, 136, 204, 0.15)' : 'rgba(0, 136, 204, 0.08)',
                  color: '#38bdf8',
                  fontWeight: 800,
                  fontSize: '0.78rem',
                  mb: 2
                }}
              />
              <Typography
                variant="h2"
                sx={{ fontWeight: 900, fontSize: { xs: '1.9rem', sm: '2.6rem' }, letterSpacing: '-0.02em', mb: 2.5, color: textTitle }}
              >
                Nazoratchi joyida yuboradi, ofis xodimi tekshirib tasdiqlaydi
              </Typography>
              <Typography variant="body1" sx={{ color: textMuted, fontSize: '1.05rem', lineHeight: 1.7, mb: 3 }}>
                GreenZone’da aholi orasida ishlaydigan nazoratchilar o‘zlari aniqlagan abonent ma’lumotlarini to‘g‘ridan-to‘g‘ri Telegram
                bot orqali uzatadilar. Mas’ul ofis xodimi bu ma’lumotlarni tekshiradi va tasdiqlagandan keyingina ular asosiy bazaga
                kiritiladi.
              </Typography>
              <LandingChecklist points={FIELD_POINTS} textTitle={textTitle} isDark={isDark} color={primaryAccent} />
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* 6. QR-KODLI ARIZALAR VA EXCEL IMPORT */}
      <Box id="hujjatlar" sx={{ py: { xs: 8, md: 12 } }}>
        <Container maxWidth="xl">
          <Grid container spacing={6} sx={{ alignItems: 'center' }}>
            <Grid size={{ xs: 12, lg: 6 }}>
              <Chip
                icon={<IconQrcode size={16} color={primaryAccent} />}
                label="Dalolatnoma va arizalarni soddalashtirish"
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
                QR-kodli arizalar, ommaviy dalolatnomalar va TozaMakon
              </Typography>
              <Typography variant="body1" sx={{ color: textMuted, fontSize: '1.05rem', lineHeight: 1.7, mb: 3 }}>
                Ayrim dalolatnomalarni tayyorlash bir necha marta tekshirish va hisoblashni talab etadi. GreenZone bu jarayonlarni imkon
                qadar yagona, sodda ish oqimiga birlashtiradi.
              </Typography>

              <Stack spacing={2.5}>
                {QR_ITEMS.map((item, idx) => (
                  <Box
                    key={idx}
                    sx={{
                      p: 2,
                      borderRadius: '14px',
                      bgcolor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
                      border: `1px solid ${borderCard}`
                    }}
                  >
                    <Typography variant="subtitle1" sx={{ fontWeight: 800, color: textTitle, mb: 0.5 }}>
                      {item.title}
                    </Typography>
                    <Typography variant="body2" sx={{ color: textMuted }}>
                      {item.desc}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            </Grid>

            <Grid size={{ xs: 12, lg: 6 }}>
              <LandingImageFrame
                src="/images/landing/qr-documents.webp"
                alt="QR-kodli arizalar va Excel dalolatnomalar importi"
                tokens={tokens}
              />
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* 7. ABONENTLAR VA ELEKTRGA ULASH */}
      <Box
        id="elektr"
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
              <LandingImageFrame
                src="/images/landing/electric-subscriber.webp"
                alt="Abonentlar ma'lumotlarini aniqlash va elektrga ulash jarayoni"
                tokens={tokens}
              />
            </Grid>

            <Grid size={{ xs: 12, lg: 6 }}>
              <Chip
                icon={<IconBolt size={16} color="#0284c7" />}
                label="HET va elektr integratsiyasi"
                size="small"
                sx={{
                  bgcolor: isDark ? 'rgba(2, 132, 199, 0.15)' : 'rgba(2, 132, 199, 0.08)',
                  color: '#38bdf8',
                  fontWeight: 800,
                  fontSize: '0.78rem',
                  mb: 2
                }}
              />
              <Typography
                variant="h2"
                sx={{ fontWeight: 900, fontSize: { xs: '1.9rem', sm: '2.6rem' }, letterSpacing: '-0.02em', mb: 2.5, color: textTitle }}
              >
                Abonent ma’lumotlarini to‘ldirish va to‘lovlarni tezlashtirish
              </Typography>
              <Typography variant="body1" sx={{ color: textMuted, fontSize: '1.05rem', lineHeight: 1.7, mb: 3 }}>
                Abonentlarning telefon raqami yoki elektr hisob kodi yetishmayotgan bo‘lsa, to‘lovlarni hisoblash hamda undirish to‘xtab
                qoladi. GreenZone ma’lumotlarni tekshirish va to‘ldirish bo‘yicha maqsadli vazifalar tashkil etadi.
              </Typography>
              <LandingChecklist
                points={ELECTRIC_POINTS}
                textTitle={textTitle}
                isDark={isDark}
                color="#0284c7"
                bgLight="rgba(2, 132, 199, 0.1)"
                bgDark="rgba(2, 132, 199, 0.2)"
              />
            </Grid>
          </Grid>
        </Container>
      </Box>
    </>
  );
}
