import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';

// material-ui
import { useTheme } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Chip, { ChipProps } from '@mui/material/Chip';
import ListItemButton, { ListItemButtonProps } from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';

// project imports
import { MenuItem } from 'menu-items';

// assets
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import useCustomizationStore from 'store/customizationStore';
import { useTranslation } from 'react-i18next';

// ==============================|| SIDEBAR MENU LIST ITEMS ||============================== //

export interface NavMenuItem extends MenuItem {
  target?: boolean;
  external?: boolean;
  disabled?: boolean;
  chip?: {
    color?: ChipProps['color'];
    variant?: ChipProps['variant'];
    size?: ChipProps['size'];
    label?: React.ReactNode;
    avatar?: React.ReactNode;
  };
}

interface NavItemProps {
  item: NavMenuItem;
  level: number;
}

const NavItem = ({ item, level }: NavItemProps) => {
  const theme = useTheme();
  const { pathname } = useLocation();
  const { customization, setCustomization } = useCustomizationStore();
  const matchesSM = useMediaQuery(theme.breakpoints.down('lg'));

  const isDashboard = pathname === '/' || pathname.startsWith('/dashboard');
  const isSelected = !isDashboard && customization.isOpen.findIndex((id) => id === item?.id) > -1;

  const Icon = item.icon;
  const itemIcon = item?.icon ? (
    <Icon stroke={1.5} size="1.3rem" />
  ) : (
    <FiberManualRecordIcon
      sx={{
        width: isSelected ? 8 : 6,
        height: isSelected ? 8 : 6
      }}
      fontSize={level > 0 ? 'inherit' : 'medium'}
    />
  );

  let itemTarget = '_self';
  if (item.target) {
    itemTarget = '_blank';
  }

  let listItemProps: { component: React.ElementType; to?: string; href?: string; target: string } = {
    component: Link,
    to: item.url,
    target: itemTarget
  };
  if (item?.external) {
    listItemProps = { component: 'a', href: item.url, target: itemTarget };
  }

  const itemHandler = (id: string, title: NavMenuItem['title']) => {
    setCustomization(matchesSM ? { opened: true, isOpen: [id] } : { isOpen: [id] });
    document.title = t(`menuItems.${title}`);
  };

  // active menu item on page load
  useEffect(() => {
    const currentIndex = document.location.pathname
      .toString()
      .split('/')
      .findIndex((id) => id === item.id);
    if (currentIndex > -1) {
      setCustomization({ isOpen: [item.id] });
      if (item.title) {
        document.title = t(`menuItems.${item.title}`);
      }
    }
    // eslint-disable-next-line
  }, [pathname]);

  const { t } = useTranslation();

  return (
    <ListItemButton
      {...(listItemProps as ListItemButtonProps)}
      disabled={item.disabled}
      sx={{
        borderRadius: `${customization.borderRadius}px`,
        mb: 0.5,
        alignItems: 'flex-start',
        backgroundColor: level > 1 ? 'transparent !important' : 'inherit',
        py: level > 1 ? 1 : 1.25,
        pl: `${level * 24}px`
      }}
      selected={isSelected}
      onClick={() => itemHandler(item.id, item.title)}
    >
      <ListItemIcon sx={{ my: 'auto', minWidth: !item?.icon ? 18 : 36 }}>{itemIcon}</ListItemIcon>
      <ListItemText
        primary={
          <Typography variant={isSelected ? 'h5' : 'body1'} color="inherit">
            {t(`menuItems.${item.title}`)}
          </Typography>
        }
        secondary={
          item.caption && (
            <Typography variant="caption" sx={{ ...(theme.typography as any).subMenuCaption }} display="block" gutterBottom>
              {item.caption}
            </Typography>
          )
        }
      />
      {item.chip && (
        <Chip
          color={item.chip.color}
          variant={item.chip.variant}
          size={item.chip.size}
          label={item.chip.label}
          avatar={item.chip.avatar ? <Avatar>{item.chip.avatar}</Avatar> : undefined}
        />
      )}
    </ListItemButton>
  );
};

export default NavItem;
