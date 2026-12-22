import {
  AssessmentOutlined,
  BuildCircleOutlined,
  FactCheckOutlined,
  MapOutlined,
  NoteAddOutlined,
  PlaceOutlined,
  RadarOutlined
} from '@mui/icons-material';
import { MenuItem } from 'menu-items';
//contans
const icons = {
  NoteAddOutlined,
  MapOutlined,
  PlaceOutlined,
  RadarOutlined,
  BuildCircleOutlined,
  FactCheckOutlined,
  AssessmentOutlined
};
// ==============================|| EMPLOYEERS MENU ITEMS ||============================== //

const gpsMonitoring: MenuItem = {
  id: 'gps-monitoring',
  title: 'gpsMonitoring',
  type: 'group',
  allowedRoles: ['admin', 'gps', 'billing', 'rahbar', 'product_admin'],
  url: '/gpsMonitoring/gpsConclusions',
  breadcrumbs: false,
  children: [
    {
      id: 'gpsConclusions',
      title: 'gpsConclusions',
      type: 'item',
      url: '/gpsMonitoring/gpsConclusions',
      icon: icons.FactCheckOutlined,
      breadcrumbs: false,
      allowedRoles: ['admin', 'gps', 'rahbar', 'product_admin']
    },
    {
      id: 'smartGpsDailyReport',
      title: 'smartGpsDailyReport',
      type: 'item',
      url: '/gpsMonitoring/smartGpsDailyReport',
      icon: icons.AssessmentOutlined,
      breadcrumbs: false,
      allowedRoles: ['admin', 'gps', 'rahbar', 'product_admin']
    },
    {
      id: 'abonentsMap',
      title: 'abonentsMap',
      type: 'item',
      url: '/gpsMonitoring/abonentsMap',
      icon: icons.PlaceOutlined,
      breadcrumbs: false,
      allowedRoles: ['admin', 'gps', 'billing', 'rahbar', 'product_admin']
    },
    {
      id: 'abonentRadius',
      title: 'abonentRadius',
      type: 'item',
      url: '/gpsMonitoring/abonentRadius',
      icon: icons.RadarOutlined,
      breadcrumbs: false,
      allowedRoles: ['admin', 'gps', 'product_admin']
    },
    {
      id: 'scheduleOverrides',
      title: 'scheduleOverrides',
      type: 'item',
      url: '/gpsMonitoring/scheduleOverrides',
      icon: icons.BuildCircleOutlined,
      breadcrumbs: false,
      allowedRoles: ['admin', 'gps', 'product_admin']
    },
    {
      id: 'visitsGraph',
      title: 'visitsGraph',
      type: 'item',
      url: '/gpsMonitoring/visitsGraph',
      icon: icons.MapOutlined,
      breadcrumbs: false,
      allowedRoles: ['admin', 'gps', 'product_admin']
    }
  ]
};

export default gpsMonitoring;
