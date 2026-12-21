import React from 'react';
import { Box, Button, Card, Chip, Container, Divider, Grid, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { toast } from 'react-toastify';
import {
  IconBolt,
  IconBrandGithub,
  IconBrandTelegram,
  IconCopy,
  IconDeviceLaptop,
  IconExternalLink,
  IconPhone,
  IconShieldCheck,
  IconUserCheck
} from '@tabler/icons-react';

import { LandingTokens } from './landingThemeTokens';

interface ServiceCardItem {
  icon: React.ReactNode;
  title: string;
  desc: string;
}

const SERVICE_CARDS: ServiceCardItem[] = [
  {
    icon: <IconDeviceLaptop size={26} color="#10B981" />,
    title: '1. Jonli demo va tizim taqdimoti',
    desc: 'Korxonangiz mas’ul xodimlari yoki rahbariyatiga GreenZone’ning barcha imkoniyatlari (Aholi nazorati boti, Ofis billingi, Dalolatnomalar, HET integratsiyasi) amalda ko‘rsatib beriladi.'
  },
  {
    icon: <IconBolt size={26} color="#F59E0B" />,
    title: '2. Hududingiz xususiyatlariga moslashtirish',
    desc: 'Har bir tuman yoki klaster hududidagi maxsus tariflar, mahallalar reyestri va abonentlar bazasi to‘liq tahlil qilinib, qisqa muddatda tizimga moslanadi.'
  },
  {
    icon: <IconShieldCheck size={26} color="#3B82F6" />,
    title: '3. Xodimlarni to‘liq o‘qitish va texnik hamrohlik',
    desc: 'Aholi nazoratchilari (Telegram botdan foydalanish) va ofis billing operatorlari uchun amaliy master-klass o‘tkaziladi hamda uzluksiz texnik yordam ko‘rsatiladi.'
  }
];

interface LandingContactAndFooterProps {
  tokens: LandingTokens;
  onScrollToSection: (id: string) => void;
  onScrollToLogin: () => void;
}

export default function LandingContactAndFooter({ tokens, onScrollToSection, onScrollToLogin }: LandingContactAndFooterProps) {
  const { isDark, bgCard, borderCard, primaryAccent, mintGlow, textTitle, textMuted } = tokens;

  const copyToClipboard = (text: string, label: string): void => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text);
      toast.success(`${label} nusxalandi!`);
    } else {
      toast.info(text);
    }
  };

  return (
    <>
      {/* 11. BOG'LANISH VA ALOQA */}
      <Box
        id="aloqa"
        sx={{
          py: { xs: 8, md: 12 },
          position: 'relative',
          bgcolor: isDark ? 'rgba(6, 22, 17, 0.45)' : 'rgba(235, 246, 240, 0.4)'
        }}
      >
        <Container maxWidth="xl">
          <Box sx={{ textAlign: 'center', maxWidth: '820px', mx: 'auto', mb: { xs: 5, md: 8 } }}>
            <Chip
              label="Bog‘lanish va hamkorlik"
              size="small"
              sx={{
                bgcolor: isDark ? 'rgba(16, 185, 129, 0.15)' : 'rgba(16, 185, 129, 0.1)',
                color: mintGlow,
                fontWeight: 700,
                fontSize: '0.8rem',
                mb: 1.5
              }}
            />
            <Typography
              variant="h2"
              sx={{ fontWeight: 900, color: textTitle, mb: 2, fontSize: { xs: '1.85rem', sm: '2.5rem', md: '2.8rem' }, lineHeight: 1.2 }}
            >
              Mijozlar va korxonalar uchun <span style={{ color: primaryAccent }}>to‘g‘ridan-to‘g‘ri aloqa</span>
            </Typography>
            <Typography variant="body1" sx={{ color: textMuted, fontSize: '1.08rem', lineHeight: 1.6 }}>
              GreenZone tizimini korxonangizga joriy qilish, jonli demo ko‘rish, TozaMakon va HET integratsiyasi yoki texnik savollar
              bo‘yicha to‘g‘ridan-to‘g‘ri tizim muallifi bilan bog‘laning.
            </Typography>
          </Box>

          <Grid container spacing={4} sx={{ alignItems: 'stretch' }}>
            <Grid size={{ xs: 12, md: 5 }}>
              <Card
                sx={{
                  height: '100%',
                  bgcolor: bgCard,
                  borderRadius: '24px',
                  border: `1.5px solid ${borderCard}`,
                  p: { xs: 3, sm: 4.5 },
                  boxShadow: isDark ? '0 18px 45px rgba(0,0,0,0.5)' : '0 10px 30px rgba(0,0,0,0.06)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  position: 'relative',
                  overflow: 'hidden'
                }}
              >
                <Box
                  sx={{
                    position: 'absolute',
                    top: '-40px',
                    right: '-40px',
                    width: '160px',
                    height: '160px',
                    borderRadius: '50%',
                    background: 'radial-gradient(circle, rgba(16, 185, 129, 0.12) 0%, transparent 70%)',
                    pointerEvents: 'none'
                  }}
                />

                <Box>
                  <Stack direction="row" spacing={2.5} alignItems="center" sx={{ mb: 3 }}>
                    <Box sx={{ position: 'relative' }}>
                      <Box
                        component="img"
                        src="/images/avatar-shamshod.webp"
                        alt="Shamshod Ne'matullayev"
                        sx={{
                          width: { xs: 76, sm: 88 },
                          height: { xs: 76, sm: 88 },
                          borderRadius: '50%',
                          objectFit: 'cover',
                          border: `3px solid ${primaryAccent}`,
                          boxShadow: '0 6px 20px rgba(16, 185, 129, 0.35)',
                          display: 'block'
                        }}
                      />
                      <Tooltip title="Aloqada / Murojaat uchun faol">
                        <Box
                          sx={{
                            position: 'absolute',
                            bottom: 2,
                            right: 2,
                            width: 16,
                            height: 16,
                            borderRadius: '50%',
                            bgcolor: '#10B981',
                            border: `2.5px solid ${isDark ? '#0F211B' : '#FFFFFF'}`,
                            boxShadow: '0 0 10px #10B981'
                          }}
                        />
                      </Tooltip>
                    </Box>

                    <Box>
                      <Typography variant="h4" sx={{ fontWeight: 900, color: textTitle, fontSize: { xs: '1.25rem', sm: '1.45rem' } }}>
                        Shamshod Ne‘matullayev
                      </Typography>
                      <Typography variant="body2" sx={{ color: mintGlow, fontWeight: 700, fontSize: '0.88rem', mt: 0.3 }}>
                        GreenZone muallifi va yetakchi dasturchi
                      </Typography>
                      <Chip
                        icon={<IconUserCheck size={14} color="#10B981" />}
                        label="Texnik maslahat va demo"
                        size="small"
                        sx={{
                          mt: 0.8,
                          height: 22,
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          bgcolor: isDark ? 'rgba(16, 185, 129, 0.15)' : 'rgba(16, 185, 129, 0.08)',
                          color: textTitle
                        }}
                      />
                    </Box>
                  </Stack>

                  <Typography
                    variant="body2"
                    sx={{
                      color: textMuted,
                      lineHeight: 1.65,
                      fontSize: '0.94rem',
                      mb: 3.5,
                      p: 2,
                      borderRadius: '14px',
                      bgcolor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
                      borderLeft: `3px solid ${primaryAccent}`
                    }}
                  >
                    «Chiqindi xizmatlari korxonalarining ish jarayonlari, dalolatnomalar oqimi va abonentlar billingini raqamlashtirish
                    bo‘yicha to‘liq maslahat, jonli taqdimot va texnik yordam berishga doim tayyorman.»
                  </Typography>

                  <Divider sx={{ my: 2.5, borderColor: borderCard }} />

                  <Stack spacing={2}>
                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        p: 1.5,
                        borderRadius: '14px',
                        bgcolor: isDark ? 'rgba(255,255,255,0.04)' : '#F8FAFC',
                        border: `1px solid ${borderCard}`,
                        transition: 'all 0.2s',
                        '&:hover': { borderColor: primaryAccent }
                      }}
                    >
                      <Stack direction="row" spacing={1.8} alignItems="center">
                        <Box
                          sx={{
                            width: 42,
                            height: 42,
                            borderRadius: '10px',
                            bgcolor: 'rgba(16, 185, 129, 0.12)',
                            color: mintGlow,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <IconPhone size={22} />
                        </Box>
                        <Box>
                          <Typography variant="caption" sx={{ color: textMuted, fontWeight: 700, fontSize: '0.72rem' }}>
                            To‘g‘ridan-to‘g‘ri telefon
                          </Typography>
                          <Typography
                            component="a"
                            href="tel:+998911872536"
                            sx={{
                              display: 'block',
                              color: textTitle,
                              fontWeight: 800,
                              fontSize: '0.98rem',
                              textDecoration: 'none',
                              '&:hover': { color: mintGlow }
                            }}
                          >
                            +998 91 187 25 36
                          </Typography>
                        </Box>
                      </Stack>
                      <Tooltip title="Raqamdan nusxa olish">
                        <IconButton
                          size="small"
                          onClick={() => copyToClipboard('+998911872536', 'Telefon raqami')}
                          sx={{ color: textMuted, '&:hover': { color: mintGlow } }}
                        >
                          <IconCopy size={18} />
                        </IconButton>
                      </Tooltip>
                    </Box>

                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        p: 1.5,
                        borderRadius: '14px',
                        bgcolor: isDark ? 'rgba(255,255,255,0.04)' : '#F8FAFC',
                        border: `1px solid ${borderCard}`,
                        transition: 'all 0.2s',
                        '&:hover': { borderColor: '#229ED9' }
                      }}
                    >
                      <Stack direction="row" spacing={1.8} alignItems="center">
                        <Box
                          sx={{
                            width: 42,
                            height: 42,
                            borderRadius: '10px',
                            bgcolor: 'rgba(34, 158, 217, 0.12)',
                            color: '#229ED9',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <IconBrandTelegram size={22} />
                        </Box>
                        <Box>
                          <Typography variant="caption" sx={{ color: textMuted, fontWeight: 700, fontSize: '0.72rem' }}>
                            Telegram profil
                          </Typography>
                          <Typography
                            component="a"
                            href="https://t.me/oliy_ong_leader"
                            target="_blank"
                            rel="noopener noreferrer"
                            sx={{
                              display: 'block',
                              color: '#229ED9',
                              fontWeight: 800,
                              fontSize: '0.98rem',
                              textDecoration: 'none',
                              '&:hover': { textDecoration: 'underline' }
                            }}
                          >
                            @oliy_ong_leader
                          </Typography>
                        </Box>
                      </Stack>
                      <Tooltip title="Username nusxalash">
                        <IconButton
                          size="small"
                          onClick={() => copyToClipboard('@oliy_ong_leader', 'Telegram username')}
                          sx={{ color: textMuted, '&:hover': { color: '#229ED9' } }}
                        >
                          <IconCopy size={18} />
                        </IconButton>
                      </Tooltip>
                    </Box>

                    <Box
                      sx={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        p: 1.5,
                        borderRadius: '14px',
                        bgcolor: isDark ? 'rgba(255,255,255,0.04)' : '#F8FAFC',
                        border: `1px solid ${borderCard}`,
                        transition: 'all 0.2s',
                        '&:hover': { borderColor: isDark ? '#fff' : '#000' }
                      }}
                    >
                      <Stack direction="row" spacing={1.8} alignItems="center">
                        <Box
                          sx={{
                            width: 42,
                            height: 42,
                            borderRadius: '10px',
                            bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)',
                            color: textTitle,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <IconBrandGithub size={22} />
                        </Box>
                        <Box>
                          <Typography variant="caption" sx={{ color: textMuted, fontWeight: 700, fontSize: '0.72rem' }}>
                            GitHub va ochiq loyihalar
                          </Typography>
                          <Typography
                            component="a"
                            href="https://github.com/Shamshod-Nematullayev"
                            target="_blank"
                            rel="noopener noreferrer"
                            sx={{
                              display: 'block',
                              color: textTitle,
                              fontWeight: 800,
                              fontSize: '0.95rem',
                              textDecoration: 'none',
                              '&:hover': { color: mintGlow }
                            }}
                          >
                            Shamshod-Nematullayev
                          </Typography>
                        </Box>
                      </Stack>
                      <Tooltip title="GitHub sahifasini ochish">
                        <IconButton
                          component="a"
                          href="https://github.com/Shamshod-Nematullayev"
                          target="_blank"
                          rel="noopener noreferrer"
                          size="small"
                          sx={{ color: textMuted, '&:hover': { color: textTitle } }}
                        >
                          <IconExternalLink size={18} />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  </Stack>
                </Box>
              </Card>
            </Grid>

            <Grid size={{ xs: 12, md: 7 }}>
              <Stack spacing={3} sx={{ height: '100%', justifyContent: 'space-between' }}>
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr' }, gap: 2.5 }}>
                  {SERVICE_CARDS.map((service, idx) => (
                    <Card
                      key={idx}
                      sx={{
                        p: 3,
                        bgcolor: bgCard,
                        borderRadius: '20px',
                        border: `1px solid ${borderCard}`,
                        transition: 'transform 0.2s, box-shadow 0.2s',
                        '&:hover': {
                          transform: 'translateY(-3px)',
                          boxShadow: isDark ? '0 12px 30px rgba(0,0,0,0.5)' : '0 8px 25px rgba(0,0,0,0.06)'
                        }
                      }}
                    >
                      <Stack direction="row" spacing={2} alignItems="flex-start">
                        <Box
                          sx={{
                            p: 1.4,
                            borderRadius: '12px',
                            bgcolor: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
                            border: `1px solid ${borderCard}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}
                        >
                          {service.icon}
                        </Box>
                        <Box>
                          <Typography variant="h5" sx={{ fontWeight: 800, color: textTitle, mb: 0.8, fontSize: '1.05rem' }}>
                            {service.title}
                          </Typography>
                          <Typography variant="body2" sx={{ color: textMuted, lineHeight: 1.6, fontSize: '0.92rem' }}>
                            {service.desc}
                          </Typography>
                        </Box>
                      </Stack>
                    </Card>
                  ))}
                </Box>

                <Card
                  sx={{
                    p: { xs: 3, sm: 4 },
                    borderRadius: '20px',
                    bgcolor: isDark ? 'rgba(16, 185, 129, 0.08)' : 'rgba(16, 185, 129, 0.05)',
                    border: `1.5px solid ${primaryAccent}`,
                    boxShadow: '0 8px 30px rgba(16, 185, 129, 0.15)'
                  }}
                >
                  <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={2.5}
                    alignItems={{ xs: 'stretch', sm: 'center' }}
                    justifyContent="space-between"
                  >
                    <Box>
                      <Typography variant="h5" sx={{ fontWeight: 900, color: textTitle, mb: 0.5 }}>
                        Savollaringiz bormi yoki demo kerakmi?
                      </Typography>
                      <Typography variant="body2" sx={{ color: textMuted, fontSize: '0.92rem' }}>
                        Telegram orqali to‘g‘ridan-to‘g‘ri yozing yoki qo‘ng‘iroq qiling — 15 daqiqa ichida javob beriladi.
                      </Typography>
                    </Box>

                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                      <Button
                        component="a"
                        href="https://t.me/oliy_ong_leader"
                        target="_blank"
                        rel="noopener noreferrer"
                        variant="contained"
                        startIcon={<IconBrandTelegram size={20} />}
                        sx={{
                          bgcolor: '#229ED9',
                          color: '#fff',
                          fontWeight: 800,
                          px: 3,
                          py: 1.3,
                          borderRadius: '12px',
                          textTransform: 'none',
                          fontSize: '0.95rem',
                          boxShadow: '0 6px 20px rgba(34, 158, 217, 0.4)',
                          '&:hover': { bgcolor: '#1b80b2' }
                        }}
                      >
                        Telegram orqali yozish
                      </Button>

                      <Button
                        component="a"
                        href="tel:+998911872536"
                        variant="outlined"
                        startIcon={<IconPhone size={20} />}
                        sx={{
                          color: textTitle,
                          borderColor: borderCard,
                          fontWeight: 700,
                          px: 2.5,
                          py: 1.3,
                          borderRadius: '12px',
                          textTransform: 'none',
                          fontSize: '0.95rem',
                          '&:hover': { borderColor: primaryAccent, bgcolor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)' }
                        }}
                      >
                        Qo‘ng‘iroq qilish
                      </Button>
                    </Stack>
                  </Stack>
                </Card>
              </Stack>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* 12. CLEAN FOOTER */}
      <Box
        component="footer"
        sx={{
          py: 5,
          bgcolor: isDark ? '#040C09' : '#F1F5F9',
          borderTop: `1px solid ${borderCard}`
        }}
      >
        <Container maxWidth="xl">
          <Grid container spacing={4} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Grid size={{ xs: 12, md: 5 }}>
              <Box
                component="img"
                src={isDark ? '/images/greenzone-logo-dark.png' : '/images/greenzone-logo-full.png'}
                alt="GreenZone"
                sx={{
                  height: 30,
                  width: 'auto',
                  display: 'block',
                  mb: 1.5,
                  filter: isDark
                    ? 'drop-shadow(0 0 1px rgba(255,255,255,0.7)) drop-shadow(0 2px 8px rgba(16,185,129,0.3))'
                    : 'drop-shadow(0 1px 2px rgba(0,0,0,0.06))'
                }}
              />
              <Typography variant="body2" sx={{ color: textMuted, maxWidth: '420px', lineHeight: 1.6, mb: 1 }}>
                Chiqindi xizmatlari ko‘rsatuvchi korxonalarning kundalik faoliyatini tartibga soluvchi, avtomatlashtiruvchi va monitoring
                qiluvchi yagona raqamli platforma.
              </Typography>
              <Typography variant="caption" sx={{ color: textMuted, display: 'block' }}>
                Tizim muallifi va ishlab chiquvchisi:{' '}
                <Box
                  component="a"
                  href="https://github.com/Shamshod-Nematullayev"
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={{ color: mintGlow, fontWeight: 700, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
                >
                  Shamshod Ne‘matullayev
                </Box>{' '}
                (
                <Box
                  component="a"
                  href="https://t.me/oliy_ong_leader"
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={{ color: '#229ED9', fontWeight: 600, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
                >
                  @oliy_ong_leader
                </Box>
                )
              </Typography>
            </Grid>

            <Grid size={{ xs: 12, md: 7 }}>
              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={{ xs: 2, sm: 3.5 }}
                justifyContent={{ xs: 'flex-start', md: 'flex-end' }}
                alignItems={{ xs: 'flex-start', sm: 'center' }}
              >
                <Typography
                  onClick={() => onScrollToSection('haqida')}
                  sx={{ color: textMuted, cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600, '&:hover': { color: mintGlow } }}
                >
                  Tizim haqida
                </Typography>
                <Typography
                  onClick={() => onScrollToSection('muammolar')}
                  sx={{ color: textMuted, cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600, '&:hover': { color: mintGlow } }}
                >
                  Imkoniyatlar
                </Typography>
                <Typography
                  onClick={() => onScrollToSection('ish-oqimi')}
                  sx={{ color: textMuted, cursor: 'pointer', fontSize: '0.9rem', fontWeight: 600, '&:hover': { color: mintGlow } }}
                >
                  Jarayon
                </Typography>
                <Typography
                  onClick={() => onScrollToSection('aloqa')}
                  sx={{
                    color: mintGlow,
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                    fontWeight: 700,
                    '&:hover': { textDecoration: 'underline' }
                  }}
                >
                  Aloqa
                </Typography>
                <Typography
                  component="button"
                  onClick={onScrollToLogin}
                  sx={{
                    background: 'none',
                    border: 'none',
                    color: textTitle,
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                    fontWeight: 700,
                    p: 0,
                    '&:hover': { color: mintGlow }
                  }}
                >
                  Portalga kirish
                </Typography>
                <Typography variant="caption" sx={{ color: textMuted }}>
                  © {new Date().getFullYear()} GreenZone. Barcha huquqlar himoyalangan.
                </Typography>
              </Stack>
            </Grid>
          </Grid>
        </Container>
      </Box>
    </>
  );
}
