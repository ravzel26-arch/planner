import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import { BrandMark } from '../../components/BrandMark';
import { useAuth } from '../../context/AuthContext';
import { clearAdminGateVerified, setAdminGateVerified } from '../../lib/adminGate';

export function AdminLoginPage() {
  const { user, profile, isAdmin, login } = useAuth();
  const navigate = useNavigate();

  const lockedToSignedInAdmin = Boolean(user && isAdmin && profile?.phone);
  const [phone, setPhone] = useState(lockedToSignedInAdmin ? (profile?.phone ?? '') : '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    const targetPhone = lockedToSignedInAdmin ? (profile?.phone ?? phone) : phone;

    try {
      const session = await login({ phone: targetPhone, password });
      if (!session.isAdmin || !session.user) {
        clearAdminGateVerified();
        setError('Access denied. Admin credentials required.');
        return;
      }

      setAdminGateVerified(session.user.id);
      navigate('/admin', { replace: true });
    } catch {
      clearAdminGateVerified();
      setError('Access denied. Admin credentials required.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col items-center justify-center px-5 py-10">
      <div className="w-full max-w-[420px] space-y-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <BrandMark />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Access Only
          </span>
        </div>

        <div
          className="bg-[var(--surface)] border border-[var(--border)] p-6 sm:p-8 space-y-5"
          style={{ borderRadius: 'var(--radius-card)', boxShadow: 'var(--shadow-md)' }}
        >
          <div className="space-y-1">
            <h1 className="font-display text-2xl text-[var(--text)]">Verify Admin Password</h1>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              {lockedToSignedInAdmin
                ? 'Re-enter your admin password to unlock the console for this tab.'
                : 'Sign in with an authorized administrator phone number and password.'}
            </p>
          </div>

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
                htmlFor="admin-phone"
                className="block text-xs font-medium text-[var(--text-muted)]"
              >
                Admin phone number
              </label>
              <input
                id="admin-phone"
                type="tel"
                inputMode="tel"
                required
                readOnly={lockedToSignedInAdmin}
                value={lockedToSignedInAdmin ? (profile?.phone ?? '') : phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className={`w-full rounded-[var(--radius-input)] border border-[var(--border)] px-3.5 py-2.5 text-sm outline-none transition focus:border-[var(--accent)] ${
                  lockedToSignedInAdmin
                    ? 'bg-[var(--surface-muted)] text-[var(--text-muted)] cursor-not-allowed'
                    : 'bg-[var(--surface-muted)] text-[var(--text)] focus:bg-[var(--surface)]'
                }`}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-password"
                className="block text-xs font-medium text-[var(--text-muted)]"
              >
                Admin password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  autoFocus
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full rounded-[var(--radius-input)] border border-[var(--border)] bg-[var(--surface-muted)] pl-3.5 pr-10 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-soft)] outline-none transition focus:border-[var(--accent)] focus:bg-[var(--surface)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--text-soft)] hover:text-[var(--text-muted)] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-input)] bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-contrast)] transition hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying…
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  Unlock Admin Console
                </>
              )}
            </button>
          </form>
        </div>

        <div className="text-center">
          <Link
            to={user ? '/planner' : '/'}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--accent)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {user ? 'Back to Planner' : 'Back to Home'}
          </Link>
        </div>
      </div>
    </div>
  );
}
