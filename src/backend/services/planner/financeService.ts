import { supabase } from '../../lib/supabase.js';
import type { Budget, FinanceTransaction, FinanceTransactionType } from '../../types/database.js';
import {
  formatPlannerError,
  getMonthDateRange,
  requireAuthenticatedUserId,
} from './plannerHelpers.js';

export type ListTransactionsFilters = {
  monthKey?: string;
  type?: FinanceTransactionType;
};

export type CreateTransactionInput = {
  type: FinanceTransactionType;
  category: string;
  amount: number;
  transaction_date: string;
  note?: string | null;
};

export type UpdateTransactionInput = {
  type?: FinanceTransactionType;
  category?: string;
  amount?: number;
  transaction_date?: string;
  note?: string | null;
};

export type UpsertBudgetInput = {
  month_key: string;
  category: string;
  limit_amount: number;
  savings_target?: number | null;
};

export type CategoryBreakdownItem = {
  category: string;
  type: FinanceTransactionType;
  total: number;
  budgetLimit: number | null;
};

export type MonthlyFinanceSummary = {
  monthKey: string;
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  categoryBreakdown: CategoryBreakdownItem[];
};

export async function listTransactions(
  filters: ListTransactionsFilters = {}
): Promise<FinanceTransaction[]> {
  let query = supabase
    .from('finance_transactions')
    .select('*')
    .order('transaction_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (filters.monthKey) {
    const { startDate, endDate } = getMonthDateRange(filters.monthKey);
    query = query.gte('transaction_date', startDate).lte('transaction_date', endDate);
  }

  if (filters.type) {
    query = query.eq('type', filters.type);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(formatPlannerError('load transactions', error));
  }

  return data;
}

export async function createTransaction(
  input: CreateTransactionInput
): Promise<FinanceTransaction> {
  const userId = await requireAuthenticatedUserId();
  const category = input.category.trim();
  if (!category) {
    throw new Error('Transaction category is required.');
  }
  if (input.amount < 0) {
    throw new Error('Transaction amount cannot be negative.');
  }

  const { data, error } = await supabase
    .from('finance_transactions')
    .insert({
      user_id: userId,
      type: input.type,
      category,
      amount: input.amount,
      transaction_date: input.transaction_date,
      note: input.note ?? null,
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(formatPlannerError('create transaction', error));
  }

  return data;
}

export async function updateTransaction(
  id: string,
  updates: UpdateTransactionInput
): Promise<FinanceTransaction> {
  const payload: UpdateTransactionInput = { ...updates };
  if (typeof payload.category === 'string') {
    payload.category = payload.category.trim();
    if (!payload.category) {
      throw new Error('Transaction category cannot be empty.');
    }
  }
  if (typeof payload.amount === 'number' && payload.amount < 0) {
    throw new Error('Transaction amount cannot be negative.');
  }

  const { data, error } = await supabase
    .from('finance_transactions')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    throw new Error(formatPlannerError('update transaction', error));
  }

  return data;
}

export async function deleteTransaction(id: string): Promise<void> {
  const { error } = await supabase.from('finance_transactions').delete().eq('id', id);

  if (error) {
    throw new Error(formatPlannerError('delete transaction', error));
  }
}

export async function listBudgets(monthKey: string): Promise<Budget[]> {
  getMonthDateRange(monthKey);

  const { data, error } = await supabase
    .from('budgets')
    .select('*')
    .eq('month_key', monthKey)
    .order('category', { ascending: true });

  if (error) {
    throw new Error(formatPlannerError('load budgets', error));
  }

  return data;
}

export async function upsertBudget(input: UpsertBudgetInput): Promise<Budget> {
  const userId = await requireAuthenticatedUserId();
  getMonthDateRange(input.month_key);

  const category = input.category.trim();
  if (!category) {
    throw new Error('Budget category is required.');
  }
  if (input.limit_amount < 0) {
    throw new Error('Budget limit cannot be negative.');
  }

  const { data, error } = await supabase
    .from('budgets')
    .upsert(
      {
        user_id: userId,
        month_key: input.month_key,
        category,
        limit_amount: input.limit_amount,
        savings_target: input.savings_target ?? null,
      },
      { onConflict: 'user_id,month_key,category' }
    )
    .select('*')
    .single();

  if (error) {
    throw new Error(formatPlannerError('save budget', error));
  }

  return data;
}

export async function deleteBudget(id: string): Promise<void> {
  const { error } = await supabase.from('budgets').delete().eq('id', id);

  if (error) {
    throw new Error(formatPlannerError('delete budget', error));
  }
}

/**
 * Computes monthly income, expenses, net balance, and per-category breakdown for charts.
 */
export async function getMonthlyFinanceSummary(monthKey: string): Promise<MonthlyFinanceSummary> {
  const [transactions, budgets] = await Promise.all([
    listTransactions({ monthKey }),
    listBudgets(monthKey),
  ]);

  const budgetByCategory = new Map<string, number>();
  for (const budget of budgets) {
    budgetByCategory.set(budget.category.toLowerCase(), Number(budget.limit_amount));
  }

  let totalIncome = 0;
  let totalExpenses = 0;
  const breakdownMap = new Map<string, CategoryBreakdownItem>();

  for (const tx of transactions) {
    const amount = Number(tx.amount);
    if (tx.type === 'income') {
      totalIncome += amount;
    } else {
      totalExpenses += amount;
    }

    const key = `${tx.type}:${tx.category.toLowerCase()}`;
    const existing = breakdownMap.get(key);
    if (existing) {
      existing.total += amount;
    } else {
      breakdownMap.set(key, {
        category: tx.category,
        type: tx.type,
        total: amount,
        budgetLimit:
          tx.type === 'expense'
            ? (budgetByCategory.get(tx.category.toLowerCase()) ?? null)
            : null,
      });
    }
  }

  const categoryBreakdown = Array.from(breakdownMap.values()).sort((a, b) => b.total - a.total);

  return {
    monthKey,
    totalIncome,
    totalExpenses,
    netBalance: totalIncome - totalExpenses,
    categoryBreakdown,
  };
}
