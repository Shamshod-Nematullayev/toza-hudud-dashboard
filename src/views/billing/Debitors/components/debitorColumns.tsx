import React from 'react';
import { Chip, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { EditOutlined, VisibilityOutlined } from '@mui/icons-material';
import { GridColDef } from '@mui/x-data-grid';
import { fmtMoney, getHetPhoneSyncCfg, OperationalQueue, QUEUE_CFG, SUBSTATUS_MAP } from '../constants';
import { DebitorStatus, HET_ACCOUNT_CFG, HetAccountStatus, PHONE_CFG, PhoneStatus, STATUS_CFG } from '../types';

interface GetDebitorColumnsParams {
  page: number;
  pageSize: number;
  rows: any[];
  onShow: (id: string) => void;
}

export function getDebitorColumns({ page, pageSize, rows, onShow }: GetDebitorColumnsParams): GridColDef[] {
  return [
    {
      field: 'orderNumber',
      headerName: '№',
      width: 55,
      sortable: false,
      filterable: false,
      renderCell: (params) => {
        const index = rows?.findIndex((r: any) => r._id === params.row._id);
        return page * pageSize + (index != null && index >= 0 ? index + 1 : 1);
      }
    },
    {
      field: 'fullName',
      headerName: 'F.I.SH',
      flex: 1.5,
      minWidth: 200,
      renderCell: ({ row }) => (
        <Stack spacing={0.3} sx={{ py: 0.5 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, color: 'text.primary', lineHeight: 1.2 }}>
            {row.fullName}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: 11 }}>
            Hisob: <strong>{row.accountNumber || '-'}</strong>
          </Typography>
        </Stack>
      )
    },
    {
      field: 'debtAmount',
      headerName: 'Qarzdorlik',
      flex: 1,
      minWidth: 140,
      renderCell: ({ row }) => (
        <Stack spacing={0.2} sx={{ py: 0.5 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'error.main' }}>
            {fmtMoney(row.debtAmount)}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontSize: 11 }}>
            {row.debtMonths > 0 ? `${row.debtMonths} oylik qarz` : 'Yangi'}
          </Typography>
        </Stack>
      )
    },
    {
      field: 'accountNumberEtk',
      headerName: 'Elektr hisob (ETK)',
      flex: 1,
      minWidth: 150,
      renderCell: ({ row }) => {
        const hetStatus = row.hetAccountStatus || 'new';
        const cfg = HET_ACCOUNT_CFG[hetStatus as HetAccountStatus] || HET_ACCOUNT_CFG.new;
        return (
          <Stack spacing={0.3} sx={{ py: 0.5 }}>
            <Typography variant="body2" sx={{ fontWeight: 600, fontFamily: 'monospace' }}>
              {row.accountNumberEtk || '-'}
            </Typography>
            <Chip
              label={cfg.label}
              size="small"
              color={cfg.color as any}
              variant="outlined"
              sx={{ height: 18, fontSize: 10, alignSelf: 'flex-start' }}
            />
          </Stack>
        );
      }
    },
    {
      field: 'primaryPhone',
      headerName: 'Telefon raqam',
      flex: 1,
      minWidth: 150,
      renderCell: ({ row }) => {
        const pStatus = row.phoneStatus || 'new';
        const cfg = PHONE_CFG[pStatus as PhoneStatus] || PHONE_CFG.new;
        const hetSyncCfg = getHetPhoneSyncCfg(row);
        return (
          <Stack spacing={0.3} sx={{ py: 0.5 }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {row.primaryPhone ? `+998 ${row.primaryPhone}` : "Raqam yo'q"}
            </Typography>
            <Chip
              label={cfg.label}
              size="small"
              color={cfg.color as any}
              variant="outlined"
              sx={{ height: 18, fontSize: 10, alignSelf: 'flex-start' }}
            />
            {hetSyncCfg && (
              <Chip label={hetSyncCfg.label} size="small" color={hetSyncCfg.color} sx={{ height: 18, fontSize: 10, alignSelf: 'flex-start' }} />
            )}
          </Stack>
        );
      }
    },
    {
      field: 'operationalQueue',
      headerName: 'Operatsion holat',
      flex: 1.1,
      minWidth: 160,
      renderCell: ({ row }) => {
        const qKey = row.operationalQueue as OperationalQueue;
        const qCfg = qKey && QUEUE_CFG[qKey] ? QUEUE_CFG[qKey] : null;
        const sKey = row.status as DebitorStatus;
        const sCfg = STATUS_CFG[sKey] || STATUS_CFG.data_needs_attention;
        const subLabel = row.subStatus ? SUBSTATUS_MAP[row.subStatus] || row.subStatus : null;

        return (
          <Stack spacing={0.3} sx={{ py: 0.5 }}>
            {qCfg ? (
              <Chip label={qCfg.label} size="small" color={qCfg.color as any} sx={{ height: 20, fontSize: 11, fontWeight: 700, alignSelf: 'flex-start' }} />
            ) : (
              <Chip label={sCfg.label} size="small" color={sCfg.color as any} variant="outlined" sx={{ height: 20, fontSize: 11, alignSelf: 'flex-start' }} />
            )}
            {subLabel && (
              <Typography variant="caption" color="text.secondary" sx={{ fontSize: 10.5 }}>
                {subLabel}
              </Typography>
            )}
          </Stack>
        );
      }
    },
    {
      field: 'actions',
      headerName: '',
      width: 80,
      sortable: false,
      filterable: false,
      disableColumnMenu: true,
      renderCell: ({ row }) => (
        <Stack direction="row" spacing={0.5}>
          <Tooltip title="Ko'rish">
            <IconButton size="small" onClick={() => onShow(row._id)}>
              <VisibilityOutlined fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Tahrirlash">
            <IconButton size="small" onClick={() => onShow(row._id)}>
              <EditOutlined fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      )
    }
  ];
}
