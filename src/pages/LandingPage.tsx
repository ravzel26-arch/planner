import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  CalendarDays,
  Check,
  Droplets,
  Flame,
  HeartPulse,
  NotebookPen,
  RotateCcw,
  Sparkles,
  Target,
  Volume2,
  VolumeX,
  Wallet,
} from 'lucide-react';
import type { PlannerTheme } from '@backend/index';
import { BrandMark } from '../components/BrandMark';
import { ConfettiShower } from '../components/planner/ui/ConfettiShower';
import { TickRow } from '../components/planner/ui/TickRow';
import { useAuth } from '../context/AuthContext';
import {
  isSoundEnabled,
  nextTickState,
  playPageFlipSound,
  playTickSound,
  setSoundEnabled,
  type TickState,
} from '../lib/notebookDelight';

type PreviewTab = 'notebook' | 'habits' | 'skincare' | 'wellness' | 'finance';

const PREVIEW_TABS: { id: PreviewTab; label: string }[] = [
  { id: 'notebook', label: 'Notebook' },
  { id: 'habits', label: 'Habits' },
  { id: 'skincare', label: 'Skincare' },
  { id: 'wellness', label: 'Wellness' },
  { id: 'finance', label: 'Finance' },
];

const THEME_SWATCHES: { id: PlannerTheme; label: string; dot: string; desc: string }[] = [
  { id: 'universal', label: 'Universal', dot: '#7C2AE8', desc: 'Warm cream & royal violet' },
  { id: 'bold', label: 'Bold', dot: '#F97316', desc: 'Midnight slate & warm coral' },
  { id: 'bloom', label: 'Bloom', dot: '#C85A7C', desc: 'Soft rose ivory & dusty rose' },
];

const MODULES = [
  {
    num: '01',
    title: 'Planning & Calendar',
    desc: 'Daily tasks, priorities, due dates, and a calm date-grouped calendar.',
    icon: CalendarDays,
  },
  {
    num: '02',
    title: 'Goals & Daily Habits',
    desc: 'Short & long-term milestones paired with 7-day habit streaks.',
    icon: Target,
  },
  {
    num: '03',
    title: 'Skincare & Personal Care',
    desc: 'AM/PM step-by-step routines plus haircare, bodycare & grooming.',
    icon: Sparkles,
  },
  {
    num: '04',
    title: 'Health & Wellness',
    desc: 'Tap-to-log water glasses, sleep hours, mood, workouts & meals.',
    icon: HeartPulse,
  },
  {
    num: '05',
    title: 'Personal Finance (₹)',
    desc: 'Income, expenses, net balance, category bars & monthly budgets.',
    icon: Wallet,
  },
  {
    num: '06',
    title: 'Work, Business & Study',
    desc: 'Organize client deliverables, side projects & study deadlines.',
    icon: Briefcase,
  },
  {
    num: '07',
    title: 'Personal Life & Journal',
    desc: 'Private daily reflections, travel lists, shopping notes & memories.',
    icon: NotebookPen,
  },
];

const SAMPLE_TASKS = [
  { id: 't1', title: 'Review morning priorities', note: 'High priority · 9:00 AM' },
  { id: 't2', title: 'Pay electricity bill', note: 'Due today' },
  { id: 't3', title: 'Evening 30-min walk', note: 'Self-care' },
];

const SAMPLE_HABITS = [
  { id: 'h1', title: 'Read 20 pages', streak: 6 },
  { id: 'h2', title: 'No late-night scrolling', streak: 4 },
  { id: 'h3', title: 'Morning stretch', streak: 9 },
  { id: 'h4', title: 'Drink 8 glasses water', streak: 5 },
];

const SAMPLE_SKINCARE = [
  { id: 's1', title: '1. Gentle Cleanser', note: 'AM & PM · Lukewarm water' },
  { id: 's2', title: '2. Vitamin C Serum', note: 'AM · 3 drops before moisturizer' },
  { id: 's3', title: '3. Barrier Moisturizer', note: 'Lock in hydration' },
  { id: 's4', title: '4. SPF 50 Sunscreen', note: 'AM · Final step' },
];

