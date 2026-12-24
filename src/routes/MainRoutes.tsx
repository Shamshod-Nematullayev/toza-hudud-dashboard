import { JSX, lazy } from 'react';
import { Navigate } from 'react-router-dom';
import Cookies from 'js-cookie';
import useCustomizationStore from 'store/customizationStore';

// project imports
import MainLayout from 'layout/MainLayout';
import Loadable from 'ui-component/Loadable';
import Inspectors from 'views/employeers/Inspectors/Inspectors';
import Inspector360 from 'views/employeers/Inspectors/Inspector360';
import AbonentPetitions from 'views/billing/AbonentPetitions';
import DeleteDublicate from 'views/billing/DeleteDublicate';
import WarningLetters from 'views/yurist/WarningLetters/index';
import CourtProcesses from 'views/yurist/CourtProcesses/index';
import ImportPetition from 'views/yurist/ImportPetition.jsx/index';
import ImportAbonentPetition from 'views/billing/ImportAbonentPetition';
import CreateAbonentPetition from 'views/billing/CreateAbonentPetition.jsx';
import PrintAbonentsList from 'views/billing/PrintAbonentsList';
import XatlovOdamSoni from 'views/billing/OdamSoniXatlov';
import InhabitantIncrease from 'views/billing/InhabitantIncrease';
import AbonentPetition from 'views/billing/AbonentPetition';
import CourtNote from 'views/yurist/CourtNotes';
import XatlovDalolatnomalar from 'views/billing/XatlovDalolatnomalar';
import Reports from 'views/billing/Reports';
import PendingNewAbonents from 'views/billing/PendingNewAbonents';
import IdentityVerification from 'views/billing/IdentityVerification';
import ElectricCodeVerification from 'views/billing/ElectricCodeVerification';
import QarzdorAbonentlar from 'views/yurist/QarzdorAbonentlar';
import NazoratchilarXatlov from 'views/billing/Reports/NazoratchilarXatlov';
import ActPacks from 'views/stm/ActPacks';
import Acts from 'views/stm/Acts';
import ActCheck from 'views/stm/ActCheck';
import MonayTransfer from 'views/billing/MonayTransfer/MonayTransfer';
import ReportPetitions from 'views/billing/Reports/AbonentPetitions/ReportPetitions';
import IdentifikatsiyaMahallaKesim from 'views/billing/Reports/IdentifikatsiyaMahallaKesim';
import SpecialTasksReport from 'views/billing/Reports/SpecialTasksReport';
import MahallaTushumlarNazoratchi from 'views/billing/Reports/MahallaTushumlarNazoratchi';
import InspectorPlanMatrix from 'views/billing/Reports/InspectorPlanMatrix';
import InspectorIntegratedReport from 'views/billing/Reports/InspectorIntegratedReport';
import MFYIncomeReport from 'views/billing/Reports/MFYIncomeReport';
import XatlovOdamSoniReport from 'views/billing/Reports/XatlovOdamSoniReport';
import ScheduledReportsPanel from 'views/billing/Reports/ScheduledReportsPanel';
import ElectricityControl from 'views/billing/Reports/ElectricityControl';
import Blanks from 'views/billing/Blanks';
import CourtInvoices from 'views/yurist/CourtInvoices';
import CreateGpsDalolatnoma from 'views/gpsMonitoring/CreateGpsDalolatnoma';
import ImportAkt from 'views/billing/ImportAkt/ImportAkt';
import BillingActPacks from 'views/billing/ActPacks';
import ActList from 'views/billing/ActPacks/ActList';
import Debitors from 'views/billing/Debitors';
import DebtCollectionOverview from 'views/billing/DebtCollectionCenter/DebtCollectionOverview';
import WorkQueueDetail from 'views/billing/DebtCollectionCenter/WorkQueueDetail';
import VisitGrafikPage from 'views/gpsMonitoring/VisitGrafikPage';
import AbonentsMap from 'views/gpsMonitoring/AbonentsMap';
import AbonentRadiusPage from 'views/gpsMonitoring/AbonentRadiusPage';
import ScheduleOverridesPage from 'views/gpsMonitoring/ScheduleOverridesPage';
import GpsConclusionsPage from 'views/gpsMonitoring/GpsConclusionsPage';
import SmartGpsDailyReportPage from 'views/gpsMonitoring/SmartGpsDailyReportPage';
import Tasks from 'views/employeers/Tasks';
import GroupTasksPage from 'views/employeers/GroupTasks';
import Abonent from 'views/billing/Abonent/Abonent';
import AbonentDetails from 'views/billing/Abonent/pages/AbonentDetails';
import DhjTable from 'views/billing/Abonent/pages/AbonentDhjTable';
import AbonentArizalar from 'views/billing/Abonent/pages/AbonentArizalar';
import AbonentActs from 'views/billing/Abonent/pages/AbonentActs';
import Mahalla from 'views/billing/Mahalla/Mahalla';
import SmsWarnings from 'views/billing/SmsWarnings/SmsWarnings';
import { CallerWorkspace } from 'views/billing/CallerWorkspace/CallerWorkspace';
import CallRequestAdmin from 'views/billing/CallRequestAdmin/CallRequestAdmin';
import CallerStart from 'views/billing/CallerWorkspace/CallerStart';
import Murojaatlar from 'views/yurist/Murojaatlar/Murojaatlar';
import Companies from 'views/productAdmin/Companies';
import Users from 'views/productAdmin/Users';
import Caotos from 'views/productAdmin/Caotos';
import ProductAnalytics from 'views/productAdmin/ProductAnalytics';
import AgendaJobs from 'views/productAdmin/AgendaJobs';
import ProductAnnouncements from 'views/productAdmin/ProductAnnouncements';
import OnlineMahallaSync from 'views/productAdmin/OnlineMahallaSync';
import CompanyProfile from 'views/companyProfile/CompanyProfile';
import DataIntelligencePage from 'views/billing/DataIntelligence';
import DispatcherDashboard from 'views/dispatcher/Dashboard';
import OrdersPage from 'views/dispatcher/Orders';
import SchedulePage from 'views/dispatcher/Schedule';
import DriversPage from 'views/dispatcher/Drivers';
import TelegramPage from 'views/dispatcher/Telegram';

