import React from 'react';
import { Box } from '@mui/material';
import { useTheme } from '@mui/material/styles';

import { getLandingTokens } from './components/landingThemeTokens';
import { useLandingAuth } from './hooks/useLandingAuth';
import LandingHeader from './components/LandingHeader';
import LandingHeroSection from './components/LandingHeroSection';
import LandingEcosystemAndProblems from './components/LandingEcosystemAndProblems';
import LandingWorkflowSections from './components/LandingWorkflowSections';
import LandingManagementAndCta from './components/LandingManagementAndCta';
import LandingContactAndFooter from './components/LandingContactAndFooter';

export default function LandingPage() {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const tokens = getLandingTokens(isDark);
  const auth = useLandingAuth();

  const scrollToSection = (id: string): void => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: tokens.bgMain,
        color: tokens.textTitle,
        position: 'relative',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
      }}
    >
      {/* Background ambient lighting accents */}
      <Box
        sx={{
          position: 'absolute',
          top: '-150px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: { xs: '100%', md: '1000px' },
          height: '600px',
          background: isDark
            ? 'radial-gradient(circle, rgba(16, 185, 129, 0.16) 0%, rgba(6, 19, 14, 0) 70%)'
            : 'radial-gradient(circle, rgba(16, 185, 129, 0.12) 0%, rgba(246, 250, 247, 0) 70%)',
          pointerEvents: 'none',
          zIndex: 0
        }}
      />

      <LandingHeader
        tokens={tokens}
        existingToken={auth.existingToken}
        onScrollToSection={scrollToSection}
        onScrollToLogin={auth.scrollToLogin}
      />

      <LandingHeroSection
        tokens={tokens}
        loginValues={auth.loginValues}
        setLoginValues={auth.setLoginValues}
        showPassword={auth.showPassword}
        setShowPassword={auth.setShowPassword}
        isSubmitting={auth.isSubmitting}
        loginSectionRef={auth.loginSectionRef}
        onLoginSubmit={auth.handleLoginSubmit}
        onScrollToLogin={auth.scrollToLogin}
        onScrollToSection={scrollToSection}
      />

      <LandingEcosystemAndProblems tokens={tokens} />

      <LandingWorkflowSections tokens={tokens} />

      <LandingManagementAndCta tokens={tokens} onScrollToLogin={auth.scrollToLogin} />

      <LandingContactAndFooter tokens={tokens} onScrollToSection={scrollToSection} onScrollToLogin={auth.scrollToLogin} />
    </Box>
  );
}
