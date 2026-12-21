import React from 'react';
import { Box, Card, Skeleton, Typography, useTheme } from '@mui/material';
import { alpha } from '@mui/material/styles';
import Grid from '@mui/material/Grid';
import { IconCheck, IconClock, IconFileText, IconUser, IconX } from '@tabler/icons-react';
import { IStats } from '../types';
import { PendingStatusTab } from '../hooks/usePendingNewAbonents';

interface KpiStatCardProps {
  title: string;
  value: number;
  loading: boolean;
  active: boolean;
  colorKey: 'primary' | 'warning' | 'info' | 'success' | 'error';
  icon: React.ReactNode;
  gridSize: { xs: number; sm: number; md: number };
  onClick: () => void;
}

function KpiStatCard({ title, value, loading, active, colorKey, icon, gridSize, onClick }: KpiStatCardProps) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const paletteColor = theme.palette[colorKey].main;

  return (
    <Grid size={gridSize}>
      <Card
        elevation={0}
        onClick={onClick}
        sx={{
          p: { xs: 1, sm: 1.5 },
          borderRadius: '14px',
          border: '1px solid',
          borderColor: active ? `${colorKey}.main` : theme.palette.divider,
          bgcolor: 'background.paper',
          boxShadow: active ? `0 6px 20px ${alpha(paletteColor, 0.15)}` : 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          transition: 'all 0.2s',
          '&:hover': { transform: 'translateY(-2px)' }
        }}
      >
        <Box>
          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, display: 'block', fontSize: { xs: '0.68rem', sm: '0.75rem' } }}>
            {title}
          </Typography>
          <Typography
            variant="h3"
            sx={{
              fontWeight: 800,
              mt: 0.3,
              color: colorKey === 'primary' ? 'text.primary' : `${colorKey}.main`,
              fontSize: { xs: '0.95rem', sm: '1.25rem' }
            }}
          >
            {loading ? <Skeleton width={40} /> : value}
          </Typography>
        </Box>
        <Box
          sx={{
            width: { xs: 32, sm: 40 },
            height: { xs: 32, sm: 40 },
            borderRadius: '10px',
            bgcolor: isDark ? alpha(paletteColor, 0.2) : alpha(paletteColor, 0.1),
            color: paletteColor,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}
        >
          {icon}
        </Box>
      </Card>
    </Grid>
  );
}

interface PendingAbonentStatsProps {
  stats: IStats;
  loading: boolean;
  statusTab: PendingStatusTab;
  onSelectTab: (tab: PendingStatusTab) => void;
}

export default function PendingAbonentStats({ stats, loading, statusTab, onSelectTab }: PendingAbonentStatsProps) {
  return (
    <Grid container spacing={{ xs: 1, sm: 1.5, md: 2 }} sx={{ mb: { xs: 1.5, sm: 2.5 } }}>
      <KpiStatCard
        title="JAMI"
        value={stats.total}
        loading={loading}
        active={statusTab === 'all'}
        colorKey="primary"
        icon={<IconUser size={18} />}
        gridSize={{ xs: 6, sm: 4, md: 2.4 }}
        onClick={() => onSelectTab('all')}
      />
      <KpiStatCard
        title="KUTILAYOTGAN"
        value={stats.pending}
        loading={loading}
        active={statusTab === 'pending'}
        colorKey="warning"
        icon={<IconClock size={18} />}
        gridSize={{ xs: 6, sm: 4, md: 2.4 }}
        onClick={() => onSelectTab('pending')}
      />
      <KpiStatCard
        title="HUJJAT CHIQARILGAN"
        value={stats.document_created || 0}
        loading={loading}
        active={statusTab === 'document_created'}
        colorKey="info"
        icon={<IconFileText size={18} />}
        gridSize={{ xs: 6, sm: 4, md: 2.4 }}
        onClick={() => onSelectTab('document_created')}
      />
      <KpiStatCard
        title="TASDIQLANGAN"
        value={stats.approved}
        loading={loading}
        active={statusTab === 'approved'}
        colorKey="success"
        icon={<IconCheck size={18} />}
        gridSize={{ xs: 6, sm: 4, md: 2.4 }}
        onClick={() => onSelectTab('approved')}
      />
      <KpiStatCard
        title="BEKOR QILINGAN"
        value={stats.rejected}
        loading={loading}
        active={statusTab === 'rejected'}
        colorKey="error"
        icon={<IconX size={18} />}
        gridSize={{ xs: 12, sm: 8, md: 2.4 }}
        onClick={() => onSelectTab('rejected')}
      />
    </Grid>
  );
}
