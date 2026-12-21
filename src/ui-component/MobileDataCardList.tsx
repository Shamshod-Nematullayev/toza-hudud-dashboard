import React from 'react';
import {
  Box,
  Checkbox,
  Divider,
  Paper,
  Skeleton,
  Stack,
  TablePagination,
  Typography,
  useTheme
} from '@mui/material';
import { alpha } from '@mui/material/styles';

export interface MobileCardField {
  label: string;
  value: React.ReactNode;
  fullWidth?: boolean;
  align?: 'left' | 'right';
}

export interface MobileDataCardListProps<T extends { id?: string | number; _id?: string }> {
  rows: T[];
  loading?: boolean;
  emptyMessage?: string;
  getRowId?: (row: T, index: number) => string | number;
  renderTitle: (row: T, index: number) => React.ReactNode;
  renderSubtitle?: (row: T, index: number) => React.ReactNode;
  renderBadge?: (row: T, index: number) => React.ReactNode;
  getFields: (row: T, index: number) => MobileCardField[];
  renderActions?: (row: T, index: number) => React.ReactNode;
  selectable?: boolean;
  selectedIds?: Array<string | number>;
  onToggleSelect?: (id: string | number, row: T) => void;
  pagination?: {
    page: number; // 0-indexed
    pageSize: number;
    total: number;
    pageSizeOptions?: number[];
    onPageChange: (page: number) => void;
    onPageSizeChange: (pageSize: number) => void;
  };
  skeletonCount?: number;
}

