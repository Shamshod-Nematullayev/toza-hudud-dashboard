import PropTypes from 'prop-types';

// material-ui
import { useTheme } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';

// project imports
import LogoSection from '../LogoSection';
import SearchSection from './SearchSection';
import NotificationSection from './NotificationSection';
import ProfileSection from './ProfileSection';

// assets
import { IconMenu2 } from '@tabler/icons-react';
import LanguageSection from './LanguageSection';
import { useEffect, useRef } from 'react';
import { Tooltip } from '@mui/material';
import SearchAbonentSection from './SearchAbonentSection/SearchAbonentSection';
import MurojaatlarSection from './MurojaatlarSection';
import InspectorSubmissionsSection from './InspectorSubmissionsSection';
import useCustomizationStore from 'store/customizationStore';
import CompanySelector from './CompanySelector';
import ExtraMenuSection from './ExtraMenuSection';
import PinnedPagesSection from './PinnedPagesSection';
import DashboardModeSwitcher from './DashboardModeSwitcher';

// ==============================|| MAIN NAVBAR / HEADER ||============================== //

const Header = ({ handleLeftDrawerToggle }: { handleLeftDrawerToggle: () => void }) => {
  const theme = useTheme();
  const menuButtonRef = useRef<HTMLDivElement>(null);
  const { user, menuSettings } = useCustomizationStore();
  const isProductAdmin = user?.roles?.includes('product_admin');
  const isAuthorizedStm = Boolean(user?.roles?.includes('stm') && (user?.allowedCompanyIds?.length ?? 0) > 0);
  const canSwitchCompany = Boolean(isProductAdmin || isAuthorizedStm);
  const showCompanySelector = canSwitchCompany && Boolean(menuSettings.showCompanySelectorInHeader);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Mac uchun metaKey ham tekshiramiz
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();

        menuButtonRef.current?.click();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <>
      {/* logo & toggler button */}
      <Box
        sx={{
          width: 228,
          height: 50,
          display: 'flex',
          alignItems: 'center',
          [theme.breakpoints.down('md')]: {
            width: 'auto'
          }
        }}
      >
        <Box component="span" sx={{ display: { xs: 'none', md: 'block' }, flexGrow: 1 }}>
          <LogoSection />
        </Box>
        <ButtonBase id="tour-sidebar-toggle" sx={{ borderRadius: '8px', overflow: 'hidden' }}>
          <Tooltip title="Asosiy menyu (Ctrl+B)" placement="bottom">
            <Avatar
              ref={menuButtonRef}
              variant="rounded"
              sx={{
                // @ts-ignore
                ...theme.typography.commonAvatar,
                // @ts-ignore
                ...theme.typography.mediumAvatar,
                transition: 'all .2s ease-in-out',
                background: theme.palette.secondary.light,
                color: theme.palette.secondary.dark,
                '&:hover': {
                  background: theme.palette.secondary.dark,
                  color: theme.palette.secondary.light
                }
              }}
              onClick={handleLeftDrawerToggle}
              color="inherit"
            >
              <IconMenu2 stroke={1.5} size="1.3rem" />
            </Avatar>
          </Tooltip>
        </ButtonBase>
      </Box>

      {/* header search */}
      <Box id="tour-header-search" sx={{ display: { xs: 'none', md: 'block' }, flexShrink: 0 }}>
        <SearchSection />
      </Box>

      {/* ClickUp-style Pinned Quick Access Pages */}
      <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', flex: 1, minWidth: 0 }}>
        <PinnedPagesSection />
      </Box>

      {/* Product Admin Dashboard Mode Switcher */}
      {isProductAdmin && (
        <Box sx={{ display: { xs: 'none', sm: 'block' }, mx: 1.5, flexShrink: 0 }}>
          <DashboardModeSwitcher />
        </Box>
      )}

      {/* Mobile spacer */}
      <Box sx={{ display: { xs: 'block', md: 'none' }, flexGrow: 1 }} />

      {/* Optional Company Selector in Header (Product Admin custom toggle) */}
      {showCompanySelector && (
        <Box sx={{ display: { xs: 'none', md: 'block' }, maxWidth: 260, mr: 1.5, flexShrink: 0 }}>
          <CompanySelector />
        </Box>
      )}

      {/* Abonent Izlash - Mobile va Desktop ekranlarda ko'rinadi */}
      <Box id="tour-header-search-abonent" sx={{ display: 'flex', alignItems: 'center' }}>
        <SearchAbonentSection />
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 1.5, md: 2 }, ml: 'auto' }}>
        <Box id="tour-header-language" sx={{ display: 'flex', alignItems: 'center' }}>
          <LanguageSection />
        </Box>
        {/* notification, profile va qo'shimcha 3-Dot menyu */}
        <Box id="tour-header-notifications" sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, sm: 1.5, md: 2 } }}>
          <MurojaatlarSection />
          <InspectorSubmissionsSection />
          <NotificationSection />
        </Box>
        <Box id="tour-header-profile" sx={{ display: 'flex', alignItems: 'center' }}>
          <ProfileSection />
        </Box>
        <ExtraMenuSection />
      </Box>
    </>
  );
};

Header.propTypes = {
  handleLeftDrawerToggle: PropTypes.func
};

export default Header;
