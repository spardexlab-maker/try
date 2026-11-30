import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { lazy, Suspense } from 'react';
import { session } from './lib/api';
import { Spinner } from './ui';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';

const ProviderApp = lazy(() => import('./pages/provider/ProviderApp'));
const SubscriberApp = lazy(() => import('./pages/Subscriber'));
const Admin = lazy(() => import('./pages/Admin'));
const PublicInvoice = lazy(() => import('./pages/PublicInvoice'));
const MockPay = lazy(() => import('./pages/MockPay'));
const Paid = lazy(() => import('./pages/Paid'));
const DawriLanding = lazy(() => import('./pages/dawri/DawriLanding'));
const DawriRegister = lazy(() => import('./pages/dawri/DawriRegister'));
const ClinicDesk = lazy(() => import('./pages/dawri/ClinicDesk'));
const ClinicPage = lazy(() => import('./pages/dawri/ClinicPage'));
const TicketPage = lazy(() => import('./pages/dawri/TicketPage'));
const TVScreen = lazy(() => import('./pages/dawri/TVScreen'));
const Directory = lazy(() => import('./pages/dawri/Directory'));
const AzimaLanding = lazy(() => import('./pages/azima/AzimaLanding'));
const AzimaRegister = lazy(() => import('./pages/azima/AzimaRegister'));
const AzimaDashboard = lazy(() => import('./pages/azima/AzimaDashboard'));
const AzimaBuilder = lazy(() => import('./pages/azima/AzimaBuilder'));
const PublicInvite = lazy(() => import('./pages/azima/PublicInvite'));
const AzimaLogin = lazy(() => import('./pages/azima/AzimaLogin'));
const AzimaPay = lazy(() => import('./pages/azima/AzimaPay'));
const AzimaPreview = lazy(() => import('./pages/azima/AzimaPreview'));
const AzimaAdmin = lazy(() => import('./pages/azima/AzimaAdmin'));

function Guard({ roles, children }) {
  const s = session.get();
  if (!s || !roles.includes(s.user.role)) return <Navigate to="/login" replace />;
  return children;
}
const Loading = () => <div className="grid min-h-screen place-items-center text-mint-300"><Spinner className="!h-8 !w-8" /></div>;

export default function App() {
  const loc = useLocation();
  return (
    <Suspense fallback={<Loading />}>
      <AnimatePresence mode="wait">
        <Routes location={loc} key={loc.pathname.split('/')[1]}>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/app/*" element={<Guard roles={['provider', 'collector']}><ProviderApp /></Guard>} />
          <Route path="/me" element={<Guard roles={['subscriber']}><SubscriberApp /></Guard>} />
          <Route path="/admin" element={<Guard roles={['admin']}><Admin /></Guard>} />
          <Route path="/i/:code" element={<PublicInvoice />} />
          <Route path="/pay/mock/:id" element={<MockPay />} />
          <Route path="/paid/:id" element={<Paid />} />
          <Route path="/azima" element={<AzimaLanding />} />
          <Route path="/azima/register" element={<AzimaRegister />} />
          <Route path="/azima/login" element={<AzimaLogin />} />
          <Route path="/azima/admin" element={<Guard roles={['az_admin']}><AzimaAdmin /></Guard>} />
          <Route path="/azima/pay/:id" element={<AzimaPay />} />
          <Route path="/azima/preview" element={<AzimaPreview />} />
          <Route path="/azima/app" element={<Guard roles={['host']}><AzimaDashboard /></Guard>} />
          <Route path="/azima/new" element={<Guard roles={['host']}><AzimaBuilder /></Guard>} />
          <Route path="/azima/edit/:id" element={<Guard roles={['host']}><AzimaBuilder /></Guard>} />
          <Route path="/inv/:slug" element={<PublicInvite />} />
          <Route path="/dawri" element={<DawriLanding />} />
          <Route path="/dawri/register" element={<DawriRegister />} />
          <Route path="/doctors" element={<Directory />} />
          <Route path="/clinic/*" element={<Guard roles={['doctor', 'secretary']}><ClinicDesk /></Guard>} />
          <Route path="/c/:slug" element={<ClinicPage />} />
          <Route path="/c/:slug/tv" element={<TVScreen />} />
          <Route path="/t/:token" element={<TicketPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>
    </Suspense>
  );
}
