import React from 'react';
import MuiToolbar from '@mui/material/Toolbar';
import { Alert } from '@mui/material';

export interface ActPackStats {
  newActsCount?: number;
  warnedActsCount?: number;
  checkedActsCount?: number;
  rejectedActsCount?: number;
  fixedActsCount?: number;
}

interface ToolbarProps {
  stats?: ActPackStats;
}

function Toolbar({ stats }: ToolbarProps) {
  return (
    <MuiToolbar sx={{ gap: '5px' }}>
      <Alert color="info">Yangi: {stats?.newActsCount}</Alert>
      <Alert color="warning">Ogohlantirilgan: {stats?.warnedActsCount}</Alert>
      <Alert color="success">Tekshirilgan: {stats?.checkedActsCount}</Alert>
      <Alert color="error">Bekor qilingan: {stats?.rejectedActsCount}</Alert>
    </MuiToolbar>
  );
}
// warnedActsCount,
// fixedActsCount,
// rejectedActsCount,
// checkedActsCount,
// newActsCount

export default Toolbar;
