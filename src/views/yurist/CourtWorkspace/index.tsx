import React, { useCallback, useEffect, useState } from 'react';
import { Box, Card, Chip, Paper, Stack, Typography, alpha, useTheme } from '@mui/material';
import {
  AssignmentTurnedInOutlined as TargetIcon,
  ChevronRight as ChevronIcon,
  GavelOutlined as CourtIcon,
  LocalPostOfficeOutlined as PostalIcon,
  MenuBookOutlined as GuideIcon
} from '@mui/icons-material';
import { useSearchParams } from 'react-router-dom';
import { listAdminAssignedTargets, listCourtSessionsApi, listPostalDispatchesApi } from 'services/courtPostalTarget.service';
import CourtGuidePanel from './CourtGuidePanel';
import PostalTabPanel from './PostalTabPanel';
import SessionsTabPanel from './SessionsTabPanel';
import TargetsTabPanel from './TargetsTabPanel';
import type { OpenPostalIntent, OpenSessionIntent, WorkspaceTab } from './types';

const VALID_TABS: WorkspaceTab[] = ['targets', 'postal', 'sessions', 'guide'];

interface StageItem {
  key: WorkspaceTab;
  step?: string;
  label: string;
  subtitle: string;
  icon: React.ReactNode;
  accent: 'warning' | 'info' | 'primary' | 'secondary';
  count?: number | null;
}

