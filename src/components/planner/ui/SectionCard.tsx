import type { ReactNode } from 'react';

type StatPill = {
  label: string;
  value: string;
  accent?: boolean;
};

export function SummaryStrip({ items }: { items: StatPill[] }) {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      {items.map((item) => (
        <div
          key={item.label}
          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs ${
            item.accent
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-medium'
              : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]'
          }`}
        >
          <span>{item.label}</span>
          <span className={`font-semibold ${item.accent ? 'text-[var(--accent)]' : 'text-[var(--text)]'}`}>
            {item.value}
          </span>
        </div>
      ))}
    </div>
  );
}

type SectionCardProps = {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function SectionCard({
  title,
  subtitle,
  action,
  children,
  className = '',
}: SectionCardProps) {
  return (
    <section
      className={`bg-[var(--surface)] border border-[var(--border)] p-5 sm:p-6 space-y-4 ${className}`}
      style={{ borderRadius: 'var(--radius-card)', boxShadow: 'var(--shadow-sm)' }}
    >
      {title || action ? (
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {title ? (
              <h2 className="font-display text-lg sm:text-xl text-[var(--text)]">{title}</h2>
            ) : null}
            {subtitle ? (
              <p className="mt-0.5 text-xs text-[var(--text-soft)]">{subtitle}</p>
            ) : null}
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

type SegmentedOption<T extends string> = {
  value: T;
  label: string;
};

export function SegmentedToggle<T extends string>({
  options,
  value,
  onChange,
}: {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 max-w-full overflow-x-auto">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`rounded-lg px-4 py-1.5 text-xs sm:text-sm font-medium whitespace-nowrap transition cursor-pointer ${
            value === opt.value
              ? 'bg-[var(--accent)] text-[var(--accent-contrast)] shadow-xs'
              : 'text-[var(--text-muted)] hover:text-[var(--text)]'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
