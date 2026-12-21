import React from 'react';
import { Box, SxProps, Theme } from '@mui/material';

export interface LandingTokens {
  isDark: boolean;
  bgMain: string;
  bgCard: string;
  borderCard: string;
  primaryAccent: string;
  mintGlow: string;
  textTitle: string;
  textMuted: string;
}

export function getLandingTokens(isDark: boolean): LandingTokens {
  return {
    isDark,
    bgMain: isDark ? '#06130E' : '#F6FAF7',
    bgCard: isDark ? 'rgba(15, 33, 27, 0.88)' : '#FFFFFF',
    borderCard: isDark ? 'rgba(52, 211, 153, 0.18)' : 'rgba(16, 185, 129, 0.16)',
    primaryAccent: '#10B981',
    mintGlow: isDark ? '#34D399' : '#059669',
    textTitle: isDark ? '#F1F5F9' : '#0F172A',
    textMuted: isDark ? '#94A3B8' : '#475569'
  };
}

interface LandingImageFrameProps {
  src: string;
  alt: string;
  tokens: LandingTokens;
  maxWidth?: string | number | Record<string, string | number>;
  sx?: SxProps<Theme>;
}

export function LandingImageFrame({ src, alt, tokens, maxWidth = { xs: '100%', sm: '540px' }, sx }: LandingImageFrameProps) {
  return (
    <Box
      sx={[
        {
          maxWidth,
          mx: 'auto',
          borderRadius: '24px',
          overflow: 'hidden',
          border: `1.5px solid ${tokens.borderCard}`,
          bgcolor: '#FFFFFF',
          boxShadow: tokens.isDark ? '0 20px 50px rgba(0,0,0,0.6)' : '0 12px 35px rgba(0,0,0,0.08)',
          p: { xs: 1, sm: 1.5 }
        },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : [])
      ]}
    >
      <Box
        component="img"
        src={src}
        alt={alt}
        loading="lazy"
        sx={{
          width: '100%',
          height: 'auto',
          display: 'block',
          borderRadius: '16px',
          imageRendering: '-webkit-optimize-contrast'
        }}
      />
    </Box>
  );
}
