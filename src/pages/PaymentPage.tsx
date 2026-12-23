import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Loader2,
  LogOut,
  RefreshCw,
  Smartphone,
} from 'lucide-react';
import {
  generateOrderCode,
  generateUpiQrCode,
  getMyPaymentStatus,
  submitManualUpiPayment,
  type MyPaymentStatusResult,
  type UpiQrCodeResult,
} from '@backend/index';
import { BrandMark } from '../components/BrandMark';
import { useAuth } from '../context/AuthContext';

const INCLUDED_MODULES = [
  'Planning & Calendar — daily schedule & tasks',
  'Goals & Habits — short/long-term progress & streaks',
  'Skincare & Personal Care — AM/PM routines & schedules',
  'Health & Wellness — water, sleep, workouts & mood',
  'Finance — income, expenses & monthly budgets',
  'Work, Business & Study — projects & deadlines',
  'Personal Life — journal, travel, notes & memories',
];

type CopiedField = 'upi' | 'amount' | 'order' | null;

export function PaymentPage() {
  const { profile, logout, refreshSession } = useAuth();
  const navigate = useNavigate();

  const [paymentState, setPaymentState] = useState<MyPaymentStatusResult | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [orderCode, setOrderCode] = useState(() => generateOrderCode());
  const [qrInfo, setQrInfo] = useState<UpiQrCodeResult | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);

  const [payerUpiId, setPayerUpiId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [copiedField, setCopiedField] = useState<CopiedField>(null);

  const loadStatus = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoadingStatus(true);
      }

      try {
        const result = await getMyPaymentStatus();
        setPaymentState(result);
        if (result.hasPlannerAccess) {
          await refreshSession();
        }
      } catch (err) {
        setSubmitError(
          err instanceof Error ? err.message : 'Unable to load payment status right now.'
        );
      } finally {
        setLoadingStatus(false);
        setRefreshing(false);
      }
    },
    [refreshSession]
  );

  useEffect(() => {
    void loadStatus(false);
  }, [loadStatus]);

  useEffect(() => {
    let active = true;
    setQrError(null);

    void generateUpiQrCode({ orderCode })
      .then((result) => {
        if (active) {
          setQrInfo(result);
        }
      })
      .catch((err) => {
        if (active) {
          setQrError(err instanceof Error ? err.message : 'Unable to generate UPI QR code.');
        }
      });

    return () => {
      active = false;
    };
  }, [orderCode]);

  async function handleCopy(field: Exclude<CopiedField, null>, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((current) => (current === field ? null : current));
      }, 1800);
    } catch {
      // Ignore clipboard failures on restricted contexts
    }
  }

  async function handleSubmitPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    setSubmitting(true);

    try {
      await submitManualUpiPayment({ payerUpiId, orderCode });
      setPayerUpiId('');
      await loadStatus(true);
      await refreshSession();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to submit payment. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handlePrepareResubmit() {
    setSubmitError(null);
    setOrderCode(generateOrderCode());
  }

  const status = paymentState?.hasPlannerAccess ? 'approved' : (paymentState?.status ?? 'none');
  const latestPayment = paymentState?.latestPayment ?? null;
  const amountInr = qrInfo?.amountInr ?? 150;
  const upiId = qrInfo?.upiId ?? 'nasheehasathik09@okaxis';

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-10 h-16 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur px-5 sm:px-8 flex items-center justify-between">
        <BrandMark size="sm" />
        <div className="flex items-center gap-3">
          {profile?.full_name ? (
            <span className="hidden sm:inline text-xs text-[var(--text-muted)]">
              {profile.full_name}
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--text)] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-12">
        {loadingStatus ? (
          <div className="flex flex-col items-center justify-center py-24 text-[var(--text-muted)] gap-3">
            <Loader2 className="h-6 w-6 animate-spin text-[var(--accent)]" />
            <p className="text-sm">Checking your planner access…</p>
          </div>
        ) : status === 'approved' ? (
          <div
            className="mx-auto max-w-lg bg-[var(--surface)] border border-[var(--success-border)] p-8 text-center space-y-5"
            style={{ borderRadius: 'var(--radius-card)', boxShadow: 'var(--shadow-md)' }}
          >
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--success-bg)] text-[var(--success-text)]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-display text-3xl text-[var(--text)]">Your planner is unlocked</h1>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                Payment verified. All seven PLANNORA life-planning modules are ready for you.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/planner', { replace: true })}
              className="inline-flex items-center justify-center gap-2 rounded-[var(--radius-input)] bg-[var(--accent)] px-6 py-2.5 text-sm font-medium text-[var(--accent-contrast)] transition hover:bg-[var(--accent-hover)] cursor-pointer"
            >
              Open PLANNORA Planner
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : status === 'pending' && latestPayment ? (
          <div
            className="mx-auto max-w-xl bg-[var(--surface)] border border-[var(--warning-border)] p-6 sm:p-8 space-y-6"
            style={{ borderRadius: 'var(--radius-card)', boxShadow: 'var(--shadow-md)' }}
          >
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--warning-bg)] text-[var(--warning-text)]">
                <Clock className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--warning-text)]">
                  Payment Under Verification
                </p>
                <h1 className="font-display text-2xl sm:text-[26px] text-[var(--text)]">
                  We&apos;ve received your payment details
                </h1>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                  Our team is confirming your ₹{latestPayment.amount_inr} UPI transfer. Your planner
                  will unlock as soon as it is approved.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] divide-y divide-[var(--border)] text-sm">
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-[var(--text-muted)]">Order code</span>
                <span className="font-mono font-medium text-[var(--text)]">
                  {latestPayment.order_code}
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-[var(--text-muted)]">Submitted UPI ID</span>
                <span className="font-medium text-[var(--text)]">{latestPayment.payer_upi_id}</span>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-[var(--text-muted)]">Amount</span>
                <span className="font-medium text-[var(--text)]">₹{latestPayment.amount_inr}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                disabled={refreshing}
                onClick={() => void loadStatus(true)}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-[var(--radius-input)] bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-[var(--accent-contrast)] transition hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                {refreshing ? 'Checking status…' : 'Refresh status'}
              </button>
              <Link
                to="/login"
                onClick={() => void logout()}
                className="inline-flex items-center justify-center rounded-[var(--radius-input)] border border-[var(--border-strong)] px-4 py-2.5 text-sm font-medium text-[var(--text)] transition hover:bg-[var(--surface-muted)]"
              >
                Sign out
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {status === 'rejected' && latestPayment ? (
              <div
                role="alert"
                className="rounded-2xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-4 sm:p-5 flex items-start gap-3.5 text-[var(--danger-text)]"
              >
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                <div className="space-y-1 text-sm">
                  <p className="font-semibold">Previous payment could not be verified</p>
                  <p className="leading-relaxed">
                    {latestPayment.admin_note ||
                      'We could not match your previous UPI transfer. Please verify your details and resubmit.'}
                  </p>
                  <button
                    type="button"
                    onClick={handlePrepareResubmit}
                    className="mt-1 inline-flex items-center gap-1 text-xs font-medium underline underline-offset-4 cursor-pointer"
                  >
                    Generate a fresh order code
                  </button>
                </div>
              </div>
            ) : null}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              {/* Left: Plan summary */}
              <section
                className="lg:col-span-5 bg-[var(--surface)] border border-[var(--border)] p-6 sm:p-7 space-y-6"
                style={{ borderRadius: 'var(--radius-card)', boxShadow: 'var(--shadow-sm)' }}
              >
                <div className="space-y-2">
                  <p className="text-xs font-medium uppercase tracking-[0.16em] text-[var(--accent)]">
                    Normal Planner
                  </p>
                  <h1 className="font-display text-3xl tracking-[-0.015em] text-[var(--text)]">
                    Unlock PLANNORA
                  </h1>
                  <div className="flex items-baseline gap-2 pt-1">
                    <span className="font-display text-4xl text-[var(--text)]">₹{amountInr}</span>
                    <span className="text-xs text-[var(--text-muted)]">one-time unlock</span>
                  </div>
                </div>

                <div className="border-t border-[var(--border)] pt-5 space-y-3">
                  <p className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--text-soft)]">
                    What&apos;s included
                  </p>
                  <ul className="space-y-2.5">
                    {INCLUDED_MODULES.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-sm text-[var(--text-muted)]">
                        <Check className="h-4 w-4 shrink-0 mt-0.5 text-[var(--accent)]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <p className="text-xs text-[var(--text-soft)] leading-relaxed border-t border-[var(--border)] pt-4">
                  After sending ₹{amountInr} via any UPI app (GPay, PhonePe, Paytm), submit your UPI
                  ID on the right. Verification is handled manually by our team.
                </p>
              </section>

              {/* Right: QR + UPI link + submission form */}
              <section
                className="lg:col-span-7 bg-[var(--surface)] border border-[var(--border)] p-6 sm:p-8 space-y-6"
                style={{ borderRadius: 'var(--radius-card)', boxShadow: 'var(--shadow-md)' }}
              >
                <div>
                  <h2 className="font-display text-xl sm:text-2xl text-[var(--text)]">
                    Step 1 — Pay ₹{amountInr} via UPI
                  </h2>
                  <p className="mt-1 text-sm text-[var(--text-muted)]">
                    Scan the QR code on desktop or tap the button below on your phone.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                  {/* QR code box */}
                  <div className="sm:col-span-5 flex flex-col items-center">
                    <div className="rounded-2xl border border-[var(--border)] bg-white p-3 w-full max-w-[210px] aspect-square flex items-center justify-center">
                      {qrError ? (
                        <p className="text-xs text-center text-[var(--danger-text)] px-2">
                          {qrError}
                        </p>
                      ) : qrInfo?.qrDataUrl ? (
                        <img
                          src={qrInfo.qrDataUrl}
                          alt={`UPI QR code to pay ₹${amountInr} to ${upiId}`}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <Loader2 className="h-5 w-5 animate-spin text-[var(--text-soft)]" />
                      )}
                    </div>
                    <p className="mt-2 text-[11px] text-[var(--text-soft)]">
                      Scan with GPay, PhonePe, or Paytm
                    </p>
                  </div>

                  {/* Copyable details + mobile deep link */}
                  <div className="sm:col-span-7 space-y-3">
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] divide-y divide-[var(--border)] text-sm">
                      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                        <div className="min-w-0">
                          <p className="text-[11px] text-[var(--text-soft)]">UPI ID</p>
                          <p className="font-mono text-xs sm:text-sm text-[var(--text)] truncate">
                            {upiId}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCopy('upi', upiId)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                        >
                          {copiedField === 'upi' ? (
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

                      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                        <div>
                          <p className="text-[11px] text-[var(--text-soft)]">Amount</p>
                          <p className="font-medium text-[var(--text)]">₹{amountInr}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCopy('amount', String(amountInr))}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                        >
                          {copiedField === 'amount' ? (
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

                      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                        <div className="min-w-0">
                          <p className="text-[11px] text-[var(--text-soft)]">Order code (note)</p>
                          <p className="font-mono text-xs sm:text-sm text-[var(--text)] truncate">
                            {orderCode}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCopy('order', orderCode)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                        >
                          {copiedField === 'order' ? (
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

                    {qrInfo?.upiLink ? (
                      <a
                        href={qrInfo.upiLink}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-input)] border border-[var(--accent)] bg-[var(--accent-soft)] px-4 py-2.5 text-sm font-medium text-[var(--accent)] transition hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)]"
                      >
                        <Smartphone className="h-4 w-4" />
                        Pay ₹{amountInr} via UPI App
                      </a>
                    ) : null}
                  </div>
                </div>

                {/* Step 2: Submission form */}
                <form
                  onSubmit={handleSubmitPayment}
                  className="border-t border-[var(--border)] pt-6 space-y-4"
                >
                  <div>
                    <h2 className="font-display text-xl sm:text-2xl text-[var(--text)]">
                      Step 2 — Confirm your payment
                    </h2>
                    <p className="mt-1 text-sm text-[var(--text-muted)]">
                      Enter the UPI ID you paid from so we can verify your transfer quickly.
                    </p>
                  </div>

                  {submitError ? (
                    <div
                      role="alert"
                      className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3.5 py-2.5 text-sm text-[var(--danger-text)]"
                    >
                      {submitError}
                    </div>
                  ) : null}

                  <div className="space-y-1.5">
                    <label
                      htmlFor="payer-upi-id"
                      className="block text-xs font-medium text-[var(--text-muted)]"
                    >
                      Your UPI ID
                    </label>
                    <input
                      id="payer-upi-id"
                      type="text"
                      required
                      value={payerUpiId}
                      onChange={(e) => setPayerUpiId(e.target.value)}
                      placeholder="name@okaxis"
                      className="w-full rounded-[var(--radius-input)] border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-soft)] outline-none transition focus:border-[var(--accent)] focus:bg-[var(--surface)]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-[var(--radius-input)] bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-[var(--accent-contrast)] transition hover:bg-[var(--accent-hover)] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Submitting for verification…
                      </>
                    ) : (
                      <>
                        I&apos;ve paid — submit for verification
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </form>
              </section>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
