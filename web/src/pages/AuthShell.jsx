import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Logo, Aurora, ease } from '../ui';

export default function AuthShell({ title, sub, children }) {
  return (
    <div className="relative grid min-h-screen place-items-center px-4 py-10">
      <Aurora />
      <motion.div initial={{ opacity: 0, y: 30, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.7, ease }} className="w-full max-w-md">
        <Link to="/" className="mb-8 flex justify-center"><Logo size={44} /></Link>
        <div className="card !p-7 shadow-2xl">
          <h1 className="font-display text-2xl font-bold">{title}</h1>
          {sub && <p className="mt-1 text-sm text-slate-400">{sub}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </motion.div>
    </div>
  );
}