// dashboard routing
const DashboardDefault = Loadable(lazy(() => import('views/dashboard')));
const ProductIntelligence = Loadable(lazy(() => import('views/productAdmin/ProductIntelligence')));
const OrganizationIntelligenceDetail = Loadable(lazy(() => import('views/productAdmin/ProductIntelligence/OrganizationDetail')));
const OrganizationReportDetail = Loadable(lazy(() => import('views/productAdmin/ProductIntelligence/OrganizationReportDetail')));
const OrganizationSpecialTaskDetail = Loadable(lazy(() => import('views/productAdmin/ProductIntelligence/OrganizationSpecialTaskDetail')));

// utilities routing
const UtilsTypography = Loadable(lazy(() => import('views/utilities/Typography')));
const UtilsColor = Loadable(lazy(() => import('views/utilities/Color')));
const UtilsShadow = Loadable(lazy(() => import('views/utilities/Shadow')));
// const UtilsMaterialIcons = Loadable(lazy(() => import('views/utilities/MaterialIcons')));
// const UtilsTablerIcons = Loadable(lazy(() => import('views/utilities/TablerIcons')));

// sample page routing
const SamplePage = Loadable(lazy(() => import('views/sample-page')));
const PendingActs = Loadable(lazy(() => import('views/billing/PendingActs')));
const CourtWorkspacePage = Loadable(lazy(() => import('views/yurist/CourtWorkspace')));

const useCurrentUser = () => useCustomizationStore((state) => state.user);

const ProductAdminGuard = ({ children }: { children: JSX.Element }) => {
  const user = useCurrentUser();
  const isProductAdmin = Boolean(user?.roles?.includes('product_admin'));
  if (!isProductAdmin) {
    return <Navigate to="/dashboard/default" replace />;
  }
  return children;
};

const StaffAdminGuard = ({ children }: { children: JSX.Element }) => {
  const user = useCurrentUser();
  const allowed = Boolean(user?.roles?.includes('admin') || user?.roles?.includes('product_admin'));
  if (!allowed) {
    return <Navigate to="/dashboard/default" replace />;
  }
  return children;
};

const RootPage = () => {
  const token = Cookies.get('accessToken');
  const user = useCurrentUser();
  if (!token) {
    return <Navigate to="/pages/login/login" replace />;
  }
  const isProductAdmin = Boolean(user?.roles?.includes('product_admin'));
  if (isProductAdmin) {
    return <Navigate to="/dashboard/product-intelligence" replace />;
  }
  return <DashboardDefault />;
};

