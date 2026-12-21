import type {} from '@mui/x-data-grid/themeAugmentation';
import type { BaseTheme, Components } from '@mui/material/styles';
import type { GridLocaleText } from '@mui/x-data-grid';
import i18n from 'languageConfig';
import type { ThemeOption } from './index';

export default function componentStyleOverrides(theme: ThemeOption): Components<BaseTheme> {
  // Mavzu til o'zgarganda qayta yaratiladi — matnlar aynan shu til bilan olinadi
  const t = i18n.getFixedT(theme?.customization?.language || i18n.language);
  const bgColor = theme?.customization?.mode === 'dark' ? theme.colors.darkBackground : theme.colors?.grey50;
  return {
    MuiButton: {
      styleOverrides: {
        root: {
          fontWeight: 500,
          borderRadius: '4px'
        }
      }
    },
    MuiPaper: {
      defaultProps: {
        elevation: 0
      },
      styleOverrides: {
        root: {
          backgroundImage: 'none'
        },
        rounded: {
          borderRadius: `${theme?.customization?.borderRadius}px`
        }
      }
    },
    MuiCardHeader: {
      styleOverrides: {
        root: {
          color: theme.colors?.textDark,
          padding: '24px'
        },
        title: {
          fontSize: '1.125rem'
        }
      }
    },
    MuiCardContent: {
      styleOverrides: {
        root: {
          padding: '24px'
        }
      }
    },
    MuiCardActions: {
      styleOverrides: {
        root: {
          padding: '24px'
        }
      }
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          color: theme.darkTextPrimary,
          paddingTop: '10px',
          paddingBottom: '10px',
          '&.Mui-selected': {
            color: theme.menuSelected,
            backgroundColor: theme.menuSelectedBack,
            '&:hover': {
              backgroundColor: theme.menuSelectedBack
            },
            '& .MuiListItemIcon-root': {
              color: theme.menuSelected
            }
          },
          '&:hover': {
            backgroundColor: theme.menuSelectedBack,
            color: theme.menuSelected,
            '& .MuiListItemIcon-root': {
              color: theme.menuSelected
            }
          }
        }
      }
    },
    MuiListItemIcon: {
      styleOverrides: {
        root: {
          color: theme.darkTextPrimary,
          minWidth: '36px'
        }
      }
    },
    MuiListItemText: {
      styleOverrides: {
        primary: {
          color: theme.textDark
        }
      }
    },
    MuiInputBase: {
      styleOverrides: {
        input: {
          color: theme.textDark,
          '&::placeholder': {
            color: theme.darkTextSecondary,
            fontSize: '0.875rem'
          }
        }
      }
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          background: bgColor,
          borderRadius: `${theme?.customization?.borderRadius}px`,
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: theme.colors?.grey400
          },
          '&:hover $notchedOutline': {
            borderColor: theme.colors?.primaryLight
          },
          '&.MuiInputBase-multiline': {
            padding: 1
          }
        },
        input: {
          fontWeight: 500,
          background: bgColor,
          padding: '15.5px 14px',
          borderRadius: `${theme?.customization?.borderRadius}px`,
          '&.MuiInputBase-inputSizeSmall': {
            padding: '10px 14px',
            '&.MuiInputBase-inputAdornedStart': {
              paddingLeft: 0
            }
          }
        },
        inputAdornedStart: {
          paddingLeft: 4
        },
        notchedOutline: {
          borderRadius: `${theme?.customization?.borderRadius}px`
        }
      } as NonNullable<NonNullable<Components<BaseTheme>['MuiOutlinedInput']>['styleOverrides']>
    },
    MuiSlider: {
      styleOverrides: {
        root: {
          '&.Mui-disabled': {
            color: theme.colors?.grey300
          }
        },
        mark: {
          backgroundColor: theme.paper,
          width: '4px'
        },
        valueLabel: {
          backgroundColor: theme.customization.mode === 'dark' ? theme.background : theme.lightTextPrimary
        }
      }
    },
    MuiDivider: {
      styleOverrides: {
        root: {
          borderColor: theme.divider,
          opacity: 1
        }
      }
    },
    MuiAvatar: {
      styleOverrides: {
        root: {
          color: theme.colors?.primaryDark,
          background: theme.colors?.primary200
        }
      }
    },
    MuiChip: {
      styleOverrides: {
        root: {
          '&.MuiChip-deletable .MuiChip-deleteIcon': {
            color: 'inherit'
          }
        }
      }
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          color: theme.paper,
          background: theme.colors?.grey700
        }
      }
    },
    MuiDataGrid: {
      defaultProps: {
        localeText: {
          noRowsLabel: t('dataGrid.noRowsLabel'),
          footerRowSelected: (count: number) => t('dataGrid.footerRowSelected', { count }), //`${count} ta tanlangan`,
          // DataGrid v8+ sahifalash matnlarini shu kalitlardan oladi (MuiTablePagination ichidagilar e'tiborsiz qoladi)
          paginationRowsPerPage: t('dataGrid.labelRowsPerPage'),
          paginationDisplayedRows: ({ from, to, count }: { from: number; to: number; count: number }) =>
            t('dataGrid.labelDisplayedRows', { from, to, count }),
          MuiTablePagination: {
            labelRowsPerPage: t('dataGrid.labelRowsPerPage'), //'Sahifadagi qatorlar:',
            labelDisplayedRows: ({ from, to, count }: { from: number; to: number; count: number }) =>
              t('dataGrid.labelDisplayedRows', { from, to, count }) // ({ from, to, count }) => `${count} ta jami ${from} dan ${to gacha}`
          }
        } as Partial<GridLocaleText>
      },
      styleOverrides: {
        root: {
          '& .MuiDataGrid-footerContainer': {
            flexShrink: 0 // Prevent shrinking of pagination area
          },

          '& .MuiToolbar-root': {
            padding: 0
          }
        }
      }
    }
  };
}
