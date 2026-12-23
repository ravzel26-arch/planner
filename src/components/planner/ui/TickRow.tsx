import type { ReactNode } from 'react';
import { Check, X } from 'lucide-react';
import type { TickVisualState } from '../../../lib/notebookDelight';

type TickRowProps = {
  checked?: boolean;
  markState?: TickVisualState;
  onToggle: () => void;
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  actions?: ReactNode;
  mutedWhenChecked?: boolean;
  compact?: boolean;
};

/**
 * Tactile 3-state bullet-journal tap row (empty -> done ✓ -> missed ✕ -> empty).
 * Set `compact` for true side-by-side 2-page notebook spreads on narrow mobile screens.
 */
export function TickRow({
  checked = false,
  markState,
  onToggle,
  title,
  subtitle,
  badge,
  actions,
  mutedWhenChecked = true,
  compact = false,
}: TickRowProps) {
  const state: TickVisualState = markState ?? (checked ? 'done' : 'empty');

  const circleClass =
    state === 'done'
      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)] scale-105'
      : state === 'missed'
        ? 'border-[#E11D48] bg-[#FFE4E6] text-[#E11D48] scale-105'
        : state === 'auto-missed'
          ? 'border-[#E11D48]/35 bg-[#FFE4E6]/35 text-[#E11D48]/55'
          : 'border-[var(--border-strong)] bg-[var(--surface)] text-transparent group-hover:border-[var(--accent)]';

  const labelText =
    state === 'done'
      ? `Mark ${title} as missed`
      : state === 'missed'
        ? `Clear ${title}`
        : `Tick ${title} done`;

  return (
    <div
      className={`group flex items-center rounded-xl sm:rounded-2xl border transition-all duration-150 ${
        compact ? 'gap-1 px-1 py-0.5 sm:gap-2 sm:px-2 sm:py-1.5' : 'gap-2 px-2 py-1.5'
      } ${
        state === 'done'
          ? 'border-[var(--border)] bg-[var(--surface-muted)]/70'
          : state === 'missed'
            ? 'border-[#E11D48]/25 bg-[#FFF1F2]/60'
            : 'border-[var(--border)] bg-[var(--surface)]/90 hover:border-[var(--border-strong)]'
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-label={labelText}
        className={`flex shrink-0 items-center justify-center rounded-xl cursor-pointer active:scale-90 transition-transform ${
          compact ? 'h-8 w-8 sm:h-11 sm:w-11' : 'h-11 w-11'
        }`}
      >
        <span
          className={`flex items-center justify-center rounded-full border-2 transition-all duration-150 ${
            compact ? 'h-[18px] w-[18px] sm:h-6 sm:w-6' : 'h-6 w-6'
          } ${circleClass}`}
        >
          {state === 'done' ? (
            <Check className={compact ? 'h-2.5 w-2.5 sm:h-3.5 sm:w-3.5 stroke-[3]' : 'h-3.5 w-3.5 stroke-[3]'} />
          ) : state === 'missed' || state === 'auto-missed' ? (
            <X className={compact ? 'h-2.5 w-2.5 sm:h-3.5 sm:w-3.5 stroke-[3]' : 'h-3.5 w-3.5 stroke-[3]'} />
          ) : null}
        </span>
      </button>

      <button
        type="button"
        onClick={onToggle}
        className={`min-w-0 flex-1 text-left cursor-pointer ${compact ? 'py-1 sm:py-2' : 'py-2'}`}
      >
        <div className="flex flex-wrap items-center gap-1 sm:gap-2">
          <span
            className={`font-medium leading-tight transition-colors ${
              compact ? 'text-[11px] sm:text-sm' : 'text-sm'
            } ${
              state === 'done' && mutedWhenChecked
                ? 'line-through text-[var(--text-soft)]'
                : state === 'missed'
                  ? 'text-[#BE123C]'
                  : 'text-[var(--text)]'
            }`}
          >
            {title}
          </span>
          {badge}
        </div>
        {subtitle ? (
          <p
            className={`mt-0.5 text-[var(--text-soft)] truncate ${
              compact ? 'text-[9.5px] sm:text-xs' : 'text-xs'
            }`}
          >
            {subtitle}
          </p>
        ) : null}
      </button>

      {actions ? <div className="flex items-center gap-0.5 sm:gap-1 pr-0.5 sm:pr-1 shrink-0">{actions}</div> : null}
    </div>
  );
}
