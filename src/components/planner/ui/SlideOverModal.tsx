import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

type SlideOverModalProps = {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
};

export function SlideOverModal({
  open,
  title,
  subtitle,
  onClose,
  children,
}: SlideOverModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-[2px] sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg max-h-[88vh] flex flex-col bg-[var(--surface)] border border-[var(--border)] rounded-t-3xl sm:rounded-2xl overflow-hidden"
        style={{ boxShadow: 'var(--shadow-md)' }}
      >
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <span className="h-1 w-10 rounded-full bg-[var(--border-strong)]" />
        </div>
        <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3 border-b border-[var(--border)]">
          <div className="min-w-0">
            <h2 className="font-display text-xl text-[var(--text)]">{title}</h2>
            {subtitle ? (
              <p className="mt-0.5 text-xs text-[var(--text-soft)]">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[var(--text-soft)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}
