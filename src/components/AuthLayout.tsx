import type { ReactNode } from 'react';
import { BrandMark } from './BrandMark';

type AuthLayoutProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
};

const PILLARS = [
  'Daily planning, calendar & tasks',
  'Goals, habits & wellness tracking',
  'Skincare, finance, work & journal',
];

export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col lg:flex-row">
      {/* Left editorial panel (desktop) */}
      <aside className="hidden lg:flex lg:w-[44%] xl:w-[42%] flex-col justify-between p-12 xl:p-16 border-r border-[var(--border)] bg-[var(--bg-subtle)]">
        <BrandMark />

        <div className="max-w-md space-y-6">
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-[var(--text-soft)]">
            Personal Life Operating System
          </p>
          <h1 className="font-display text-4xl xl:text-[42px] leading-[1.15] tracking-[-0.02em] text-[var(--text)]">
            A calmer space for every part of your day.
          </h1>
          <p className="text-sm leading-relaxed text-[var(--text-muted)]">
            Seven thoughtfully designed modules brought together in one quiet, private workspace —
            built to help you plan clearly without the noise.
          </p>
          <ul className="pt-2 space-y-2.5 text-sm text-[var(--text-muted)]">
            {PILLARS.map((item) => (
              <li key={item} className="flex items-center gap-3">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-[var(--text-soft)]">
          One-time ₹150 unlock · Private by design
        </p>
      </aside>

      {/* Right form panel */}
      <main className="flex-1 flex flex-col items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-[420px]">
          <div className="mb-8 lg:hidden flex justify-center">
            <BrandMark />
          </div>

          <div
            className="bg-[var(--surface)] border border-[var(--border)] p-6 sm:p-8"
            style={{ borderRadius: 'var(--radius-card)', boxShadow: 'var(--shadow-md)' }}
          >
            <div className="mb-6">
              <h2 className="font-display text-2xl sm:text-[26px] tracking-[-0.015em] text-[var(--text)]">
                {title}
              </h2>
              <p className="mt-1.5 text-sm text-[var(--text-muted)] leading-relaxed">{subtitle}</p>
            </div>

            {children}
          </div>

          {footer ? (
            <div className="mt-6 text-center text-sm text-[var(--text-muted)]">{footer}</div>
          ) : null}
        </div>
      </main>
    </div>
  );
}