const SAMPLE_MOODS = ['Great', 'Calm', 'Focused', 'Tired', 'Low'];

const SAMPLE_EXPENSES = [
  { label: 'Groceries & fresh produce', amount: '₹1,450', pct: 48 },
  { label: 'Transport & fuel', amount: '₹820', pct: 28 },
  { label: 'Dining & coffee', amount: '₹690', pct: 24 },
];

export function LandingPage() {
  const { user, isAdmin, hasPlannerAccess } = useAuth();
  const [previewTab, setPreviewTab] = useState<PreviewTab>('notebook');
  const [theme, setTheme] = useState<PlannerTheme>(() => {
    const current = document.documentElement.getAttribute('data-theme');
    return current === 'bold' || current === 'bloom' ? current : 'universal';
  });

  // Live interactive sample states (no login required)
  const [marks, setMarks] = useState<Record<string, TickState>>({
    t1: 'done',
    t2: 'empty',
    t3: 'missed',
    h1: 'done',
    h2: 'done',
    h3: 'empty',
    h4: 'missed',
    s1: 'done',
    s2: 'done',
    s3: 'empty',
    s4: 'empty',
  });
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [confettiKey, setConfettiKey] = useState(0);
  const [confettiIntensity, setConfettiIntensity] = useState<'mini' | 'full'>('mini');
  const [water, setWater] = useState(5);
  const [mood, setMood] = useState('Calm');

  function handleCycle(id: string) {
    const next = nextTickState(marks[id] ?? 'empty');
    playTickSound(next);
    const updatedMarks = { ...marks, [id]: next };
    setMarks(updatedMarks);

    if (next === 'done') {
      const allTasksDone = SAMPLE_TASKS.every((t) => updatedMarks[t.id] === 'done');
      setConfettiIntensity(allTasksDone ? 'full' : 'mini');
      setConfettiKey((k) => k + 1);
    }
  }

  function handleSelectTheme(next: PlannerTheme) {
    playPageFlipSound();
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
  }

  function handleSelectPreviewTab(tab: PreviewTab) {
    playPageFlipSound();
    setPreviewTab(tab);
  }

  function handleToggleSound() {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
  }

  function handleResetPreview() {
    playPageFlipSound();
    setMarks({
      t1: 'empty',
      t2: 'empty',
      t3: 'empty',
      h1: 'empty',
      h2: 'empty',
      h3: 'empty',
      h4: 'empty',
      s1: 'empty',
      s2: 'empty',
      s3: 'empty',
      s4: 'empty',
    });
    setWater(0);
    setMood('Calm');
  }

  const primarySignedInPath = isAdmin ? '/admin' : hasPlannerAccess ? '/planner' : '/payment';
  const primarySignedInLabel = isAdmin
    ? 'Admin Dashboard'
    : hasPlannerAccess
      ? 'Open Planner'
      : 'Complete Payment';

  const doneSampleCount = SAMPLE_TASKS.filter((t) => marks[t.id] === 'done').length;
  const pct = Math.round((doneSampleCount / SAMPLE_TASKS.length) * 100);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <a href="#top" className="shrink-0">
            <BrandMark size="sm" />
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm text-[var(--text-muted)]">
            <a href="#preview" className="hover:text-[var(--accent)] transition">
              Preview
            </a>
            <a href="#modules" className="hover:text-[var(--accent)] transition">
              Modules
            </a>
            <a href="#themes" className="hover:text-[var(--accent)] transition">
              Themes
            </a>
            <a href="#pricing" className="hover:text-[var(--accent)] transition">
              Pricing
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {user ? (
              <Link
                to={primarySignedInPath}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium text-[var(--accent-contrast)] whitespace-nowrap hover:bg-[var(--accent-hover)] transition"
              >
                {primarySignedInLabel}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl border border-[var(--border)] px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-medium text-[var(--text)] whitespace-nowrap hover:border-[var(--accent)] hover:text-[var(--accent)] transition"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-[var(--accent-contrast)] whitespace-nowrap hover:bg-[var(--accent-hover)] transition"
                >
                  Get Started
                  <ArrowRight className="h-3.5 w-3.5 hidden sm:inline" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="mx-auto max-w-5xl px-4 sm:px-8 pt-14 sm:pt-20 pb-12 sm:pb-16 text-center space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--accent-soft)] px-4 py-1.5 text-xs font-medium text-[var(--accent)]">
            <Sparkles className="h-3.5 w-3.5" />
            All-in-One Personal Life Notebook
          </div>

          <h1 className="font-display text-4xl sm:text-6xl leading-[1.08] tracking-[-0.025em] text-[var(--text)] max-w-3xl mx-auto">
            Your entire life, organized inside one calm notebook.
          </h1>

          <p className="text-base sm:text-lg text-[var(--text-muted)] max-w-2xl mx-auto leading-relaxed">
            PLANNORA brings daily tasks, habits, skincare, wellness, finance, work, and journaling
            into a tactile day-to-day flip notebook — designed to feel peaceful, not overwhelming.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              to={user ? primarySignedInPath : '/register'}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-7 py-3.5 text-sm font-semibold text-[var(--accent-contrast)] shadow-sm hover:bg-[var(--accent-hover)] transition"
            >
              {user ? primarySignedInLabel : 'Get Started — ₹150'}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#preview"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-7 py-3.5 text-sm font-medium text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition"
            >
              Try Live Preview
            </a>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-3">
            {['₹150 One-Time', 'No Monthly Subscription', '7 Life Modules', 'Tap-to-Tick Notebook'].map(
              (pill) => (
                <span
                  key={pill}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1 text-xs text-[var(--text-muted)]"
                >
                  <Check className="h-3 w-3 text-[var(--accent)]" />
                  {pill}
                </span>
              )
            )}
          </div>
        </section>

        {/* Interactive Notebook Pre-Review */}
        <section id="preview" className="mx-auto max-w-5xl px-4 sm:px-8 py-10 sm:py-14 space-y-6">
          <div className="text-center space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
              Interactive Live Preview
            </p>
            <h2 className="font-display text-3xl sm:text-4xl text-[var(--text)]">
              Tap the circles — try it right now
            </h2>
            <p className="text-sm text-[var(--text-muted)]">
              Experience PLANNORA&apos;s 3-state Bullet-Journal tick system (○ → ✓ → ✕). No login required.
            </p>
          </div>

          {/* Live Theme Switcher + Preview Tabs + Sound/Reset */}
          <div
            id="themes"
            className="flex flex-col md:flex-row items-center justify-between gap-3"
          >
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {PREVIEW_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectPreviewTab(t.id)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                    previewTab === t.id
                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--accent)]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] p-1">
                {THEME_SWATCHES.map((sw) => (
                  <button
                    key={sw.id}
                    type="button"
                    onClick={() => handleSelectTheme(sw.id)}
                    title={sw.desc}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer ${
                      theme === sw.id
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: sw.dot }}
                    />
                    {sw.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleToggleSound}
                title={soundOn ? 'Mute preview sounds' : 'Enable preview sounds'}
                aria-label={soundOn ? 'Mute preview sounds' : 'Enable preview sounds'}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition cursor-pointer ${
                  soundOn
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-soft)]'
                }`}
              >
                {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              </button>

              <button
                type="button"
                onClick={handleResetPreview}
                title="Reset preview"
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-muted)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>
          </div>

          {/* Mini Hardcover Notebook Frame */}
          <div className="notebook-cover-frame relative">
            <ConfettiShower
              triggerKey={confettiKey}
              intensity={confettiIntensity}
              scope={confettiIntensity === 'full' ? 'viewport' : 'container'}
              theme={theme}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-[3px] sm:inset-[4px] rounded-[14px] sm:rounded-[22px] border border-dashed"
              style={{ borderColor: 'var(--notebook-cover-stitch)' }}
            />
            <div
              aria-hidden="true"
              className="notebook-ribbon absolute -top-0.5 sm:-top-1 left-1/2 -translate-x-1/2 z-30 h-6 w-3 sm:h-9 sm:w-4"
              style={{ backgroundColor: 'var(--accent)' }}
            />

            <div className="notebook-paper-stack notebook-dotgrid relative rounded-[12px] sm:rounded-[16px] border border-[var(--notebook-edge)] overflow-hidden">
              <div
                aria-hidden="true"
                className="flex pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-3 sm:w-5 z-20 flex-col items-center justify-evenly py-6 sm:py-10"
              >
                {Array.from({ length: 6 }, (_, i) => (
                  <span
                    key={i}
                    className="h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full border border-[var(--notebook-edge)] bg-[var(--notebook-cover)]/75"
                  />
                ))}
              </div>

              {previewTab === 'notebook' ? (
                <div className="grid grid-cols-2 divide-x divide-[var(--notebook-edge)]">
                  {/* Left Sample Page */}
                  <div
                    className="p-2.5 sm:p-6 lg:p-7 pr-3 sm:pr-7 lg:pr-9 space-y-3 sm:space-y-5 min-w-0"
                    style={{ backgroundImage: 'var(--notebook-gutter-left)' }}
                  >
                    <div className="flex items-center justify-between gap-1 pb-2 sm:pb-3 border-b border-[var(--notebook-edge)]">
                      <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
                        <span className="font-display text-2xl sm:text-4xl leading-none text-[var(--accent)]">
                          23
                        </span>
                        <div className="leading-tight min-w-0">
                          <p className="text-[9px] sm:text-xs font-semibold uppercase tracking-[0.1em] sm:tracking-[0.15em] truncate">
                            Wed · Sample
                          </p>
                          <p className="text-[8.5px] sm:text-[11px] uppercase tracking-[0.08em] text-[var(--text-soft)]">
                            Dec 2026
                          </p>
                        </div>
                      </div>
                      <div className="ink-stamp px-1 sm:px-2 py-0.5 text-center leading-none select-none shrink-0">
                        <div className="text-[9px] sm:text-[11px] font-bold">{pct}%</div>
                        <div className="text-[6px] sm:text-[7px] font-semibold uppercase">Done</div>
                      </div>
                    </div>

                    <div className="space-y-1.5 sm:space-y-2">
                      <h3 className="font-display text-xs sm:text-lg">
                        <span className="notebook-highlight">Tasks</span>
                      </h3>
                      {SAMPLE_TASKS.map((t) => (
                        <TickRow
                          key={t.id}
                          compact
                          markState={marks[t.id] ?? 'empty'}
                          onToggle={() => handleCycle(t.id)}
                          title={t.title}
                          subtitle={t.note}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Right Sample Page */}
                  <div
                    className="p-2.5 sm:p-6 lg:p-7 pl-3 sm:pl-7 lg:pl-9 space-y-3 sm:space-y-5 min-w-0"
                    style={{ backgroundImage: 'var(--notebook-gutter-right)' }}
                  >
                    <div className="space-y-2 sm:space-y-2.5">
                      <h3 className="font-display text-xs sm:text-lg">
                        <span className="notebook-highlight">Wellness</span>
                      </h3>
                      <div className="grid grid-cols-4 sm:grid-cols-8 gap-1 sm:gap-1.5">
                        {Array.from({ length: 8 }, (_, idx) => idx + 1).map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setWater(water === n ? n - 1 : n)}
                            className={`flex h-6 sm:h-9 items-center justify-center rounded-lg sm:rounded-xl border transition cursor-pointer ${
                              water >= n
                                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
                                : 'border-[var(--notebook-edge)] bg-[var(--surface)]/80 text-[var(--text-soft)]'
                            }`}
                          >
                            <Droplets className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5" />
                          </button>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-1 sm:gap-1.5">
                        {SAMPLE_MOODS.map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setMood(m)}
                            className={`rounded-full border px-1.5 sm:px-3 py-0.5 sm:py-1 text-[9px] sm:text-xs font-medium transition cursor-pointer ${
                              mood === m
                                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
                                : 'border-[var(--notebook-edge)] bg-[var(--surface)]/80 text-[var(--text-muted)]'
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5 sm:space-y-2 pt-2 border-t border-[var(--notebook-edge)]">
                      <h3 className="font-display text-xs sm:text-lg">
                        <span className="notebook-highlight">Daily Note</span>
                      </h3>
                      <p className="notebook-ruled rounded-lg sm:rounded-xl border border-[var(--notebook-edge)] bg-[var(--surface)]/65 px-2 sm:px-3.5 py-1.5 sm:py-2 text-[10px] sm:text-sm text-[var(--text-muted)] min-h-[60px] sm:min-h-[84px]">
                        Small quiet steps move the entire day forward.
                      </p>
                    </div>
                  </div>
                </div>
              ) : previewTab === 'habits' ? (
                <div className="p-6 sm:p-8 space-y-4">
                  <h3 className="font-display text-xl">
                    <span className="notebook-highlight">Daily Habits &amp; Streaks</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {SAMPLE_HABITS.map((h) => (
                      <TickRow
                        key={h.id}
                        markState={marks[h.id] ?? 'empty'}
                        onToggle={() => handleCycle(h.id)}
                        title={h.title}
                        badge={
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FFF7ED] border border-[#FDBA74]/50 px-2 py-0.5 text-[10px] font-semibold text-[#EA580C]">
                            <Flame className="h-3 w-3" /> {h.streak}d
                          </span>
                        }
                      />
                    ))}
                  </div>
                </div>
              ) : previewTab === 'skincare' ? (
                <div className="p-6 sm:p-8 space-y-4">
                  <h3 className="font-display text-xl">
                    <span className="notebook-highlight">AM / PM Skincare Routine</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {SAMPLE_SKINCARE.map((s) => (
                      <TickRow
                        key={s.id}
                        markState={marks[s.id] ?? 'empty'}
                        onToggle={() => handleCycle(s.id)}
                        title={s.title}
                        subtitle={s.note}
                      />
                    ))}
                  </div>
                </div>
              ) : previewTab === 'wellness' ? (
                <div className="p-6 sm:p-8 space-y-5">
                  <h3 className="font-display text-xl">
                    <span className="notebook-highlight">Hydration &amp; Mood</span>
                  </h3>
                  <div className="grid grid-cols-8 gap-2 max-w-md">
                    {Array.from({ length: 8 }, (_, idx) => idx + 1).map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setWater(water === n ? n - 1 : n)}
                        className={`flex h-12 items-center justify-center rounded-xl border transition cursor-pointer ${
                          water >= n
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
                            : 'border-[var(--notebook-edge)] bg-[var(--surface)] text-[var(--text-soft)]'
                        }`}
                      >
                        <Droplets className="h-4 w-4" />
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">
                    Current hydration: <strong className="text-[var(--accent)]">{water}/8 glasses</strong> · Mood: <strong className="text-[var(--accent)]">{mood}</strong>
                  </p>
                </div>
              ) : (
                <div className="p-6 sm:p-8 space-y-5">
                  <h3 className="font-display text-xl">
                    <span className="notebook-highlight">Monthly Finance Snapshot (₹)</span>
                  </h3>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl border border-[var(--notebook-edge)] bg-[var(--surface)]/80 p-3.5">
                      <p className="text-[11px] text-[var(--text-soft)]">Income</p>
                      <p className="font-display text-xl text-[var(--text)]">₹42,000</p>
                    </div>
                    <div className="rounded-xl border border-[var(--notebook-edge)] bg-[var(--surface)]/80 p-3.5">
                      <p className="text-[11px] text-[var(--text-soft)]">Expenses</p>
                      <p className="font-display text-xl text-[var(--danger-text)]">₹12,960</p>
                    </div>
                    <div className="rounded-xl border border-[var(--notebook-edge)] bg-[var(--surface)]/80 p-3.5">
                      <p className="text-[11px] text-[var(--text-soft)]">Balance</p>
                      <p className="font-display text-xl text-[var(--accent)]">₹29,040</p>
                    </div>
                  </div>
                  <div className="space-y-2.5">
                    {SAMPLE_EXPENSES.map((ex) => (
                      <div key={ex.label} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-[var(--text)] font-medium">{ex.label}</span>
                          <span className="text-[var(--text-muted)]">{ex.amount}</span>
                        </div>
                        <div className="h-2 rounded-full bg-[var(--surface-muted)] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[var(--accent)]"
                            style={{ width: `${ex.pct}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* All 7 Modules Showcase */}
        <section id="modules" className="mx-auto max-w-6xl px-4 sm:px-8 py-14 sm:py-18 space-y-8">
          <div className="text-center space-y-2 max-w-2xl mx-auto">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
              7 Complete Modules
            </p>
            <h2 className="font-display text-3xl sm:text-4xl text-[var(--text)]">
              Everything you track, under one roof
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.num}
                  className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-5 space-y-3 transition hover:border-[var(--accent)]"
                  style={{ boxShadow: 'var(--shadow-sm)' }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-mono text-[var(--text-soft)]">{mod.num}</span>
                  </div>
                  <div>
                    <h3 className="font-display text-lg text-[var(--text)]">{mod.title}</h3>
                    <p className="mt-1 text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                      {mod.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Pricing & How It Works */}
        <section id="pricing" className="mx-auto max-w-4xl px-4 sm:px-8 py-14 sm:py-20 space-y-10">
          <div className="text-center space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
              Simple Pricing
            </p>
            <h2 className="font-display text-3xl sm:text-4xl text-[var(--text)]">
              One honest price. No subscriptions.
            </h2>
          </div>

          <div
            className="bg-[var(--surface)] border border-[var(--border)] p-7 sm:p-10 space-y-8"
            style={{ borderRadius: '26px', boxShadow: 'var(--shadow-md)' }}
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--border)] pb-6">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                  PLANNORA Normal Planner
                </p>
                <h3 className="font-display text-3xl text-[var(--text)]">
                  Lifetime Access Unlock
                </h3>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-5xl text-[var(--text)]">₹150</span>
                <span className="text-xs text-[var(--text-soft)]">one-time</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { step: '1', title: 'Create Account', desc: 'Sign up with your phone number & password — no OTP needed.' },
                { step: '2', title: 'Pay ₹150 via UPI', desc: 'Scan the QR code on desktop or tap to pay via GPay/PhonePe.' },
                { step: '3', title: 'Start Planning', desc: 'Quick verification unlocks all 7 modules permanently.' },
              ].map((s) => (
                <div
                  key={s.step}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 space-y-1.5"
                >
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent)] text-[11px] font-semibold text-[var(--accent-contrast)]">
                    {s.step}
                  </span>
                  <p className="text-sm font-semibold text-[var(--text)]">{s.title}</p>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">{s.desc}</p>
                </div>
              ))}
            </div>

            <div className="text-center pt-1">
              <Link
                to={user ? primarySignedInPath : '/register'}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-8 py-3.5 text-sm font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] transition"
              >
                {user ? primarySignedInLabel : 'Register & Unlock Now'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--text-soft)]">
          <BrandMark size="sm" />
          <div className="flex items-center gap-5">
            <Link to="/login" className="hover:text-[var(--accent)]">
              Login
            </Link>
            <Link to="/register" className="hover:text-[var(--accent)]">
              Register
            </Link>
            <Link to="/forgot-password" className="hover:text-[var(--accent)]">
              Forgot Password
            </Link>
          </div>
          <p>© {new Date().getFullYear()} PLANNORA. Private by design.</p>
        </div>
      </footer>
    </div>
  );
}