export default function CourtWorkspacePage() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTabParam = searchParams.get('tab') as WorkspaceTab | null;
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(
    initialTabParam && VALID_TABS.includes(initialTabParam) ? initialTabParam : 'targets'
  );

  const [counts, setCounts] = useState<{ targets: number | null; postal: number | null; sessions: number | null }>({
    targets: null,
    postal: null,
    sessions: null
  });

  const [sessionIntent, setSessionIntent] = useState<OpenSessionIntent | null>(null);
  const [postalIntent, setPostalIntent] = useState<OpenPostalIntent | null>(null);

  // URL parametrlarini kuzatish (boshqa sahifadan ?tab=sessions&create=1 bilan kelganda)
  useEffect(() => {
    const tabParam = searchParams.get('tab') as WorkspaceTab | null;
    if (tabParam && VALID_TABS.includes(tabParam)) {
      setActiveTab(tabParam);
    }

    if (searchParams.get('create') === '1') {
      setSessionIntent({
        abonentId: searchParams.get('abonentId') || undefined,
        accountNumber: searchParams.get('accountNumber') || undefined,
        debtAmount: searchParams.get('debtAmount') || undefined,
        targetId: searchParams.get('targetId') || undefined
      });
      setActiveTab('sessions');
      const next = new URLSearchParams(searchParams);
      next.delete('create');
      next.set('tab', 'sessions');
      setSearchParams(next, { replace: true });
    } else if (searchParams.get('sessionId')) {
      setPostalIntent({
        sessionId: searchParams.get('sessionId') || undefined,
        abonentId: searchParams.get('abonentId') || undefined,
        accountNumber: searchParams.get('accountNumber') || undefined
      });
      setActiveTab('postal');
      const next = new URLSearchParams(searchParams);
      next.delete('sessionId');
      next.set('tab', 'postal');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Tablardagi qisqa son ko'rsatkichlarini yuklash
  useEffect(() => {
    let active = true;
    Promise.allSettled([
      listAdminAssignedTargets({ page: 1, limit: 1 }),
      listPostalDispatchesApi({ page: 1, limit: 1 }),
      listCourtSessionsApi({ page: 1, limit: 1 })
    ]).then(([tRes, pRes, sRes]) => {
      if (!active) return;
      setCounts({
        targets: tRes.status === 'fulfilled' ? (tRes.value?.meta?.total ?? 0) : null,
        postal: pRes.status === 'fulfilled' ? (pRes.value?.meta?.total ?? 0) : null,
        sessions: sRes.status === 'fulfilled' ? (sRes.value?.meta?.total ?? 0) : null
      });
    });
    return () => {
      active = false;
    };
  }, []);

  const switchTab = useCallback(
    (tab: WorkspaceTab) => {
      setActiveTab(tab);
      const next = new URLSearchParams(searchParams);
      next.set('tab', tab);
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const handleOpenCourtSessionFromTarget = useCallback(
    (intent: OpenSessionIntent) => {
      setSessionIntent(intent);
      switchTab('sessions');
    },
    [switchTab]
  );

  const handleTargetsCountChange = useCallback((n: number) => {
    setCounts((prev) => (prev.targets === n ? prev : { ...prev, targets: n }));
  }, []);

  const handlePostalCountChange = useCallback((n: number) => {
    setCounts((prev) => (prev.postal === n ? prev : { ...prev, postal: n }));
  }, []);

  const handleSessionsCountChange = useCallback((n: number) => {
    setCounts((prev) => (prev.sessions === n ? prev : { ...prev, sessions: n }));
  }, []);

  const handleConsumePostalIntent = useCallback(() => setPostalIntent(null), []);
  const handleConsumeSessionIntent = useCallback(() => setSessionIntent(null), []);

  const stages: StageItem[] = [
    {
      key: 'targets',
      step: '1',
      label: 'Dalolatnoma topshiriqlari',
      subtitle: 'Tekshirishga berish va QR tasdiq',
      icon: <TargetIcon fontSize="small" />,
      accent: 'warning',
      count: counts.targets
    },
    {
      key: 'postal',
      step: '2',
      label: 'Ogohlantirish va pochta',
      subtitle: 'Xat yuborish va chek saqlash',
      icon: <PostalIcon fontSize="small" />,
      accent: 'info',
      count: counts.postal
    },
    {
      key: 'sessions',
      step: '3',
      label: 'Sud sessiyalari',
      subtitle: '90 kunlik nazorat va dosye',
      icon: <CourtIcon fontSize="small" />,
      accent: 'primary',
      count: counts.sessions
    },
    {
      key: 'guide',
      label: 'Ish tartibi',
      subtitle: 'Qisqa qo‘llanma va qoidalar',
      icon: <GuideIcon fontSize="small" />,
      accent: 'secondary',
      count: null
    }
  ];

  const borderColor = isDark ? alpha(theme.palette.common.white, 0.08) : theme.palette.divider;

  return (
    <Card
      elevation={0}
      sx={{
        borderRadius: 3,
        border: `1px solid ${borderColor}`,
        bgcolor: 'background.paper',
        overflow: 'visible'
      }}
    >
      {/* Sarlavha qismi — yetarli havo (padding) bilan */}
      <Box sx={{ px: { xs: 2.5, sm: 3.5 }, pt: { xs: 2.5, sm: 3.25 }, pb: 2.25 }}>
        <Stack spacing={0.5}>
          <Typography variant="h2" sx={{ fontWeight: 700, fontSize: { xs: '1.3rem', sm: '1.5rem' }, letterSpacing: '-0.02em' }}>
            Sud bilan ishlash
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Qarzdorlikni tekshirishdan tortib rasmiy ogohlantirish va sud qarorigacha — barcha bosqichlar bitta oynada
          </Typography>
        </Stack>

        {/* Bosqichli tablar paneli (yengil, zamonaviy stage-rail ko'rinishida) */}
        <Paper
          variant="outlined"
          sx={{
            mt: 2.5,
            p: 0.75,
            borderRadius: 2.5,
            borderColor,
            bgcolor: isDark ? alpha(theme.palette.common.black, 0.22) : alpha(theme.palette.grey[100], 0.7),
            overflowX: 'auto'
          }}
        >
          <Stack direction="row" spacing={0.5} sx={{ minWidth: { xs: 760, md: 0 }, alignItems: 'stretch' }}>
            {stages.map((stage, idx) => {
              const isActive = activeTab === stage.key;
              const accentColor = theme.palette[stage.accent].main;
              const showArrowAfter = idx < 2;

              return (
                <React.Fragment key={stage.key}>
                  <Box
                    component="button"
                    type="button"
                    onClick={() => switchTab(stage.key)}
                    sx={{
                      flex: stage.key === 'guide' ? 0.78 : 1,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1.25,
                      textAlign: 'left',
                      px: 1.75,
                      py: 1.35,
                      borderRadius: 2,
                      border: '1px solid',
                      borderColor: isActive ? alpha(accentColor, isDark ? 0.45 : 0.35) : 'transparent',
                      bgcolor: isActive ? (isDark ? alpha(accentColor, 0.14) : theme.palette.background.paper) : 'transparent',
                      boxShadow: isActive && !isDark ? '0 2px 8px rgba(15, 23, 42, 0.06)' : 'none',
                      cursor: 'pointer',
                      transition: 'all 0.18s ease',
                      color: 'inherit',
                      fontFamily: 'inherit',
                      '&:hover': {
                        bgcolor: isActive
                          ? isDark
                            ? alpha(accentColor, 0.16)
                            : theme.palette.background.paper
                          : isDark
                            ? alpha(theme.palette.common.white, 0.04)
                            : alpha(theme.palette.common.white, 0.65)
                      },
                      '&:focus-visible': {
                        outline: `2px solid ${accentColor}`,
                        outlineOffset: 1
                      }
                    }}
                  >
                    {/* Bosqich raqami yoki ikonka */}
                    <Box
                      sx={{
                        width: 34,
                        height: 34,
                        minWidth: 34,
                        borderRadius: '10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        fontSize: '0.82rem',
                        bgcolor: isActive
                          ? accentColor
                          : isDark
                            ? alpha(theme.palette.common.white, 0.08)
                            : alpha(theme.palette.grey[300], 0.55),
                        color: isActive ? '#fff' : 'text.secondary',
                        transition: 'all 0.18s ease'
                      }}
                    >
                      {stage.step ?? stage.icon}
                    </Box>

                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                        <Typography
                          variant="subtitle2"
                          noWrap
                          sx={{
                            fontWeight: isActive ? 700 : 600,
                            color: isActive ? 'text.primary' : 'text.secondary',
                            fontSize: '0.86rem'
                          }}
                        >
                          {stage.label}
                        </Typography>
                        {stage.count !== null && stage.count !== undefined && (
                          <Chip
                            size="small"
                            label={stage.count}
                            sx={{
                              height: 19,
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              minWidth: 24,
                              bgcolor: isActive ? alpha(accentColor, isDark ? 0.25 : 0.14) : alpha(theme.palette.text.secondary, 0.1),
                              color: isActive ? accentColor : 'text.secondary'
                            }}
                          />
                        )}
                      </Stack>
                      <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block', lineHeight: 1.25 }}>
                        {stage.subtitle}
                      </Typography>
                    </Box>
                  </Box>

                  {showArrowAfter && (
                    <Box sx={{ display: 'flex', alignItems: 'center', color: 'text.disabled', px: 0.25 }}>
                      <ChevronIcon fontSize="small" />
                    </Box>
                  )}
                </React.Fragment>
              );
            })}
          </Stack>
        </Paper>
      </Box>

      {/* Asosiy kontent */}
      <Box sx={{ px: { xs: 2.5, sm: 3.5 }, pb: { xs: 2.5, sm: 3.5 }, pt: 0.5 }}>
        {activeTab === 'targets' && (
          <TargetsTabPanel onOpenCourtSession={handleOpenCourtSessionFromTarget} onCountChange={handleTargetsCountChange} />
        )}

        {activeTab === 'postal' && (
          <PostalTabPanel openIntent={postalIntent} onConsumeIntent={handleConsumePostalIntent} onCountChange={handlePostalCountChange} />
        )}

        {activeTab === 'sessions' && (
          <SessionsTabPanel
            openIntent={sessionIntent}
            onConsumeIntent={handleConsumeSessionIntent}
            onCountChange={handleSessionsCountChange}
          />
        )}

        {activeTab === 'guide' && <CourtGuidePanel onNavigateTab={switchTab} />}
      </Box>
    </Card>
  );
}
