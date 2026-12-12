import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar,
  Ticket,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { AmbientBackground, Badge, Button } from '../ui/Primitives';
import { cn } from '../../lib/utils';

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: '/', label: 'Upcoming Events', icon: Calendar },
    { to: '/bookings', label: 'My Bookings', icon: Ticket },
    ...(user?.role === 'ADMIN'
      ? [{ to: '/admin', label: 'Manage Events', icon: ShieldCheck }]
      : []),
  ];

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="min-h-screen">
      <AmbientBackground />
      <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <Link
              to="/"
              className="flex items-center gap-2.5 text-base font-semibold tracking-tight text-neutral-900"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
                <Sparkles className="h-4 w-4" />
              </span>
              <span>EventPass</span>
            </Link>

            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-1 md:flex"
            >
              {navItems.map((item) => {
                const active = location.pathname === item.to;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={cn(
                      'relative flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors',
                      active
                        ? 'text-neutral-950'
                        : 'text-neutral-600 hover:text-neutral-900'
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="nav-active-pill"
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        className="absolute inset-0 -z-10 rounded-xl bg-neutral-100"
                      />
                    )}
                    <Icon
                      className={cn(
                        'h-4 w-4',
                        active ? 'text-emerald-600' : 'text-neutral-400'
                      )}
                    />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            {user && (
              <div className="flex items-center gap-2.5 rounded-full border border-neutral-200 bg-neutral-50/80 py-1 pr-3 pl-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-100 text-xs font-semibold text-violet-700">
                  {user.name.charAt(0).toUpperCase()}
                </span>
                <span className="text-xs font-medium text-neutral-800">
                  {user.name}
                </span>
                <Badge tone={user.role === 'ADMIN' ? 'violet' : 'emerald'}>
                  {user.role.toLowerCase()}
                </Badge>
              </div>
            )}
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="rounded-xl p-2 text-neutral-600 hover:bg-neutral-100 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-neutral-200 bg-white md:hidden"
            >
              <div className="space-y-1 px-4 py-3">
                {navItems.map((item) => {
                  const active = location.pathname === item.to;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium',
                        active
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'text-neutral-700 hover:bg-neutral-50'
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  );
                })}
                <div className="mt-3 flex items-center justify-between border-t border-neutral-100 pt-3">
                  <div className="text-xs text-neutral-600">
                    Signed in as <strong className="text-neutral-900">{user?.name}</strong>
                  </div>
                  <Button variant="outline" size="sm" onClick={handleLogout}>
                    Sign out
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
