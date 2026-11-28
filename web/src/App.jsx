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
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>
    </Suspense>
  );
}
