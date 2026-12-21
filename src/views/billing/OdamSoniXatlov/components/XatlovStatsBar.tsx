import React from 'react';
import { Avatar, Box, Card, CardContent, Grid, Typography } from '@mui/material';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import DoDisturbAltOutlinedIcon from '@mui/icons-material/DoDisturbAltOutlined';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';
import PendingActionsOutlinedIcon from '@mui/icons-material/PendingActionsOutlined';

export interface XatlovStats {
  totalRequests: number;
  newRequests: number;
  totalDocuments: number;
  activeDocuments: number;
  completedDocuments: number;
  pendingDocuments: number;
  canceledDocuments: number;
}

interface StatCardProps {
  value: number;
  label: string;
  colorKey: 'primary' | 'info' | 'success' | 'warning' | 'error';
  icon: React.ReactNode;
  isMobile: boolean;
  valueColor?: string;
  selected?: boolean;
  onClick?: () => void;
}

function StatCard({ value, label, colorKey, icon, isMobile, valueColor, selected, onClick }: StatCardProps) {
  return (
    <Grid size={{ xs: 6, sm: 6, md: 3 }}>
      <Card
        variant="outlined"
        onClick={onClick}
        sx={{
          borderRadius: 3,
          bgcolor: 'background.default',
          ...(onClick && {
            cursor: 'pointer',
            border: '1px solid',
            borderColor: selected ? `${colorKey}.main` : 'divider',
            transition: 'all 0.2s',
            '&:hover': { borderColor: `${colorKey}.main`, transform: 'translateY(-2px)' }
          })
        }}
      >
        <CardContent sx={{ p: { xs: 1.2, sm: 2 }, display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 2 } }}>
          <Avatar sx={{ bgcolor: `${colorKey}.light`, color: `${colorKey}.main`, width: { xs: 36, sm: 48 }, height: { xs: 36, sm: 48 } }}>
            {icon}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant={isMobile ? 'subtitle1' : 'h3'} sx={{ fontWeight: 800, color: valueColor }}>
              {value}
            </Typography>
            <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: { xs: '0.68rem', sm: '0.75rem' } }} noWrap>
              {label}
            </Typography>
          </Box>
        </CardContent>
      </Card>
    </Grid>
  );
}

interface XatlovStatsBarProps {
  activeTab: number;
  stats: XatlovStats;
  isMobile: boolean;
  dalolatnomaStatusFilter: string;
  onFilterStatus: (status: string) => void;
}

export default function XatlovStatsBar({
  activeTab,
  stats,
  isMobile,
  dalolatnomaStatusFilter,
  onFilterStatus
}: XatlovStatsBarProps) {
  const iconSize = isMobile ? 'small' : 'medium';

  return (
    <Grid container spacing={{ xs: 1, sm: 1.5, md: 2 }} sx={{ mb: { xs: 1.5, md: 3 } }}>
      {activeTab === 1 ? (
        <>
          <StatCard
            value={stats.totalDocuments}
            label="Jami Dalolatnomalar"
            colorKey="info"
            icon={<AssignmentOutlinedIcon fontSize={iconSize} />}
            isMobile={isMobile}
            selected={dalolatnomaStatusFilter === 'all'}
            onClick={() => onFilterStatus('all')}
          />
          <StatCard
            value={stats.completedDocuments || 0}
            label="Bajarildi"
            colorKey="success"
            valueColor="success.main"
            icon={<CheckCircleOutlinedIcon fontSize={iconSize} />}
            isMobile={isMobile}
            selected={dalolatnomaStatusFilter === 'bajarildi'}
            onClick={() => onFilterStatus('bajarildi')}
          />
          <StatCard
            value={stats.pendingDocuments || 0}
            label="Kutilmoqda"
            colorKey="warning"
            valueColor="warning.main"
            icon={<PendingActionsOutlinedIcon fontSize={iconSize} />}
            isMobile={isMobile}
            selected={dalolatnomaStatusFilter === 'bajarilmadi'}
            onClick={() => onFilterStatus('bajarilmadi')}
          />
          <StatCard
            value={stats.canceledDocuments || 0}
            label="Bekor qilingan"
            colorKey="error"
            valueColor="error.main"
            icon={<DoDisturbAltOutlinedIcon fontSize={iconSize} />}
            isMobile={isMobile}
            selected={dalolatnomaStatusFilter === 'bekor_qilingan'}
            onClick={() => onFilterStatus('bekor_qilingan')}
          />
        </>
      ) : (
        <>
          <StatCard
            value={stats.totalRequests}
            label="Jami xatlov"
            colorKey="primary"
            icon={<GroupOutlinedIcon fontSize={iconSize} />}
            isMobile={isMobile}
          />
          <StatCard
            value={stats.newRequests}
            label="Yangi (hujjatsiz)"
            colorKey="warning"
            valueColor="warning.main"
            icon={<PendingActionsOutlinedIcon fontSize={iconSize} />}
            isMobile={isMobile}
          />
          <StatCard
            value={stats.totalDocuments}
            label="Dalolatnomalar"
            colorKey="info"
            icon={<AssignmentOutlinedIcon fontSize={iconSize} />}
            isMobile={isMobile}
          />
          <StatCard
            value={stats.completedDocuments || 0}
            label="Bajarilgan"
            colorKey="success"
            valueColor="success.main"
            icon={<CheckCircleOutlinedIcon fontSize={iconSize} />}
            isMobile={isMobile}
          />
        </>
      )}
    </Grid>
  );
}
