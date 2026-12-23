import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  RefreshCw,
  Wand2,
  X,
  XCircle,
} from 'lucide-react';
import {
  completePasswordResetViaEdgeFunction,
  listPasswordResetRequests,
  rejectPasswordResetRequest,
  type PasswordResetRequest,
  type ResetRequestStatus,
} from '@backend/index';

type FilterTab = 'pending' | 'completed' | 'rejected' | 'all';

const STATUS_BADGES: Record<ResetRequestStatus, string> = {
  pending: 'bg-[var(--warning-bg)] text-[var(--warning-text)] border-[var(--warning-border)]',
  approved: 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--border)]',
  completed: 'bg-[var(--success-bg)] text-[var(--success-text)] border-[var(--success-border)]',
  rejected: 'bg-[var(--danger-bg)] text-[var(--danger-text)] border-[var(--danger-border)]',
};

function generateTempPassword(length = 10): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += chars[(bytes[i] ?? 0) % chars.length];
  }
  return out;
}

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AdminResetsPage() {
  const [requests, setRequests] = useState<PasswordResetRequest[]>([]);
  const [activeTab, setActiveTab] = useState<FilterTab>('pending');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [resetTarget, setResetTarget] = useState<PasswordResetRequest | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(true);
  const [adminNote, setAdminNote] = useState('');
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const data = await listPasswordResetRequests(
          activeTab === 'all' ? {} : { status: activeTab }
        );
        setRequests(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load reset requests.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activeTab]
  );

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  function openResetModal(req: PasswordResetRequest) {
    setResetTarget(req);
    setNewPassword('');
    setAdminNote('');
    setShowPassword(true);
    setCopied(false);
    setModalError(null);
  }

  function closeResetModal() {
    setResetTarget(null);
    setNewPassword('');
    setAdminNote('');
    setModalError(null);
  }

  async function handleCopyPassword() {
    if (!newPassword) return;
    try {
      await navigator.clipboard.writeText(newPassword);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  }

  async function handleCompleteReset(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!resetTarget) return;

    if (newPassword.length < 6) {
      setModalError('New password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);
    setModalError(null);
    try {
      const result = await completePasswordResetViaEdgeFunction({
        requestId: resetTarget.id,
        newPassword,
        adminNote: adminNote.trim() || undefined,
      });
      setToast(`${result.message} (${resetTarget.phone})`);
      closeResetModal();
      await loadData(true);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReject(req: PasswordResetRequest) {
    setError(null);
    try {
      await rejectPasswordResetRequest(req.id, 'Rejected by admin');
      setToast(`Marked reset request for ${req.phone} as rejected.`);
      await loadData(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reject reset request.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--accent)]">
            Account Recovery
          </p>
          <h1 className="font-display text-3xl text-[var(--text)]">Password Reset Requests</h1>
        </div>
        <button
          type="button"
          disabled={refreshing}
          onClick={() => void loadData(true)}
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--text)] self-start cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {toast ? (
        <div className="rounded-xl border border-[var(--success-border)] bg-[var(--success-bg)] px-4 py-3 text-sm text-[var(--success-text)] flex items-center justify-between gap-3">
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-0.5 hover:opacity-75 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-4 py-3 text-sm text-[var(--danger-text)]">
          {error}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        {(['pending', 'completed', 'rejected', 'all'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`rounded-full border px-4 py-1.5 text-xs font-medium capitalize transition cursor-pointer ${
              activeTab === tab
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-[var(--text-muted)] gap-2">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
          <span className="text-sm">Loading reset requests…</span>
        </div>
      ) : requests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] py-14 text-center text-sm text-[var(--text-soft)]">
          No {activeTab === 'all' ? '' : `${activeTab} `}password reset requests.
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((req) => (
            <div
              key={req.id}
              className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              style={{ boxShadow: 'var(--shadow-sm)' }}
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-semibold text-[var(--text)]">
                    {req.phone}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${STATUS_BADGES[req.status]}`}
                  >
                    {req.status}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-soft)]">
                  Requested {formatDateTime(req.created_at)}
                  {req.reviewed_at ? ` · Reviewed ${formatDateTime(req.reviewed_at)}` : ''}
                </p>
                {req.admin_note ? (
                  <p className="text-xs rounded-lg bg-[var(--surface-muted)] border border-[var(--border)] px-3 py-1.5 text-[var(--text-muted)]">
                    <strong className="text-[var(--text)]">Note:</strong> {req.admin_note}
                  </p>
                ) : null}
              </div>

              {req.status === 'pending' ? (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openResetModal(req)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] cursor-pointer"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Reset Password
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleReject(req)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-4 py-2 text-xs font-medium text-[var(--danger-text)] hover:opacity-90 cursor-pointer"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </button>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[2px] px-4"
          onClick={closeResetModal}
        >
          <form
            onSubmit={handleCompleteReset}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--surface)] border border-[var(--border)] p-6 space-y-4"
            style={{ borderRadius: 'var(--radius-card)', boxShadow: 'var(--shadow-md)' }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl text-[var(--text)]">Reset Password</h2>
                <p className="text-xs font-mono text-[var(--text-muted)] mt-0.5">
                  {resetTarget.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={closeResetModal}
                className="p-1 rounded-lg text-[var(--text-soft)] hover:text-[var(--text)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {modalError ? (
              <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-2 text-xs text-[var(--danger-text)]">
                {modalError}
              </div>
            ) : null}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-[var(--text-muted)]">
                  New password (min 6 chars)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setNewPassword(generateTempPassword());
                    setCopied(false);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
                >
                  <Wand2 className="h-3 w-3" /> Generate temp
                </button>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] pl-3.5 pr-9 py-2 text-sm font-mono outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-soft)] hover:text-[var(--text)] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <button
                  type="button"
                  disabled={!newPassword}
                  onClick={() => void handleCopyPassword()}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)] disabled:opacity-50 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[var(--success-text)]" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[var(--text-muted)]">
                Admin note (optional)
              </label>
              <textarea
                rows={2}
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="e.g. Shared temporary password via WhatsApp"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={closeResetModal}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Set New Password
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
