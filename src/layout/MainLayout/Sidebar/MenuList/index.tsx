// react
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// material-ui
import { Typography } from '@mui/material';

// project imports
import NavGroup from './NavGroup';
import menuItem from 'menu-items';
import NavCollapse from './NavCollapse';
import useCustomizationStore from 'store/customizationStore';
import { getCustomizedMenuItems } from 'utils/menuCustomizationHelper';

// ==============================|| SIDEBAR MENU LIST ||============================== //

const MenuList = () => {
  const { pathname } = useLocation();
  const { user, menuSettings, customization, setCustomization } = useCustomizationStore();
  const customizedItems = getCustomizedMenuItems(menuItem.items, menuSettings);

  useEffect(() => {
    if ((pathname === '/' || pathname.startsWith('/dashboard')) && customization.isOpen.length > 0) {
      setCustomization({ isOpen: [] });
    }
  }, [pathname, customization.isOpen.length, setCustomization]);

  const navItems = customizedItems.map((item) => {
    switch (item.type) {
      case 'group':
        return item.allowedRoles?.some((role) => user?.roles?.includes(role)) && <NavGroup key={item.id} item={item} />;
      case 'collapse':
        return item.allowedRoles?.some((role) => user?.roles?.includes(role)) && <NavCollapse key={item.id} menu={item} level={1} />;
      default:
        return (
          <Typography key={item.id} variant="h6" color="error" align="center">
            Menu Items Error
          </Typography>
        );
    }
  });

  return <>{navItems}</>;
};

export default MenuList;
