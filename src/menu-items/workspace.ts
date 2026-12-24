//assets
import { ROLES } from 'constants/roles';
import ImportantDevicesOutlinedIcon from '@mui/icons-material/ImportantDevicesOutlined';
import CalculateIcon from '@mui/icons-material/CalculateOutlined';
import DoNotDisturbOnIcon from '@mui/icons-material/DoNotDisturbOnOutlined';
import BookIcon from '@mui/icons-material/BookOutlined';
import MailIcon from '@mui/icons-material/MailOutlineOutlined';
import GavelIcon from '@mui/icons-material/GavelOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import UploadFileOutlinedIcon from '@mui/icons-material/UploadFileOutlined';
import NoteAddOutlinedIcon from '@mui/icons-material/NoteAddOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import PersonAddAltIcon from '@mui/icons-material/PersonAddAlt';
import EditNoteIcon from '@mui/icons-material/EditNote';
import ChecklistIcon from '@mui/icons-material/Checklist';
import InsertDriveFileOutlinedIcon from '@mui/icons-material/InsertDriveFileOutlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import {
  DocumentScannerOutlined,
  MoveDown,
  ReceiptOutlined,
  ElectricBolt,
  MessageOutlined,
  Speed,
  BusinessOutlined,
  PsychologyOutlined,
  HowToRegOutlined
} from '@mui/icons-material';
import { MenuItem } from 'menu-items';

//contans
const icons = {
  ImportantDevicesOutlinedIcon,
  CalculateIcon,
  DoNotDisturbOnIcon,
  BookIcon,
  MailIcon,
  GavelIcon,
  FileDownloadOutlinedIcon,
  UploadFileOutlinedIcon,
  NoteAddOutlinedIcon,
  PrintOutlinedIcon,
  PersonAddAltIcon,
  EditNoteIcon,
  ChecklistIcon,
  InsertDriveFileOutlinedIcon,
  AssessmentOutlinedIcon,
  TrendingDownIcon,
  DocumentScannerOutlined,
  ReceiptOutlined,
  ElectricBolt,
  MessageOutlined,
  Speed,
  BusinessOutlined,
  PsychologyOutlined,
  HowToRegOutlined
};
// ==============================|| EMPLOYEERS MENU ITEMS ||============================== //

