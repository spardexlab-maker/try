import { createContext, useContext } from 'react';
import { NavLink, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutDashboard, Users, Receipt, HandCoins, Wallet, Megaphone, Settings, LogOut, Crown, AlertTriangle } from 'lucide-react';
import { api, session } from '../../lib/api';
import { Logo, Aurora, useAsync, Spinner, ease } from '../../ui';
import Dashboard from './Dashboard';
import Subscribers from './Subscribers';
import Invoices from './Invoices';
import Collect from './Collect';
import Expenses from './Expenses';
import Inbox from './Inbox';
import SettingsPage from './Settings';

const Ctx = createContext(null);
export const useProvider = () => useContext(Ctx);

const NAV = [
  { to: '', t: 'الرئيسية', i: LayoutDashboard, owner: true },
  { to: 'subscribers', t: 'المشتركين', i: Users },
  { to: 'invoices', t: 'الفواتير', i: Receipt, owner: true },
  { to: 'collect', t: 'الجباية', i: HandCoins },
  { to: 'expenses', t: 'المصاريف', i: Wallet, owner: true },
  { to: 'inbox', t: 'الإعلانات', i: Megaphone },
  { to: 'settings', t: 'الإعدادات', i: Settings, owner: true },
];

export default function ProviderApp() {
  const me = useAsync(() => api('/p/me'), []);
  const nav = useNavigate();
  const loc = useLocation();
  const user = session.get()?.user;
  if (me.loading && !me.data) return <div className="grid min-h-screen place-items-center"><Spinner className="!h-8 !w-8 text-mint-300" /></div>;
  if (me.error) { session.clear(); return <Navigate to="/login" replace />; }
  const isOwner = me.data.role === 'provider';
  const items = NAV.filter((n) => isOwner || !n.owner);
  const { provider, plan } = me.data;
  const daysLeft = provider.plan_until ? Math.ceil((new Date(provider.plan_until) - Date.now()) / 864e5) : null;
  const logout = () => { session.clear(); nav('/'); };

  return (
    <Ctx.Provider value={{ ...me.data, isOwner, reloadMe: me.reload }}>
      <div className="min-h-screen md:flex">
        <Aurora />
        {/* sidebar desktop */}
        <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-l border-white/5 bg-ink-950/60 p-5 backdrop-blur-xl md:flex">
          <Logo />
          <div className="mt-6 rounded-2xl bg-white/[0.04] p-3">
            <p className="truncate font-semibold">{provider.name}</p>
            <p className="text-xs text-slate-400">{user?.name} · {isOwner ? 'المالك' : 'جابي'}</p>
          </div>
          <nav className="mt-6 flex-1 space-y-1">
            {items.map((n) => (
              <NavLink key={n.to} to={n.to} end className={({ isActive }) => `relative flex items-center gap-3 rounded-2xl px-4 py-3 text-sm transition ${isActive ? 'text-white' : 'text-slate-400 hover:text-white'}`}>
                {({ isActive }) => (<>
                  {isActive && <motion.span layoutId="side" className="absolute inset-0 -z-10 rounded-2xl bg-gradient-to-l from-mint-400/20 to-transparent border border-mint-400/20" transition={{ type: 'spring', bounce: 0.15, duration: 0.5 }} />}
                  <n.i size={18} className={isActive ? 'text-mint-300' : ''} /> {n.t}
                </>)}
              </NavLink>
            ))}
          </nav>
          {isOwner && (
            <NavLink to="settings" className="mb-3 rounded-2xl border border-volt-400/20 bg-volt-400/5 p-3 text-sm">
              <p className="flex items-center gap-1.5 font-semibold text-volt-300"><Crown size={15} /> {plan.name}</p>
              {daysLeft !== null && <p className="mt-1 text-xs text-slate-400">{daysLeft > 0 ? `باقي ${daysLeft} يوم` : 'منتهي — جدّد الآن'}</p>}
            </NavLink>
          )}
          <button onClick={logout} className="flex items-center gap-2 rounded-2xl px-4 py-3 text-sm text-slate-400 hover:text-rose-300"><LogOut size={18} /> خروج</button>
        </aside>

        <main className="min-w-0 flex-1 pb-28 md:pb-10">
          {/* top bar mobile */}
          <div className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-white/5 bg-ink-950/70 px-4 py-3 backdrop-blur-xl md:hidden">
            <Logo size={30} />
            <div className="flex items-center gap-2">
              <NavLink to="inbox" className="grid h-9 w-9 place-items-center rounded-full bg-white/5" aria-label="الإعلانات"><Megaphone size={16} /></NavLink>
              {isOwner && <NavLink to="settings" className="grid h-9 w-9 place-items-center rounded-full bg-white/5" aria-label="الإعدادات"><Settings size={16} /></NavLink>}
              <button onClick={logout} className="grid h-9 w-9 place-items-center rounded-full bg-white/5" aria-label="خروج"><LogOut size={16} /></button>
            </div>
          </div>
          {isOwner && (plan.expired || (daysLeft !== null && daysLeft <= 5)) && (
            <NavLink to="settings" className="no-print mx-4 mt-4 flex items-center gap-2 rounded-2xl border border-volt-400/30 bg-volt-400/10 px-4 py-3 text-sm text-volt-200 md:mx-8">
              <AlertTriangle size={16} /> {plan.expired ? 'اشتراكك منتهي — جدّد حتى تكمل إصدار الفواتير' : `خطتك تنتهي بعد ${daysLeft} يوم — جدّد بزين كاش أو FIB`}
            </NavLink>
          )}
          <div className="mx-auto max-w-6xl px-4 py-6 md:px-8">
            <AnimatePresence mode="wait">
              <motion.div key={loc.pathname} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35, ease }}>
                <Routes location={loc}>
                  <Route index element={isOwner ? <Dashboard /> : <Navigate to="collect" replace />} />
                  <Route path="subscribers" element={<Subscribers />} />
                  <Route path="invoices" element={<Invoices />} />
                  <Route path="collect" element={<Collect />} />
                  <Route path="expenses" element={<Expenses />} />
                  <Route path="inbox" element={<Inbox />} />
                  <Route path="settings" element={<SettingsPage />} />
                  <Route path="*" element={<Navigate to="" replace />} />
                </Routes>
              </motion.div>
            </AnimatePresence>
          </div>
        </main>

        {/* bottom nav mobile */}
        <nav className="no-print fixed inset-x-3 bottom-3 z-40 flex justify-around rounded-[1.75rem] border border-white/10 bg-ink-900/85 px-1 py-1.5 shadow-2xl backdrop-blur-xl safe-b md:hidden">
          {items.slice(0, 5).map((n) => (
            <NavLink key={n.to} to={n.to} end className={({ isActive }) => `relative flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-2 text-[10px] ${isActive ? 'text-mint-300' : 'text-slate-400'}`}>
              {({ isActive }) => (<>
                {isActive && <motion.span layoutId="bottom" className="absolute inset-0 -z-10 rounded-2xl bg-mint-400/10" />}
                <n.i size={20} /> {n.t}
              </>)}
            </NavLink>
          ))}
        </nav>
      </div>
    </Ctx.Provider>
  );
}

export function PageHead({ title, sub, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="font-display text-2xl font-bold sm:text-3xl">{title}</h1>{sub && <p className="mt-1 text-sm text-slate-400">{sub}</p>}</div>
      {action}
    </div>
  );
}
