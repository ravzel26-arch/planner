import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import {
  CreditCard,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { clearAdminGateVerified } from '../../lib/adminGate';
import { BrandMark } from '../BrandMark';

const NAV_ITEMS = [
  { to: '/admin', label: 'Overview & Payments', icon: CreditCard, end: true },
  { to: '/admin/resets', label: 'Password Resets', icon: KeyRound, end: false },
];

export function AdminLayout() {
  const { profile, logout } = useAuth();
  const navigate = useNavigate();

  function handleLockAdmin() {
    clearAdminGateVerified();
    navigate('/admin/login', { replace: true });
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <BrandMark size="sm" />
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent)]">
              <ShieldCheck className="h-3 w-3" />
              Admin
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {profile?.full_name ? (
              <span className="hidden md:inline text-xs text-[var(--text-muted)]">
                {profile.full_name}
              </span>
            ) : null}
            <Link
              to="/planner"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 sm:px-3 py-1.5 text-xs font-medium text-[var(--text)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Open Planner</span>
            </Link>
            <button
              type="button"
              onClick={handleLockAdmin}
              title="Lock Admin Console"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 sm:px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Lock Admin</span>
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>

        {/* Sub Navigation */}
        <nav className="mx-auto max-w-6xl px-4 sm:px-8 flex items-center gap-1 overflow-x-auto">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2.5 text-xs sm:text-sm font-medium transition ${
                  isActive
                    ? 'border-[var(--accent)] text-[var(--accent)]'
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text)]'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
        <Outlet />
      </main>
    </div>
  );
}
