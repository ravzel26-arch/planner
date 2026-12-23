import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Clock,
  IndianRupee,
  KeyRound,
  Loader2,
  RefreshCw,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  approvePayment,
  getAdminDashboardStats,
  listPaymentsForAdmin,
  rejectPayment,
  type AdminDashboardStats,
  type AdminPaymentListItem,
  type PaymentStatus,
} from '@backend/index';
import { formatCurrencyInr } from '../../lib/dateUtils';

type FilterTab = 'pending' | 'approved' | 'rejected' | 'all';

type ActionModalState = {
  type: 'approve' | 'reject';
  payment: AdminPaymentListItem;
} | null;

const STATUS_BADGES: Record<PaymentStatus, string> = {
  pending: 'bg-[var(--warning-bg)] text-[var(--warning-text)] border-[var(--warning-border)]',
  approved: 'bg-[var(--success-bg)] text-[var(--success-text)] border-[var(--success-border)]',
  rejected: 'bg-[var(--danger-bg)] text-[var(--danger-text)] border-[var(--danger-border)]',
};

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

export function AdminPaymentsPage() {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [payments, setPayments] = useState<AdminPaymentListItem[]>([]);
  const [activeTab, setActiveTab] = useState<FilterTab>('pending');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [modal, setModal] = useState<ActionModalState>(null);
  const [adminNote, setAdminNote] = useState('');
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
        const [statsData, paymentsData] = await Promise.all([
          getAdminDashboardStats(),
          listPaymentsForAdmin(activeTab === 'all' ? {} : { status: activeTab }),
        ]);
        setStats(statsData);
        setPayments(paymentsData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load admin payments data.');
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

  function openModal(type: 'approve' | 'reject', payment: AdminPaymentListItem) {
    setModal({ type, payment });
    setAdminNote('');
    setModalError(null);
  }

  function closeModal() {
    setModal(null);
    setAdminNote('');
    setModalError(null);
  }

  async function handleConfirmAction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!modal) return;

    if (modal.type === 'reject' && !adminNote.trim()) {
      setModalError('Please provide a reason for rejecting this payment.');
      return;
    }

    setSubmitting(true);
    setModalError(null);
    try {
      if (modal.type === 'approve') {
        await approvePayment(modal.payment.id, adminNote.trim() || undefined);
        setToast(`Approved ${modal.payment.order_code} and unlocked planner access.`);
      } else {
        await rejectPayment(modal.payment.id, adminNote.trim());
        setToast(`Rejected ${modal.payment.order_code}. Customer can resubmit.`);
      }
      closeModal();
      await loadData(true);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Action failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--accent)]">
            Admin Overview
          </p>
          <h1 className="font-display text-3xl text-[var(--text)]">Payment Verification</h1>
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

      {/* Stats Row */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <StatCard
          label="Total customers"
          value={stats ? String(stats.totalCustomers) : '—'}
          icon={<Users className="h-4 w-4 text-[var(--accent)]" />}
        />
        <StatCard
          label="Active planners"
          value={stats ? String(stats.activePlanners) : '—'}
          icon={<CheckCircle2 className="h-4 w-4 text-[var(--success-text)]" />}
        />
        <StatCard
          label="Pending payments"
          value={stats ? String(stats.pendingPayments) : '—'}
          icon={<Clock className="h-4 w-4 text-[var(--warning-text)]" />}
          highlight={(stats?.pendingPayments ?? 0) > 0}
        />
        <StatCard
          label="Pending resets"
          value={stats ? String(stats.pendingResetRequests) : '—'}
          icon={<KeyRound className="h-4 w-4 text-[var(--accent)]" />}
        />
        <StatCard
          label="Total revenue"
          value={stats ? formatCurrencyInr(stats.totalRevenueInr) : '—'}
          icon={<IndianRupee className="h-4 w-4 text-[var(--accent)]" />}
        />
      </section>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(['pending', 'approved', 'rejected', 'all'] as const).map((tab) => (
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

      {/* Payments Queue */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-[var(--text-muted)] gap-2">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
          <span className="text-sm">Loading payments queue…</span>
        </div>
      ) : payments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] py-14 text-center text-sm text-[var(--text-soft)]">
          No {activeTab === 'all' ? '' : `${activeTab} `}payments found.
        </div>
      ) : (
        <div className="space-y-3">
          {payments.map((payment) => (
            <div
              key={payment.id}
              className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              style={{ boxShadow: 'var(--shadow-sm)' }}
            >
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-semibold text-[var(--text)]">
                    {payment.order_code}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${STATUS_BADGES[payment.status]}`}
                  >
                    {payment.status}
                  </span>
                  <span className="text-sm font-semibold text-[var(--accent)]">
                    ₹{payment.amount_inr}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-1 text-xs text-[var(--text-muted)]">
                  <span>
                    <strong className="font-medium text-[var(--text)]">Customer:</strong>{' '}
                    {payment.profile?.full_name ?? 'Unknown'}
                  </span>
                  <span>
                    <strong className="font-medium text-[var(--text)]">Phone:</strong>{' '}
                    {payment.profile?.phone ?? '—'}
                  </span>
                  <span>
                    <strong className="font-medium text-[var(--text)]">UPI ID:</strong>{' '}
                    <span className="font-mono">{payment.payer_upi_id}</span>
                  </span>
                </div>

                <p className="text-[11px] text-[var(--text-soft)]">
                  Submitted {formatDateTime(payment.created_at)}
                  {payment.verified_at ? ` · Verified ${formatDateTime(payment.verified_at)}` : ''}
                </p>

                {payment.admin_note ? (
                  <p className="text-xs rounded-lg bg-[var(--surface-muted)] border border-[var(--border)] px-3 py-1.5 text-[var(--text-muted)]">
                    <strong className="text-[var(--text)]">Note:</strong> {payment.admin_note}
                  </p>
                ) : null}
              </div>

              {payment.status === 'pending' ? (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openModal('approve', payment)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => openModal('reject', payment)}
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

      {/* Approve / Reject Modal */}
      {modal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[2px] px-4"
          onClick={closeModal}
        >
          <form
            onSubmit={handleConfirmAction}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--surface)] border border-[var(--border)] p-6 space-y-4"
            style={{ borderRadius: 'var(--radius-card)', boxShadow: 'var(--shadow-md)' }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl text-[var(--text)]">
                  {modal.type === 'approve' ? 'Approve Payment' : 'Reject Payment'}
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  {modal.payment.order_code} · ₹{modal.payment.amount_inr} ·{' '}
                  {modal.payment.payer_upi_id}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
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
              <label className="block text-xs font-medium text-[var(--text-muted)]">
                {modal.type === 'approve' ? 'Admin note (optional)' : 'Rejection reason (required)'}
              </label>
              <textarea
                rows={3}
                required={modal.type === 'reject'}
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder={
                  modal.type === 'approve'
                    ? 'e.g. Verified in Axis UPI statement'
                    : 'e.g. Payment not received in UPI statement'
                }
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={closeModal}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium disabled:opacity-60 cursor-pointer ${
                  modal.type === 'approve'
                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]'
                    : 'bg-[var(--danger-text)] text-white hover:opacity-90'
                }`}
              >
                {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                {modal.type === 'approve' ? 'Confirm & Unlock' : 'Confirm Reject'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  highlight = false,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  highlight?: boolean;
}) {
  return (
    <div
      className={`border p-4 sm:p-5 space-y-2 ${
        highlight
          ? 'bg-[var(--warning-bg)] border-[var(--warning-border)]'
          : 'bg-[var(--surface)] border-[var(--border)]'
      }`}
      style={{ borderRadius: 'var(--radius-card)', boxShadow: 'var(--shadow-sm)' }}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-[var(--text-muted)] truncate">{label}</p>
        {icon}
      </div>
      <p className="font-display text-2xl text-[var(--text)] truncate">{value}</p>
    </div>
  );
}
