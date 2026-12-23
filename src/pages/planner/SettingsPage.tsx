import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Download, Loader2, Settings } from 'lucide-react';
import {
  exportAllPlannerData,
  getPlannerSettings,
  updatePlannerSettings,
  type PlannerTheme,
  type WeekStartDay,
} from '@backend/index';
import { getTodayDateString } from '../../lib/dateUtils';
import { ModuleHeader } from '../../components/planner/ui/ModuleHeader';
import { SectionCard } from '../../components/planner/ui/SectionCard';

const THEME_OPTIONS: { id: PlannerTheme; name: string; desc: string; swatch: string }[] = [
  { id: 'universal', name: 'Universal (Royal Violet)', desc: 'Warm cream canvas with obsidian ink & royal violet', swatch: '#7C2AE8' },
  { id: 'bold', name: 'Bold (Midnight)', desc: 'Deep slate dark mode with warm amber accent', swatch: '#F97316' },
  { id: 'bloom', name: 'Bloom (Rose)', desc: 'Soft rose ivory with plum & dusty rose', swatch: '#C85A7C' },
];

export function SettingsPage() {
  const [theme, setTheme] = useState<PlannerTheme>('universal');
  const [weekStartsOn, setWeekStartsOn] = useState<WeekStartDay>('monday');
  const [defaultView, setDefaultView] = useState('daily');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void getPlannerSettings()
      .then((settings) => {
        if (active) {
          setTheme(settings.theme);
          setWeekStartsOn(settings.week_starts_on);
          setDefaultView(settings.default_view);
          document.documentElement.setAttribute('data-theme', settings.theme);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load settings.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function handleSelectTheme(next: PlannerTheme) {
    setTheme(next);
    setSaved(false);
    document.documentElement.setAttribute('data-theme', next);
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      await updatePlannerSettings({
        theme,
        week_starts_on: weekStartsOn,
        default_view: defaultView,
      });
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  }

  async function handleExport() {
    setExporting(true);
    setError(null);
    try {
      const backup = await exportAllPlannerData();
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `plannora-backup-${getTodayDateString()}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to export backup.');
    } finally {
      setExporting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-[var(--text-muted)] gap-2">
        <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
        <span className="text-sm">Loading settings…</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <ModuleHeader
        icon={<Settings className="h-5 w-5" />}
        title="Planner Settings"
        subtitle="Choose your color theme, calendar preferences, and data backups."
      />

      {error ? (
        <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-4 py-3 text-sm text-[var(--danger-text)]">
          {error}
        </div>
      ) : null}

      <SectionCard title="Appearance & Preferences">
        <form onSubmit={handleSave} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {THEME_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => handleSelectTheme(option.id)}
                className={`text-left rounded-2xl border p-4 space-y-2.5 transition cursor-pointer ${
                  theme === option.id
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border)] bg-[var(--surface-muted)] hover:border-[var(--border-strong)]'
                }`}
              >
                <span
                  className="block h-6 w-6 rounded-full"
                  style={{ backgroundColor: option.swatch }}
                />
                <div>
                  <p className="text-sm font-semibold text-[var(--text)]">{option.name}</p>
                  <p className="text-[11px] text-[var(--text-muted)] leading-snug mt-0.5">
                    {option.desc}
                  </p>
                </div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-muted)]">
                Week starts on
              </label>
              <select
                value={weekStartsOn}
                onChange={(e) => setWeekStartsOn(e.target.value as WeekStartDay)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
              >
                <option value="monday">Monday</option>
                <option value="sunday">Sunday</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-muted)]">
                Default view
              </label>
              <select
                value={defaultView}
                onChange={(e) => setDefaultView(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            {saved ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)]">
                <CheckCircle2 className="h-4 w-4" /> Preferences saved
              </span>
            ) : (
              <span />
            )}
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Save Preferences
            </button>
          </div>
        </form>
      </SectionCard>

      <SectionCard
        title="Export Backup (JSON)"
        subtitle="Download a complete snapshot of all your planner data anytime."
        action={
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExport()}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] px-4 py-2 text-sm font-medium text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)] transition disabled:opacity-60 cursor-pointer"
          >
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Export JSON
          </button>
        }
      >
        <p className="text-xs text-[var(--text-muted)]">
          Includes tasks, calendar events, goals, habits, skincare &amp; personal care, wellness
          logs, finance transactions, budgets, projects, journal entries, and personal notes.
        </p>
      </SectionCard>
    </div>
  );
}
