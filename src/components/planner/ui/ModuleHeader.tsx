import type { ReactNode } from 'react';
import { Plus } from 'lucide-react';

type ModuleHeaderProps = {
  icon: ReactNode;
  title: string;
  subtitle: string;
  actionLabel?: string;
  onAction?: () => void;
  rightSlot?: ReactNode;
};

export function ModuleHeader({
  icon,
  title,
  subtitle,
  actionLabel,
  onAction,
  rightSlot,
}: ModuleHeaderProps) {
  return (
    <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div className="flex items-start gap-3.5 min-w-0">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--border)]">
          {icon}
        </div>
        <div className="min-w-0">
          <h1 className="font-display text-2xl sm:text-3xl tracking-[-0.02em] text-[var(--text)] truncate">
            {title}
          </h1>
          <p className="mt-0.5 text-sm text-[var(--text-muted)] leading-snug">{subtitle}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {rightSlot}
        {actionLabel && onAction ? (
          <button
            type="button"
            onClick={onAction}
            className="inline-flex flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-[var(--accent-contrast)] transition hover:bg-[var(--accent-hover)] active:scale-[0.98] cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            {actionLabel}
          </button>
        ) : null}
      </div>
    </header>
  );
}
