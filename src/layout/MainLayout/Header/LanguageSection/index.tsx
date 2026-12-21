import React, { useEffect, useRef, useState } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ClickAwayListener from '@mui/material/ClickAwayListener';
import Paper from '@mui/material/Paper';
import Popper from '@mui/material/Popper';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import ButtonBase from '@mui/material/ButtonBase';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import Transitions from 'ui-component/extended/Transitions';

// third-party
import { useTranslation } from 'react-i18next';

// assets
import useCustomizationStore from 'store/customizationStore';
import { languageOptions } from 'store/constant';
import { Language } from '@mui/icons-material';

// ==============================|| LANGUAGE - POPPER ||============================== //

const LanguageSection = () => {
  const theme = useTheme();
  const matchesXs = useMediaQuery(theme.breakpoints.down('md'));

  const [open, setOpen] = useState(false);

  const { i18n } = useTranslation();
  const { setLanguage } = useCustomizationStore();
  const anchorRef = useRef<HTMLDivElement | null>(null);

  const handleToggle = () => {
    setOpen((prevOpen) => !prevOpen);
  };

  const handleClose = (event: MouseEvent | TouchEvent | React.MouseEvent<HTMLElement>) => {
    if (anchorRef.current && anchorRef.current.contains(event.target as Node)) {
      return;
    }
    setOpen(false);
  };

  const prevOpen = useRef(open);
  useEffect(() => {
    if (prevOpen.current === true && open === false) {
      anchorRef.current?.focus();
    }
    prevOpen.current = open;
  }, [open]);

  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center' }}>
        <ButtonBase sx={{ borderRadius: '12px' }}>
          <Avatar
            variant="rounded"
            sx={{
              ...(theme.typography as any).commonAvatar,
              ...(theme.typography as any).mediumAvatar,
              transition: 'all .2s ease-in-out',
              background: theme.palette.mode === 'dark' ? '#16204A' : theme.palette.secondary.light,
              color: theme.palette.mode === 'dark' ? '#EDEFFA' : theme.palette.secondary.dark,
              border: theme.palette.mode === 'dark' ? '1px solid #29346B' : 'none',
              '&[aria-controls="menu-list-grow"],&:hover': {
                background: theme.palette.mode === 'dark' ? '#1B2554' : theme.palette.secondary.dark,
                color: theme.palette.mode === 'dark' ? '#EDEFFA' : theme.palette.secondary.light
              }
            }}
            ref={anchorRef}
            aria-controls={open ? 'menu-list-grow' : undefined}
            aria-haspopup="true"
            onClick={handleToggle}
            color="inherit"
          >
            <Language {...({ stroke: 1.5, size: '1.3rem' } as Record<string, unknown>)} />
          </Avatar>
        </ButtonBase>
      </Box>
      <Popper
        placement={matchesXs ? 'bottom' : 'bottom-end'}
        open={open}
        anchorEl={anchorRef.current}
        role={undefined}
        transition
        disablePortal
        popperOptions={{
          modifiers: [
            {
              name: 'offset',
              options: {
                offset: [matchesXs ? 5 : 0, 20]
              }
            }
          ]
        }}
      >
        {({ TransitionProps }) => (
          <Transitions position={matchesXs ? 'top' : 'top-right'} in={open} {...TransitionProps}>
            <Paper>
              <ClickAwayListener onClickAway={handleClose}>
                <MainCard border={false} content={false} boxShadow shadow={theme.shadows[16]}>
                  {languageOptions.map((item, i) => (
                    <div key={i}>
                      <Button
                        key={item.value}
                        onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
                          setLanguage(item.value);
                          i18n.changeLanguage(item.value);
                          handleClose(e);
                        }}
                      >
                        <span
                          className={'fi fi-' + item.img}
                          style={{
                            width: 30,
                            height: 30,
                            margin: '0 5px'
                          }}
                        ></span>
                        {/* <div
                          style={{
                            width: 30,
                            height: 30,
                            margin: '0 5px',
                            borderRadius: '50%',
                            background: `url(${item.img})`,
                            backgroundPosition: 'left top',
                            backgroundSize: 'cover',
                            backgroundRepeat: 'no-repeat'
                          }}
                        ></div> */}
                        <Typography variant="body2">{item.label}</Typography>
                      </Button>
                    </div>
                  ))}
                </MainCard>
              </ClickAwayListener>
            </Paper>
          </Transitions>
        )}
      </Popper>
    </>
  );
};

export default LanguageSection;
