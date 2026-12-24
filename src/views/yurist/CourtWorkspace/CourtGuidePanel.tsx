import React from 'react';
import { Alert, Box, Button, Grid, Paper, Stack, Typography, alpha, useTheme } from '@mui/material';
import {
  AssignmentTurnedInOutlined as Step1Icon,
  GavelOutlined as Step3Icon,
  InfoOutlined as InfoIcon,
  LocalPostOfficeOutlined as Step2Icon,
  ArrowForward as ArrowIcon
} from '@mui/icons-material';
import type { WorkspaceTab } from './types';

interface CourtGuidePanelProps {
  onNavigateTab: (tab: WorkspaceTab) => void;
}

export default function CourtGuidePanel({ onNavigateTab }: CourtGuidePanelProps) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const steps: {
    number: string;
    title: string;
    description: string;
    actionLabel: string;
    targetTab: WorkspaceTab;
    icon: React.ReactNode;
    accent: string;
  }[] = [
    {
      number: '1-bosqich',
      title: 'Dalolatnoma topshiriqlari',
      description:
        'Qarzdorlik haqqoniyligini joyida tekshirish uchun nazoratchiga topshiriq bering va QR-kodli PDF blankini chop etib bering. Nazoratchi imzolangan dalolatnomani qaytarganda QR orqali yuklab tasdiqlang.',
      actionLabel: 'Topshiriqlar bo‘limiga o‘tish',
      targetTab: 'targets',
      icon: <Step1Icon />,
      accent: theme.palette.warning.main
    },
    {
      number: '2-bosqich',
      title: 'Ogohlantirish va pochta',
      description:
        'Abonentga rasmiy ogohlantirish xatini pochta orqali yuboring, xat raqami va yetkazilganlik chekini saqlab qo‘ying. Bu xat sud sessiyasi bilan bevosita bog‘lanadi.',
      actionLabel: 'Pochta bo‘limiga o‘tish',
      targetTab: 'postal',
      icon: <Step2Icon />,
      accent: theme.palette.info.main
    },
    {
      number: '3-bosqich',
      title: 'Sud sessiyalari',
      description:
        'Barcha hujjatlarni bitta dosye ichida jamlab, ishni sudga tayyor holatdan to sud qarori va undiruvgacha kuzatib boring. Istalgan bosqichda qo‘shimcha hujjat biriktirish mumkin.',
      actionLabel: 'Sud sessiyalariga o‘tish',
      targetTab: 'sessions',
      icon: <Step3Icon />,
      accent: theme.palette.primary.main
    }
  ];

  const rules = [
    {
      title: '90 kunlik rasmiy cheklov',
      text: 'Bitta abonentni 90 kunda faqat bir marta sudga berish mumkin. Agar avvalgi sessiya xatolik bilan ochilgan bo‘lsa, uni "Bekor qilingan" holatiga o‘tkazgach qayta ochish mumkin.'
    },
    {
      title: 'Dalolatnoma majburiyligi',
      text: 'Kompaniya sozlamasida "Suddan oldin dalolatnoma tekshiruvi" yoqilgan bo‘lsa, imzolangan dalolatnoma tasdiqlanmasdan ishni "Sudga tayyor" holatiga o‘tkazib bo‘lmaydi.'
    },
    {
      title: 'Parallel hujjatlar zahirasi',
      text: 'Hujjatlarni faqat bitta bosqichda emas, sessiya ochilganidan to yopilgunicha istalgan vaqtda dosye ichidan biriktirib borish mumkin.'
    },
    {
      title: 'Umumiy pochta reestri',
      text: 'Pochta bo‘limi nafaqat qarzdorlik ogohlantirishlari, balki shartnomalar, sud xabarnomalari va boshqa xatlar uchun ham yagona reestr sifatida ishlaydi.'
    }
  ];

  return (
    <Stack spacing={3}>
      <Alert
        severity="info"
        icon={<InfoIcon />}
        sx={{
          borderRadius: 2,
          bgcolor: isDark ? alpha(theme.palette.info.main, 0.12) : alpha(theme.palette.info.main, 0.08)
        }}
      >
        <Typography variant="body2">
          <strong>Ishni qayerdan boshlash kerak?</strong> Qarzdorni sudga chiqarish jarayoni 3 ta tartibli bosqichdan iborat. Kompaniya
          sozlamasiga ko‘ra 1-bosqich ixtiyoriy bo‘lishi mumkin — bunday hollarda to‘g‘ridan-to‘g‘ri 2- yoki 3-bosqichdan boshlang.
        </Typography>
      </Alert>

      <Grid container spacing={2.25}>
        {steps.map((step) => (
          <Grid key={step.targetTab} size={{ xs: 12, md: 4 }}>
            <Paper
              variant="outlined"
              sx={{
                p: 2.5,
                height: '100%',
                borderRadius: 2.5,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                borderColor: 'divider',
                transition: 'border-color 0.2s ease, transform 0.2s ease',
                '&:hover': {
                  borderColor: alpha(step.accent, 0.55)
                }
              }}
            >
              <Box>
                <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', mb: 1.5 }}>
                  <Box
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: 2,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      bgcolor: alpha(step.accent, isDark ? 0.18 : 0.12),
                      color: step.accent
                    }}
                  >
                    {step.icon}
                  </Box>
                  <Box>
                    <Typography variant="caption" sx={{ color: step.accent, fontWeight: 700, letterSpacing: '0.03em' }}>
                      {step.number.toUpperCase()}
                    </Typography>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                      {step.title}
                    </Typography>
                  </Box>
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
                  {step.description}
                </Typography>
              </Box>

              <Button
                variant="text"
                endIcon={<ArrowIcon fontSize="small" />}
                onClick={() => onNavigateTab(step.targetTab)}
                sx={{ mt: 2, alignSelf: 'flex-start', px: 0, textTransform: 'none', fontWeight: 600 }}
              >
                {step.actionLabel}
              </Button>
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2.5 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
          Asosiy qoidalar
        </Typography>
        <Grid container spacing={2.5}>
          {rules.map((rule) => (
            <Grid key={rule.title} size={{ xs: 12, sm: 6 }}>
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.5 }}>
                  {rule.title}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.55 }}>
                  {rule.text}
                </Typography>
              </Box>
            </Grid>
          ))}
        </Grid>
      </Paper>
    </Stack>
  );
}
