import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  Briefcase,
  CalendarDays,
  HeartPulse,
  Home,
  LogOut,
  Menu,
  MoreHorizontal,
  NotebookPen,
  Search,
  Settings,
  Sparkles,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import {
  getPlannerSettings,
  updatePlannerSettings,
  type PlannerTheme,
} from '@backend/index';
import { useAuth } from '../../context/AuthContext';
import { BrandMark } from '../BrandMark';
import { GlobalSearchModal } from './GlobalSearchModal';

const NAV_ITEMS = [
  { to: '/planner', label: 'Today', icon: Home, end: true },
  { to: '/planner/planning', label: 'Planning', icon: CalendarDays, end: false },
  { to: '/planner/goals-habits', label: 'Goals & Habits', icon: Target, end: false },
  { to: '/planner/care', label: 'Skincare & Care', icon: Sparkles, end: false },
  { to: '/planner/wellness', label: 'Wellness', icon: HeartPulse, end: false },
  { to: '/planner/finance', label: 'Finance', icon: Wallet, end: false },
  { to: '/planner/work-study', label: 'Work & Study', icon: Briefcase, end: false },
  { to: '/planner/personal', label: 'Personal Life', icon: NotebookPen, end: false },
  { to: '/planner/settings', label: 'Settings', icon: Settings, end: false },
];

const MOBILE_TABS = [
  { to: '/planner', label: 'Today', icon: Home, end: true },
  { to: '/planner/planning', label: 'Planning', icon: CalendarDays, end: false },
  { to: '/planner/goals-habits', label: 'Habits', icon: Target, end: false },
  { to: '/planner/care', label: 'Care', icon: Sparkles, end: false },
];

const THEMES: { id: PlannerTheme; label: string; dot: string }[] = [
  { id: 'universal', label: 'Universal', dot: '#7C2AE8' },
  { id: 'bold', label: 'Bold', dot: '#F97316' },
  { id: 'bloom', label: 'Bloom', dot: '#C85A7C' },
];

export function PlannerLayout() {
  const { profile, logout } = useAuth();
  const [theme, setTheme] = useState<PlannerTheme>('universal');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void getPlannerSettings()
      .then((settings) => {
        if (active) {
          setTheme(settings.theme);
          document.documentElement.setAttribute('data-theme', settings.theme);
        }
      })
      .catch(() => {
        // Keep default universal theme
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  async function handleThemeChange(nextTheme: PlannerTheme) {
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
    try {
      await updatePlannerSettings({ theme: nextTheme });
    } catch {
      // Theme remains applied visually
    }
  }

  function renderNavContent(onNavigate?: () => void) {
    return (
      <div className="flex flex-col h-full">
        <div className="px-5 pt-5 pb-4 flex items-center justify-between">
          <BrandMark size="sm" />
          {onNavigate ? (
            <button
              type="button"
              onClick={onNavigate}
              aria-label="Close navigation"
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-muted)] cursor-pointer lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        <div className="px-4 pb-3">
          <button
            type="button"
            onClick={() => {
              onNavigate?.();
              setSearchOpen(true);
            }}
            className="w-full flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--text-soft)] hover:border-[var(--border-strong)] hover:text-[var(--text-muted)] transition cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Search className="h-3.5 w-3.5" />
              Search planner…
            </span>
            <kbd className="rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 text-[10px]">
              ⌘K
            </kbd>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-1 space-y-0.5">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition ${
                  isActive
                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)] font-medium shadow-xs'
                    : 'text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-[var(--border)] p-4 space-y-3">
          <div className="space-y-1.5">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--text-soft)] px-1">
              Theme
            </p>
            <div className="flex items-center gap-1.5">
              {THEMES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void handleThemeChange(item.id)}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition cursor-pointer ${
                    theme === item.id
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.dot }}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-[var(--text)]">
                {profile?.full_name ?? 'Member'}
              </p>
              <p className="truncate text-[11px] text-[var(--text-soft)]">
                {profile?.phone ?? ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void logout()}
              title="Sign out"
              className="p-2 rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] transition cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-[var(--border)] bg-[var(--surface)] sticky top-0 h-screen">
        {renderNavContent()}
      </aside>

      {/* Mobile Top Bar */}
      <header className="lg:hidden sticky top-0 z-20 h-14 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur px-3.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation"
            className="p-2 rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)] shrink-0 cursor-pointer"
          >
            <Menu className="h-4 w-4" />
          </button>
          <BrandMark size="sm" />
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-1.5 py-1">
            {THEMES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => void handleThemeChange(item.id)}
                title={item.label}
                aria-label={`Switch to ${item.label} theme`}
                className={`h-4 w-4 rounded-full transition cursor-pointer ${
                  theme === item.id ? 'ring-2 ring-offset-1 ring-[var(--accent)]' : 'opacity-65 hover:opacity-100'
                }`}
                style={{ backgroundColor: item.dot }}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search planner"
            className="p-2 rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
          >
            <Search className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen ? (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-black/40 backdrop-blur-[1px]"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] h-full bg-[var(--surface)] border-r border-[var(--border)]"
            onClick={(e) => e.stopPropagation()}
          >
            {renderNavContent(() => setDrawerOpen(false))}
          </aside>
        </div>
      ) : null}

      {/* Main Content */}
      <main className="flex-1 min-w-0 px-4 pt-5 pb-24 sm:px-7 sm:py-8 lg:px-10 lg:py-9 lg:pb-12">
        <div className="mx-auto max-w-5xl space-y-6">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Quick-Nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur px-2 pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-5 h-16">
          {MOBILE_TABS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition ${
                  isActive ? 'text-[var(--accent)]' : 'text-[var(--text-soft)]'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </NavLink>
          ))}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex flex-col items-center justify-center gap-1 text-[10px] font-medium text-[var(--text-soft)] cursor-pointer"
          >
            <MoreHorizontal className="h-5 w-5" />
            <span>More</span>
          </button>
        </div>
      </nav>

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
