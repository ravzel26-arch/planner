import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Loader2, Trash2, Wallet } from 'lucide-react';
import {
  createTransaction,
  deleteBudget,
  deleteTransaction,
  getMonthlyFinanceSummary,
  listBudgets,
  listTransactions,
  upsertBudget,
  type Budget,
  type FinanceTransaction,
  type FinanceTransactionType,
  type MonthlyFinanceSummary,
} from '@backend/index';
import {
  formatCurrencyInr,
  formatShortDate,
  getCurrentMonthKey,
  getTodayDateString,
} from '../../lib/dateUtils';
import { ModuleHeader } from '../../components/planner/ui/ModuleHeader';
import { SectionCard, SummaryStrip } from '../../components/planner/ui/SectionCard';
import { SlideOverModal } from '../../components/planner/ui/SlideOverModal';

export function FinancePage() {
  const [monthKey, setMonthKey] = useState(getCurrentMonthKey());
  const [transactions, setTransactions] = useState<FinanceTransaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [summary, setSummary] = useState<MonthlyFinanceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Transaction Modal
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txType, setTxType] = useState<FinanceTransactionType>('expense');
  const [txCategory, setTxCategory] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txDate, setTxDate] = useState(getTodayDateString());
  const [txNote, setTxNote] = useState('');
  const [savingTx, setSavingTx] = useState(false);

  // Budget Modal
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [budgetCategory, setBudgetCategory] = useState('');
  const [budgetLimit, setBudgetLimit] = useState('');
  const [savingBudget, setSavingBudget] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [txData, budgetData, summaryData] = await Promise.all([
        listTransactions({ monthKey }),
        listBudgets(monthKey),
        getMonthlyFinanceSummary(monthKey),
      ]);
      setTransactions(txData);
      setBudgets(budgetData);
      setSummary(summaryData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load finance data.');
    } finally {
      setLoading(false);
    }
  }, [monthKey]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleAddTx(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSavingTx(true);
    try {
      await createTransaction({
        type: txType,
        category: txCategory,
        amount: Number(txAmount),
        transaction_date: txDate,
        note: txNote.trim() || null,
      });
      setTxCategory('');
      setTxAmount('');
      setTxNote('');
      setTxModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add transaction.');
    } finally {
      setSavingTx(false);
    }
  }

  async function handleDeleteTx(id: string) {
    try {
      await deleteTransaction(id);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete transaction.');
    }
  }

  async function handleSaveBudget(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSavingBudget(true);
    try {
      await upsertBudget({
        month_key: monthKey,
        category: budgetCategory,
        limit_amount: Number(budgetLimit),
      });
      setBudgetCategory('');
      setBudgetLimit('');
      setBudgetModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save budget.');
    } finally {
      setSavingBudget(false);
    }
  }

  async function handleDeleteBudget(id: string) {
    try {
      await deleteBudget(id);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete budget.');
    }
  }

  const maxCategoryTotal = Math.max(
    1,
    ...(summary?.categoryBreakdown.map((item) => item.total) ?? [1])
  );

  return (
    <div className="space-y-6">
      <ModuleHeader
        icon={<Wallet className="h-5 w-5" />}
        title="Finance"
        subtitle="Track monthly income, expenses, and category budgets clearly."
        actionLabel="Add Transaction"
        onAction={() => setTxModalOpen(true)}
        rightSlot={
          <input
            type="month"
            value={monthKey}
            onChange={(e) => setMonthKey(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs sm:text-sm outline-none focus:border-[var(--accent)]"
          />
        }
      />

      <SummaryStrip
        items={[
          { label: 'Balance', value: formatCurrencyInr(summary?.netBalance ?? 0), accent: true },
          { label: 'Income', value: formatCurrencyInr(summary?.totalIncome ?? 0) },
          { label: 'Expenses', value: formatCurrencyInr(summary?.totalExpenses ?? 0) },
        ]}
      />

      {error ? (
        <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-4 py-3 text-sm text-[var(--danger-text)]">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-[var(--text-muted)] gap-2">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
          <span className="text-sm">Loading monthly finances…</span>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <SectionCard>
              <p className="text-xs text-[var(--text-muted)]">Total income</p>
              <p className="font-display text-2xl text-[var(--text)] mt-1">
                {formatCurrencyInr(summary?.totalIncome ?? 0)}
              </p>
            </SectionCard>
            <SectionCard>
              <p className="text-xs text-[var(--text-muted)]">Total expenses</p>
              <p className="font-display text-2xl text-[var(--danger-text)] mt-1">
                {formatCurrencyInr(summary?.totalExpenses ?? 0)}
              </p>
            </SectionCard>
            <SectionCard>
              <p className="text-xs text-[var(--text-muted)]">Net balance</p>
              <p className="font-display text-2xl text-[var(--accent)] mt-1">
                {formatCurrencyInr(summary?.netBalance ?? 0)}
              </p>
            </SectionCard>
          </div>

          {summary && summary.categoryBreakdown.length > 0 ? (
            <SectionCard title="Category Breakdown">
              <div className="space-y-3">
                {summary.categoryBreakdown.map((item) => {
                  const pct = Math.min(
                    100,
                    Math.round((item.total / (item.budgetLimit ?? maxCategoryTotal)) * 100)
                  );
                  return (
                    <div key={`${item.type}-${item.category}`} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[var(--text)] capitalize">
                          {item.category} · {item.type}
                        </span>
                        <span className="text-[var(--text-muted)]">
                          {formatCurrencyInr(item.total)}
                          {item.budgetLimit !== null ? ` / ${formatCurrencyInr(item.budgetLimit)}` : ''}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--surface-muted)] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            item.type === 'expense' ? 'bg-[var(--danger-text)]' : 'bg-[var(--accent)]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </SectionCard>
          ) : null}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <SectionCard className="lg:col-span-7" title="Transactions">
              {transactions.length === 0 ? (
                <p className="py-10 text-center text-sm text-[var(--text-soft)]">
                  No transactions for {monthKey}.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--border)]">
                  {transactions.map((tx) => (
                    <li key={tx.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--text)] capitalize truncate">
                          {tx.category}
                          {tx.note ? ` · ${tx.note}` : ''}
                        </p>
                        <p className="text-xs text-[var(--text-soft)]">
                          {formatShortDate(tx.transaction_date)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-sm font-semibold ${
                            tx.type === 'income' ? 'text-[var(--accent)]' : 'text-[var(--danger-text)]'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : '−'}
                          {formatCurrencyInr(Number(tx.amount))}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleDeleteTx(tx.id)}
                          className="p-2 rounded-lg text-[var(--text-soft)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>

            <SectionCard
              className="lg:col-span-5"
              title="Monthly Budgets"
              action={
                <button
                  type="button"
                  onClick={() => setBudgetModalOpen(true)}
                  className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                >
                  + Set Budget
                </button>
              }
            >
              {budgets.length === 0 ? (
                <p className="py-8 text-center text-sm text-[var(--text-soft)]">
                  No budgets set for {monthKey}.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--border)]">
                  {budgets.map((b) => (
                    <li key={b.id} className="py-3 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-[var(--text)] capitalize">
                          {b.category}
                        </p>
                        <p className="text-xs text-[var(--text-soft)]">
                          Limit {formatCurrencyInr(Number(b.limit_amount))}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteBudget(b.id)}
                        className="p-2 rounded-lg text-[var(--text-soft)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </SectionCard>
          </div>
        </>
      )}

      {/* Transaction Modal */}
      <SlideOverModal open={txModalOpen} title="Add Transaction" onClose={() => setTxModalOpen(false)}>
        <form onSubmit={handleAddTx} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <select
              value={txType}
              onChange={(e) => setTxType(e.target.value as FinanceTransactionType)}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
            <input
              type="date"
              required
              value={txDate}
              onChange={(e) => setTxDate(e.target.value)}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>
          <input
            type="text"
            required
            autoFocus
            value={txCategory}
            onChange={(e) => setTxCategory(e.target.value)}
            placeholder="Category (e.g. Groceries, Salary)"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
          />
          <input
            type="number"
            required
            min={0}
            step="0.01"
            value={txAmount}
            onChange={(e) => setTxAmount(e.target.value)}
            placeholder="Amount (₹)"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
          />
          <input
            type="text"
            value={txNote}
            onChange={(e) => setTxNote(e.target.value)}
            placeholder="Optional note…"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
          />
          <button
            type="submit"
            disabled={savingTx}
            className="w-full rounded-xl bg-[var(--accent)] py-2.5 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
          >
            {savingTx ? 'Saving…' : 'Add Transaction'}
          </button>
        </form>
      </SlideOverModal>

      {/* Budget Modal */}
      <SlideOverModal open={budgetModalOpen} title="Set Monthly Budget" onClose={() => setBudgetModalOpen(false)}>
        <form onSubmit={handleSaveBudget} className="space-y-4">
          <input
            type="text"
            required
            autoFocus
            value={budgetCategory}
            onChange={(e) => setBudgetCategory(e.target.value)}
            placeholder="Category (e.g. Food, Shopping)"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
          />
          <input
            type="number"
            required
            min={0}
            step="0.01"
            value={budgetLimit}
            onChange={(e) => setBudgetLimit(e.target.value)}
            placeholder="Monthly limit (₹)"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
          />
          <button
            type="submit"
            disabled={savingBudget}
            className="w-full rounded-xl bg-[var(--accent)] py-2.5 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
          >
            {savingBudget ? 'Saving…' : 'Save Budget'}
          </button>
        </form>
      </SlideOverModal>
    </div>
  );
}