function MobileDataCardList<T extends { id?: string | number; _id?: string }>({
  rows,
  loading = false,
  emptyMessage = "Ma'lumot topilmadi",
  getRowId = (row, idx) => row.id ?? row._id ?? idx,
  renderTitle,
  renderSubtitle,
  renderBadge,
  getFields,
  renderActions,
  selectable = false,
  selectedIds = [],
  onToggleSelect,
  pagination,
  skeletonCount = 4
}: MobileDataCardListProps<T>) {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const selectedSet = new Set(selectedIds.map(String));

  return (
    <Box sx={{ width: '100%' }}>
      {loading ? (
        <Stack spacing={1.25} sx={{ p: { xs: 1, sm: 1.5 } }}>
          {Array.from({ length: skeletonCount }).map((_, idx) => (
            <Paper
              key={idx}
              elevation={0}
              sx={{
                p: 1.5,
                borderRadius: 2,
                border: '1px solid',
                borderColor: 'divider'
              }}
            >
              <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', mb: 1 }}>
                <Box sx={{ flex: 1 }}>
                  <Skeleton width="60%" height={20} />
                  <Skeleton width="40%" height={16} />
                </Box>
                <Skeleton width={70} height={24} sx={{ borderRadius: 3 }} />
              </Stack>
              <Divider sx={{ my: 1 }} />
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
                <Skeleton height={32} />
                <Skeleton height={32} />
              </Box>
            </Paper>
          ))}
        </Stack>
      ) : rows.length === 0 ? (
        <Paper
          elevation={0}
          sx={{
            m: { xs: 1, sm: 1.5 },
            p: 4,
            textAlign: 'center',
            borderRadius: 2,
            border: '1px dashed',
            borderColor: 'divider',
            bgcolor: isDark ? alpha(theme.palette.background.paper, 0.4) : 'background.paper'
          }}
        >
          <Typography variant="subtitle2" sx={{ color: 'text.secondary', fontWeight: 600 }}>
            {emptyMessage}
          </Typography>
        </Paper>
      ) : (
        <Stack spacing={1.25} sx={{ p: { xs: 1, sm: 1.5 } }}>
          {rows.map((row, index) => {
            const rowId = getRowId(row, index);
            const isSelected = selectedSet.has(String(rowId));
            const fields = getFields(row, index);
            const actions = renderActions?.(row, index);

            return (
              <Paper
                key={String(rowId)}
                elevation={0}
                sx={{
                  p: 1.5,
                  borderRadius: 2,
                  border: '1px solid',
                  borderColor: isSelected ? 'primary.main' : 'divider',
                  bgcolor: isSelected
                    ? alpha(theme.palette.primary.main, isDark ? 0.14 : 0.05)
                    : isDark
                      ? alpha(theme.palette.background.paper, 0.9)
                      : 'background.paper',
                  transition: 'border-color 150ms ease, background-color 150ms ease'
                }}
              >
                <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <Stack direction="row" spacing={0.5} sx={{ alignItems: 'flex-start', minWidth: 0, flex: 1 }}>
                    {selectable && (
                      <Checkbox
                        size="small"
                        checked={isSelected}
                        onChange={() => onToggleSelect?.(rowId, row)}
                        sx={{ p: 0.25, mt: 0.1, ml: -0.5, flexShrink: 0 }}
                        inputProps={{ 'aria-label': `Tanlash ${String(rowId)}` }}
                      />
                    )}
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Typography
                        variant="subtitle2"
                        component="div"
                        sx={{
                          fontWeight: 700,
                          color: 'text.primary',
                          wordBreak: 'break-word'
                        }}
                      >
                        {renderTitle(row, index)}
                      </Typography>
                      {renderSubtitle && (
                        <Typography
                          variant="caption"
                          component="div"
                          sx={{ color: 'text.secondary', mt: 0.25, wordBreak: 'break-word' }}
                        >
                          {renderSubtitle(row, index)}
                        </Typography>
                      )}
                    </Box>
                  </Stack>
                  {renderBadge && <Box sx={{ flexShrink: 0, ml: 1 }}>{renderBadge(row, index)}</Box>}
                </Stack>

                {fields.length > 0 && (
                  <>
                    <Divider sx={{ my: 1, borderColor: 'divider' }} />
                    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1 }}>
                      {fields.map((field, fIdx) => (
                        <Box
                          key={`${field.label}-${fIdx}`}
                          sx={{
                            gridColumn: field.fullWidth ? '1 / -1' : undefined,
                            textAlign: field.align ?? 'left',
                            minWidth: 0
                          }}
                        >
                          <Typography
                            variant="caption"
                            sx={{
                              color: 'text.secondary',
                              fontSize: '0.68rem',
                              lineHeight: 1.2,
                              display: 'block'
                            }}
                          >
                            {field.label}
                          </Typography>
                          <Typography
                            variant="body2"
                            component="div"
                            sx={{
                              fontWeight: 600,
                              color: 'text.primary',
                              fontSize: '0.8rem',
                              mt: 0.2,
                              wordBreak: 'break-word'
                            }}
                          >
                            {field.value === null || field.value === undefined || field.value === '' ? '—' : field.value}
                          </Typography>
                        </Box>
                      ))}
                    </Box>
                  </>
                )}

                {actions && (
                  <Stack
                    direction="row"
                    spacing={0.75}
                    sx={{
                      mt: 1.1,
                      pt: 0.9,
                      borderTop: '1px solid',
                      borderColor: 'divider',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      flexWrap: 'wrap'
                    }}
                  >
                    {actions}
                  </Stack>
                )}
              </Paper>
            );
          })}
        </Stack>
      )}

      {pagination && (
        <TablePagination
          component="div"
          count={pagination.total}
          page={Math.max(0, pagination.page)}
          rowsPerPage={pagination.pageSize}
          rowsPerPageOptions={pagination.pageSizeOptions ?? [15, 30, 50]}
          onPageChange={(_, newPage) => pagination.onPageChange(newPage)}
          onRowsPerPageChange={(e) => pagination.onPageSizeChange(Number(e.target.value))}
          labelRowsPerPage="Sahifada:"
          labelDisplayedRows={({ from, to, count }) => `${from}–${to} / ${count !== -1 ? count : `>${to}`}`}
          sx={{
            borderTop: '1px solid',
            borderColor: 'divider',
            '.MuiTablePagination-toolbar': {
              px: { xs: 1, sm: 2 },
              flexWrap: 'wrap',
              justifyContent: 'center',
              gap: 0.5
            },
            '.MuiTablePagination-spacer': { display: { xs: 'none', sm: 'block' } }
          }}
        />
      )}
    </Box>
  );
}

export default MobileDataCardList;
