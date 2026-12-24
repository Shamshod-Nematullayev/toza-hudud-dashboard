import React from 'react';
import {
  Box,
  Button,
  Paper,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Typography,
  alpha,
  useTheme
} from '@mui/material';

export interface CleanColumn<T> {
  id: string;
  label: string;
  align?: 'left' | 'right' | 'center';
  minWidth?: number;
  width?: number | string;
  render: (row: T) => React.ReactNode;
}

interface CleanDataTableProps<T extends { _id: string }> {
  columns: CleanColumn<T>[];
  rows: T[];
  loading: boolean;
  total: number;
  page: number; // 0-based
  rowsPerPage: number;
  onPageChange: (nextPage: number) => void;
  onRowsPerPageChange: (nextSize: number) => void;
  onRowClick?: (row: T) => void;
  emptyIcon?: React.ReactNode;
  emptyTitle: string;
  emptyDescription: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
}

export default function CleanDataTable<T extends { _id: string }>({
  columns,
  rows,
  loading,
  total,
  page,
  rowsPerPage,
  onPageChange,
  onRowsPerPageChange,
  onRowClick,
  emptyIcon,
  emptyTitle,
  emptyDescription,
  emptyActionLabel,
  onEmptyAction
}: CleanDataTableProps<T>) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const headerBg = isDark ? alpha(theme.palette.common.white, 0.04) : alpha(theme.palette.grey[100], 0.85);
  const rowHoverBg = isDark ? alpha(theme.palette.primary.main, 0.08) : alpha(theme.palette.primary.main, 0.035);
  const borderColor = isDark ? alpha(theme.palette.common.white, 0.08) : theme.palette.divider;

  return (
    <Paper
      variant="outlined"
      sx={{
        borderRadius: 2.5,
        overflow: 'hidden',
        borderColor,
        bgcolor: 'background.paper'
      }}
    >
      <TableContainer sx={{ width: '100%', overflowX: 'auto' }}>
        <Table size="medium" sx={{ minWidth: 780, borderCollapse: 'separate', borderSpacing: 0 }}>
          <TableHead>
            <TableRow>
              {columns.map((col) => (
                <TableCell
                  key={col.id}
                  align={col.align || 'left'}
                  sx={{
                    width: col.width,
                    minWidth: col.minWidth,
                    py: 1.5,
                    px: 2,
                    bgcolor: headerBg,
                    color: 'text.secondary',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    letterSpacing: '0.02em',
                    textTransform: 'uppercase',
                    borderBottom: `1px solid ${borderColor}`,
                    whiteSpace: 'nowrap'
                  }}
                >
                  {col.label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {loading && rows.length === 0 ? (
              Array.from({ length: 5 }).map((_, idx) => (
                <TableRow key={`skeleton-${idx}`}>
                  {columns.map((col) => (
                    <TableCell key={col.id} sx={{ py: 1.75, px: 2, borderBottom: `1px solid ${borderColor}` }}>
                      <Skeleton variant="text" width={col.align === 'right' ? 90 : '75%'} height={22} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} sx={{ py: 7, px: 3, borderBottom: 'none' }}>
                  <Stack spacing={1.25} sx={{ alignItems: 'center', textAlign: 'center', maxWidth: 440, mx: 'auto' }}>
                    {emptyIcon && (
                      <Box
                        sx={{
                          width: 52,
                          height: 52,
                          borderRadius: '14px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          bgcolor: isDark ? alpha(theme.palette.primary.main, 0.14) : alpha(theme.palette.primary.main, 0.08),
                          color: 'primary.main',
                          mb: 0.5
                        }}
                      >
                        {emptyIcon}
                      </Box>
                    )}
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary' }}>
                      {emptyTitle}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.55 }}>
                      {emptyDescription}
                    </Typography>
                    {emptyActionLabel && onEmptyAction && (
                      <Button variant="contained" size="small" onClick={onEmptyAction} sx={{ mt: 1, textTransform: 'none', px: 2.25 }}>
                        {emptyActionLabel}
                      </Button>
                    )}
                  </Stack>
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row, rowIdx) => {
                const isLast = rowIdx === rows.length - 1;
                return (
                  <TableRow
                    key={row._id}
                    hover
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    sx={{
                      cursor: onRowClick ? 'pointer' : 'default',
                      transition: 'background-color 0.15s ease',
                      '&:hover': {
                        bgcolor: `${rowHoverBg} !important`
                      },
                      '& td': {
                        py: 1.6,
                        px: 2,
                        borderBottom: isLast ? 'none' : `1px solid ${borderColor}`,
                        verticalAlign: 'middle'
                      }
                    }}
                  >
                    {columns.map((col) => (
                      <TableCell key={col.id} align={col.align || 'left'}>
                        {col.render(row)}
                      </TableCell>
                    ))}
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePagination
        component="div"
        count={total}
        page={page}
        rowsPerPage={rowsPerPage}
        onPageChange={(_, nextPage) => onPageChange(nextPage)}
        onRowsPerPageChange={(e) => {
          onRowsPerPageChange(Number(e.target.value));
          onPageChange(0);
        }}
        rowsPerPageOptions={[10, 20, 50]}
        labelRowsPerPage="Sahifadagi qatorlar:"
        labelDisplayedRows={({ from, to, count }) => `${count} tadan ${from}–${to}`}
        sx={{
          borderTop: `1px solid ${borderColor}`,
          bgcolor: isDark ? alpha(theme.palette.common.white, 0.02) : alpha(theme.palette.grey[50], 0.6),
          px: 1
        }}
      />
    </Paper>
  );
}