const billing: MenuItem = {
  id: 'workspace',
  title: 'workspace',
  type: 'group',
  allowedRoles: ['admin', 'billing', 'stm', 'yurist', 'rahbar', 'product_admin'],
  children: [
    {
      id: 'dataIntelligence',
      title: 'AI Data Intelligence',
      type: 'item',
      url: '/billing/data-intelligence',
      icon: icons.PsychologyOutlined,
      breadcrumbs: false,
      allowedRoles: ['admin', 'billing', 'rahbar', 'product_admin']
    },
    {
      id: 'inhabitantIncrease',
      title: 'inhabitantIncrease',
      type: 'item',
      url: '/billing/inhabitant-increase',
      icon: icons.PersonAddAltIcon,
      breadcrumbs: false,
      allowedRoles: ['admin', 'billing', 'product_admin']
    },
    {
      id: 'createAbonentPetition',
      title: 'createAbonentPetition',
      type: 'item',
      url: '/billing/createAbonentAriza',
      icon: icons.NoteAddOutlinedIcon,
      breadcrumbs: false,
      allowedRoles: ['admin', 'billing']
    },
    {
      id: 'importAbonentPetition',
      title: 'importAbonentPetition',
      type: 'item',
      url: '/billing/importAbonentPetition',
      icon: icons.UploadFileOutlinedIcon,
      breadcrumbs: false,
      allowedRoles: ['admin', 'billing']
    },
    {
      id: 'sms-warnings',
      title: 'sms-warnings',
      type: 'item',
      url: '/billing/sms-warnings',
      icon: icons.MessageOutlined,
      breadcrumbs: false,
      allowedRoles: ['admin', 'billing']
    },
    {
      id: 'petitions',
      title: 'petitions',
      type: 'item',
      url: '/billing/recalculation',
      icon: icons.CalculateIcon,
      breadcrumbs: false,
      allowedRoles: ['admin', 'billing']
    },
    {
      id: 'pendingActs',
      title: 'pendingActs',
      type: 'item',
      url: '/billing/pending-acts',
      icon: icons.ChecklistIcon,
      breadcrumbs: false,
      allowedRoles: ['admin', 'billing']
    },
    {
      id: 'specialActs',
      title: 'specialActs',
      type: 'collapse',
      icon: EditNoteIcon,
      allowedRoles: ['admin', 'billing'],
      children: [
        {
          id: 'deleteDublicates',
          title: `deleteDublicates`,
          type: 'item',
          url: '/billing/deleteDublicate',
          icon: icons.DoNotDisturbOnIcon,
          breadcrumbs: false,
          allowedRoles: ['admin', 'billing']
        },
        {
          id: 'importAkt',
          title: 'importActs',
          type: 'item',
          url: '/billing/importAkt',
          icon: UploadFileOutlinedIcon,
          breadcrumbs: false,
          allowedRoles: ['admin', 'billing']
        },
        {
          id: 'actPacks',
          title: 'Aktlar pachkasi',
          type: 'item',
          url: '/billing/act-packs',
          icon: ReceiptOutlined,
          breadcrumbs: false,
          allowedRoles: ['admin', 'billing', 'stm', 'rahbar', 'product_admin']
        }
      ]
    },
    {
      id: 'printAbonentsList',
      title: 'printAbonentsList',
      type: 'item',
      url: '/billing/printAbonentsList',
      icon: icons.PrintOutlinedIcon,
      breadcrumbs: false,
      allowedRoles: ['admin', 'billing']
    },
    // Hozircha kerak bo'lmay turibdi qachondir kerak bo'lib qolar
    // {
    //   id: 'inspectorVerifications',
    //   title: 'inspectorVerifications',
    //   type: 'collapse',
    //   icon: icons.HowToRegOutlined,
    //   allowedRoles: ['admin', 'billing'],
    //   children: [
    //     {
    //       id: 'identityVerification',
    //       title: 'identityVerification',
    //       type: 'item',
    //       url: '/billing/shaxsni-tasdiqlash',
    //       icon: icons.HowToRegOutlined,
    //       breadcrumbs: false,
    //       allowedRoles: ['admin', 'billing']
    //     },
    //     {
    //       id: 'electricCodeVerification',
    //       title: 'electricCodeVerification',
    //       type: 'item',
    //       url: '/billing/elektr-kodi',
    //       icon: icons.ElectricBolt,
    //       breadcrumbs: false,
    //       allowedRoles: ['admin', 'billing']
    //     },
    //     {
    //       id: 'inventory',
    //       title: 'inventory',
    //       type: 'item',
    //       icon: icons.ChecklistIcon,
    //       allowedRoles: ['admin', 'billing'],
    //       url: '/billing/xatlovOdamSoni',
    //       breadcrumbs: false
    //     },
    //     {
    //       id: 'newAbonentRequirements',
    //       title: 'newAbonentRequirements',
    //       type: 'item',
    //       url: '/billing/pendingNewAbonents',
    //       icon: icons.PersonAddAltIcon,
    //       breadcrumbs: false,
    //       allowedRoles: ['admin', 'billing']
    //     }
    //   ]
    // },
    {
      id: 'reports',
      title: 'Hisobotlar',
      type: 'item',
      url: '/billing/reports',
      icon: icons.AssessmentOutlinedIcon,
      breadcrumbs: false,
      allowedRoles: ['admin', 'billing']
    },
    {
      id: 'debtCollectionCenter',
      title: 'debtCollectionCenter',
      type: 'item',
      url: '/billing/debt-collection-center',
      icon: icons.Speed,
      breadcrumbs: false,
      allowedRoles: ['admin', 'billing']
    },
    {
      id: 'debitors',
      title: 'debitors',
      type: 'item',
      url: '/billing/debitors',
      icon: icons.ElectricBolt,
      breadcrumbs: false,
      allowedRoles: ['admin', 'billing']
    },
    {
      id: 'blanks',
      title: 'Blankalar',
      type: 'item',
      url: '/billing/blanks',
      icon: icons.DocumentScannerOutlined,
      breadcrumbs: false,
      allowedRoles: [ROLES.ADMIN, ROLES.BILLING, ROLES.YURIST]
    },
    {
      id: 'yurist',
      title: 'Yurist',
      type: 'collapse',
      icon: icons.BookIcon,
      allowedRoles: [ROLES.ADMIN, ROLES.YURIST, ROLES.BILLING, ROLES.RAHBAR, ROLES.PRODUCT_ADMIN],
      children: [
        {
          id: 'courtWorkspace',
          title: 'courtWorkspace',
          type: 'item',
          url: '/yurist/court-workspace',
          icon: icons.GavelIcon,
          breadcrumbs: false,
          allowedRoles: [ROLES.ADMIN, ROLES.YURIST, ROLES.BILLING, ROLES.RAHBAR, ROLES.PRODUCT_ADMIN]
        },
        {
          id: 'qarzdorAbonentlar',
          title: 'Qarzdor abonentlar',
          type: 'item',
          url: '/yurist/qarzdorAbonentlar',
          icon: icons.TrendingDownIcon,
          breadcrumbs: false,
          allowedRoles: [ROLES.ADMIN, ROLES.YURIST]
        },
        {
          id: 'warningLetters',
          title: 'Ogohlantirish',
          type: 'item',
          url: '/yurist/warningLetter',
          icon: icons.MailIcon,
          breadcrumbs: false,
          allowedRoles: [ROLES.ADMIN, ROLES.YURIST]
        },
        {
          id: 'courtProccesses',
          title: 'Sud jarayonlari',
          type: 'item',
          url: '/yurist/courtProccesses',
          icon: icons.GavelIcon,
          breadcrumbs: false,
          allowedRoles: [ROLES.ADMIN, ROLES.YURIST]
        },
        {
          id: 'importPetition',
          title: 'Sudga arizalar kiritish',
          type: 'item',
          url: '/yurist/importPetition',
          icon: icons.FileDownloadOutlinedIcon,
          breadcrumbs: false,
          allowedRoles: [ROLES.ADMIN, ROLES.YURIST]
        },
        {
          id: 'courtNote',
          title: 'Nishonga olingan abonentlar',
          type: 'item',
          url: '/yurist/courtNote',
          icon: icons.EditNoteIcon,
          breadcrumbs: false,
          allowedRoles: [ROLES.ADMIN, ROLES.YURIST]
        },
        {
          id: 'courtInvoices',
          title: 'Sud harajatlari',
          type: 'item',
          breadcrumbs: false,
          allowedRoles: [ROLES.ADMIN, ROLES.YURIST],
          url: '/yurist/courtInvoices',
          icon: icons.ReceiptOutlined
        }
      ]
    },
    {
      id: 'stm',
      title: 'Sanitar Tozalash Markazi',
      type: 'collapse',
      icon: icons.ChecklistIcon,
      allowedRoles: ['admin', 'stm'],
      children: [
        {
          id: 'actPacks',
          title: 'Acts',
          type: 'item',
          url: '/stm/actPacks',
          icon: icons.ChecklistIcon,
          breadcrumbs: false,
          allowedRoles: ['admin', 'stm']
        }
      ]
    },

    {
      id: 'companyProfile',
      title: 'companyProfile',
      type: 'item',
      url: '/company-profile',
      icon: icons.BusinessOutlined,
      breadcrumbs: false,
      allowedRoles: ['rahbar', 'product_admin']
    }
  ]
};

export default billing;
