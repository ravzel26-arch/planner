import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react';
import { submitPasswordResetRequest } from '@backend/index';
import { AuthLayout } from '../components/AuthLayout';

export function ForgotPasswordPage() {
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setSubmitting(true);

    try {
      const result = await submitPasswordResetRequest(phone);
      setSuccessMessage(result.message);
      setPhone('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to submit reset request. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your registered mobile number and our admin team will review your request."
      footer={
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 font-medium text-[var(--accent)] hover:text-[var(--accent-hover)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to sign in
        </Link>
      }
    >
      {successMessage ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-[var(--success-border)] bg-[var(--success-bg)] p-4 text-sm text-[var(--success-text)] flex items-start gap-3">
            <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
            <p className="leading-relaxed">{successMessage}</p>
          </div>
          <Link
            to="/login"
            className="inline-flex w-full items-center justify-center rounded-[var(--radius-input)] border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 text-sm font-medium text-[var(--text)] transition hover:bg-[var(--surface-muted)]"
          >
            Return to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error ? (
            <div
              role="alert"
              className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3.5 py-2.5 text-sm text-[var(--danger-text)]"
            >
              {error}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label
              htmlFor="reset-phone"
              className="block text-xs font-medium text-[var(--text-muted)]"
            >
              Registered mobile number
            </label>
            <div className="relative flex items-center">
              <span className="pointer-events-none absolute left-3.5 text-sm text-[var(--text-soft)]">
                +91
              </span>
              <input
                id="reset-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="98765 43210"
                className="w-full rounded-[var(--radius-input)] border border-[var(--border)] bg-[var(--surface-muted)] pl-12 pr-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-soft)] outline-none transition focus:border-[var(--accent)] focus:bg-[var(--surface)]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-input)] bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-[var(--accent-contrast)] transition hover:bg-[var(--accent-hover)] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Submitting request…
              </>
            ) : (
              'Request password reset'
            )}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