// ==============================|| MAIN ROUTING ||============================== //
interface MainRoutesProps {
  path: string;
  element?: JSX.Element;
  children?: MainRoutesProps[];
}
const MainRoutes: MainRoutesProps = {
  path: '/',
  element: <MainLayout />,
  children: [
    {
      path: '/',
      element: <RootPage />
    },
    {
      path: 'aktlar',
      element: <Navigate to="/billing/act-packs" replace />
    },
    {
      path: 'dashboard',
      children: [
        {
          path: 'default',
          element: <DashboardDefault />
        },
        {
          path: 'product-intelligence',
          element: (
            <ProductAdminGuard>
              <ProductIntelligence />
            </ProductAdminGuard>
          )
        },
        {
          path: 'product-intelligence/reports/:companyId',
          element: (
            <ProductAdminGuard>
              <OrganizationReportDetail />
            </ProductAdminGuard>
          )
        },
        {
          path: 'product-intelligence/special-tasks/:companyId',
          element: (
            <ProductAdminGuard>
              <OrganizationSpecialTaskDetail />
            </ProductAdminGuard>
          )
        },
        {
          path: 'product-intelligence/:companyId',
          element: (
            <ProductAdminGuard>
              <OrganizationIntelligenceDetail />
            </ProductAdminGuard>
          )
        }
      ]
    },
    {
      path: 'utils',
      children: [
        {
          path: 'util-typography',
          element: <UtilsTypography />
        }
      ]
    },
    {
      path: 'utils',
      children: [
        {
          path: 'util-color',
          element: <UtilsColor />
        }
      ]
    },
    {
      path: 'utils',
      children: [
        {
          path: 'util-shadow',
          element: <UtilsShadow />
        }
      ]
    },
    {
      path: 'employeers',
      children: [
        {
          path: 'staff',
          element: (
            <StaffAdminGuard>
              <Users />
            </StaffAdminGuard>
          )
        },
        {
          path: 'inspectors',
          element: <Inspectors />
        },
        {
          path: 'inspectors/:inspectorId/360',
          element: <Inspector360 />
        },
        {
          path: 'mahallas',
          element: <Mahalla />
        },
        {
          path: 'tasks',
          element: <Tasks />
        },
        {
          path: 'group-tasks',
          element: <GroupTasksPage />
        }
      ]
    },
    {
      path: 'billing',
      children: [
        {
          path: 'createAbonentAriza',
          element: <CreateAbonentPetition />
        },
        {
          path: 'recalculation',
          element: <AbonentPetitions />
        },
        {
          path: 'recalculation/:ariza_id',
          element: <AbonentPetition />
        },
        {
          path: 'pending-acts',
          element: <PendingActs />
        },
        {
          path: 'pendingActs',
          element: <Navigate to="/billing/pending-acts" replace />
        },
        {
          path: 'deleteDublicate',
          element: <DeleteDublicate />
        },
        {
          path: 'specialMoneyTransfer',
          element: <Navigate to="/billing/createAbonentAriza?type=pul_kuchirish" replace />
        },
        {
          path: 'importAbonentPetition',
          element: <ImportAbonentPetition />
        },
        {
          path: 'sms-warnings',
          element: <SmsWarnings />
        },
        {
          path: 'abonents',
          element: <PrintAbonentsList />
        },
        {
          path: 'printAbonentsList',
          element: <PrintAbonentsList />
        },
        {
          path: 'xatlovOdamSoni',
          element: <XatlovOdamSoni />
        },
        {
          path: 'inhabitant-increase',
          element: <InhabitantIncrease />
        },
        {
          path: 'xatlovDalolatnomalar',
          element: <XatlovDalolatnomalar />
        },
        {
          path: 'reports',
          element: <Reports />
        },
        {
          path: 'xatlov-inspectors',
          element: <NazoratchilarXatlov />
        },
        {
          path: 'report-petitions',
          element: <ReportPetitions />
        },
        {
          path: 'report-identifikatsiya',
          element: <IdentifikatsiyaMahallaKesim />
        },
        {
          path: 'report-special-tasks',
          element: <SpecialTasksReport />
        },
        {
          path: 'report-mahalla-tushumlar',
          element: <MahallaTushumlarNazoratchi />
        },
        {
          path: 'report-inspector-plan-matrix',
          element: <InspectorPlanMatrix />
        },
        {
          path: 'report-inspector-integrated',
          element: <InspectorIntegratedReport />
        },
        {
          path: 'report-mfy-income',
          element: <MFYIncomeReport />
        },
        {
          path: 'report-xatlov-odam-soni',
          element: <XatlovOdamSoniReport />
        },
        {
          path: 'report-electricity-control',
          element: <ElectricityControl />
        },
        {
          path: 'scheduled-reports',
          element: <ScheduledReportsPanel />
        },
        {
          path: 'pendingNewAbonents',
          element: <PendingNewAbonents />
        },
        {
          path: 'shaxsni-tasdiqlash',
          element: <IdentityVerification />
        },
        {
          path: 'elektr-kodi',
          element: <ElectricCodeVerification />
        },
        {
          path: 'debitors',
          element: <Debitors />
        },
        {
          path: 'debt-collection-center',
          element: <DebtCollectionOverview />
        },
        {
          path: 'debt-collection-center/queue/:queueId',
          element: <WorkQueueDetail />
        },
        {
          path: 'blanks',
          element: <Blanks />
        },
        {
          path: 'importAkt',
          element: <ImportAkt />
        },
        {
          path: 'act-packs',
          element: <BillingActPacks />
        },
        {
          path: 'act-packs/:packId',
          element: <ActList />
        },
        {
          path: 'data-intelligence',
          element: <DataIntelligencePage />
        }
      ]
    },
    {
      path: 'caller',
      children: [
        {
          path: 'warnings',
          element: <CallRequestAdmin />
        },
        {
          path: 'start',
          element: <CallerStart />
        },
        {
          path: 'warnings/:id',
          element: <CallerWorkspace />
        }
      ]
    },
    {
      path: 'yurist',
      children: [
        {
          path: 'court-workspace',
          element: <CourtWorkspacePage />
        },
        {
          path: 'target-assignments',
          element: <Navigate to="/yurist/court-workspace?tab=targets" replace />
        },
        {
          path: 'court-sessions',
          element: <Navigate to="/yurist/court-workspace?tab=sessions" replace />
        },
        {
          path: 'postal-dispatches',
          element: <Navigate to="/yurist/court-workspace?tab=postal" replace />
        },
        {
          path: 'qarzdorAbonentlar',
          element: <QarzdorAbonentlar />
        },
        {
          path: 'warningLetter',
          element: <WarningLetters />
        },
        {
          path: 'courtProccesses',
          element: <CourtProcesses />
        },
        {
          path: 'importPetition',
          element: <ImportPetition />
        },
        {
          path: 'courtNote',
          element: <CourtNote />
        },
        {
          path: 'courtInvoices',
          element: <CourtInvoices />
        },
        {
          path: 'murojaatlar',
          element: <Murojaatlar />
        }
      ]
    },
    {
      path: 'stm',
      children: [
        {
          path: 'actPacks',
          element: <ActPacks />
        },
        {
          path: 'acts',
          element: <Acts />
        },
        {
          path: 'acts/:packId',
          element: <Acts />
        },
        {
          path: 'actCheck/:actId',
          element: <ActCheck />
        }
      ]
    },
    {
      path: 'gpsMonitoring',
      children: [
        {
          path: 'gpsDalolatnomalar',
          element: <CreateGpsDalolatnoma />
        },
        {
          path: 'visitsGraph',
          element: <VisitGrafikPage />
        },
        {
          path: 'abonentsMap',
          element: <AbonentsMap />
        },
        {
          path: 'abonentRadius',
          element: <AbonentRadiusPage />
        },
        {
          path: 'scheduleOverrides',
          element: <ScheduleOverridesPage />
        },
        {
          path: 'gpsConclusions',
          element: <GpsConclusionsPage />
        },
        {
          path: 'smartGpsDailyReport',
          element: <SmartGpsDailyReportPage />
        }
      ]
    },
    {
      path: '/abonent/:residentId',
      element: <Abonent />,
      children: [
        {
          path: 'details',
          element: <AbonentDetails />
        },
        {
          path: 'dhj',
          element: <DhjTable />
        },
        {
          path: 'ariza',
          element: <AbonentArizalar />
        },
        {
          path: 'acts',
          element: <AbonentActs />
        }
      ]
    },
    {
      path: 'product-admin',
      children: [
        {
          path: 'companies',
          element: <Companies />
        },
        {
          path: 'users',
          element: <Users />
        },
        {
          path: 'caotos',
          element: <Caotos />
        },
        {
          path: 'analytics',
          element: <ProductAnalytics />
        },
        {
          path: 'agenda-jobs',
          element: <AgendaJobs />
        },
        {
          path: 'announcements',
          element: <ProductAnnouncements />
        },
        {
          path: 'online-mahalla',
          element: <OnlineMahallaSync />
        }
      ]
    },
    {
      path: 'product-announcements',
      element: <ProductAnnouncements />
    },
    {
      path: 'company-profile',
      element: <CompanyProfile />
    },
    {
      path: 'dispatcher',
      children: [
        {
          path: '',
          element: <DispatcherDashboard />
        },
        {
          path: 'orders',
          element: <OrdersPage />
        },
        {
          path: 'schedule',
          element: <SchedulePage />
        },
        {
          path: 'drivers',
          element: <DriversPage />
        },
        {
          path: 'telegram',
          element: <TelegramPage />
        }
      ]
    },
    {
      path: 'sample-page',
      element: <SamplePage />
    },
    {
      path: '*',
      element: <SamplePage />
    }
  ]
};

export default MainRoutes;
