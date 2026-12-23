import { supabase } from '../lib/supabase.js';
import type {
  PasswordResetRequest,
  Payment,
  PaymentStatus,
  Purchase,
  PurchaseStatus,
  ResetRequestStatus,
} from '../types/database.js';
import { formatPlannerError } from './planner/plannerHelpers.js';

export type AdminDashboardStats = {
  totalCustomers: number;
  activePlanners: number;
  pendingPayments: number;
  pendingResetRequests: number;
  totalRevenueInr: number;
};

export type AdminPaymentListItem = Payment & {
  profile: {
    full_name: string;
    phone: string;
  } | null;
  purchase: {
    status: PurchaseStatus;
    product_code: string;
  } | null;
};

export type ListPaymentsForAdminFilters = {
  status?: PaymentStatus;
};

export type ApprovePaymentResult = {
  payment: Payment;
  purchase: Purchase;
};

export type ListPasswordResetRequestsFilters = {
  status?: ResetRequestStatus;
};

export type CompletePasswordResetInput = {
  requestId: string;
  newPassword: string;
  adminNote?: string;
};

export type CompletePasswordResetResult = {
  success: boolean;
  message: string;
};

const MIN_PASSWORD_LENGTH = 6;

async function requireAdminUserId(): Promise<string> {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) {
    throw new Error(formatPlannerError('verify admin session', userError));
  }

  const userId = userData.user?.id;
  if (!userId) {
    throw new Error('You must be signed in as an admin.');
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle();

  if (profileError) {
    throw new Error(formatPlannerError('verify admin privileges', profileError));
  }

  if (profile?.role !== 'admin') {
    throw new Error('Admin access is required to perform this action.');
  }

  return userId;
}

/**
 * Fetches summary metrics for the PLANNORA admin dashboard.
 */
export async function getAdminDashboardStats(): Promise<AdminDashboardStats> {
  await requireAdminUserId();

  const [customersRes, activePlannersRes, pendingPaymentsRes, pendingResetsRes, approvedRevenueRes] =
    await Promise.all([
      supabase
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('role', 'customer'),
      supabase
        .from('purchases')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'active'),
      supabase
        .from('payments')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'pending'),
      supabase
        .from('password_reset_requests')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'pending'),
      supabase
        .from('payments')
        .select('amount_inr')
        .eq('status', 'approved'),
    ]);

  if (customersRes.error) {
    throw new Error(formatPlannerError('count customers', customersRes.error));
  }
  if (activePlannersRes.error) {
    throw new Error(formatPlannerError('count active planners', activePlannersRes.error));
  }
  if (pendingPaymentsRes.error) {
    throw new Error(formatPlannerError('count pending payments', pendingPaymentsRes.error));
  }
  if (pendingResetsRes.error) {
    throw new Error(formatPlannerError('count pending password reset requests', pendingResetsRes.error));
  }
  if (approvedRevenueRes.error) {
    throw new Error(formatPlannerError('calculate total revenue', approvedRevenueRes.error));
  }

  const totalRevenueInr = approvedRevenueRes.data.reduce(
    (sum, row) => sum + Number(row.amount_inr),
    0
  );

  return {
    totalCustomers: customersRes.count ?? 0,
    activePlanners: activePlannersRes.count ?? 0,
    pendingPayments: pendingPaymentsRes.count ?? 0,
    pendingResetRequests: pendingResetsRes.count ?? 0,
    totalRevenueInr,
  };
}

/**
 * Lists manual UPI payments joined with customer profile and purchase details.
 */
export async function listPaymentsForAdmin(
  filters: ListPaymentsForAdminFilters = {}
): Promise<AdminPaymentListItem[]> {
  await requireAdminUserId();

  let query = supabase
    .from('payments')
    .select(
      '*, profile:profiles!payments_user_id_fkey(full_name, phone), purchase:purchases!payments_purchase_id_fkey(status, product_code)'
    )
    .order('created_at', { ascending: false });

  if (filters.status) {
    query = query.eq('status', filters.status);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(formatPlannerError('load payments', error));
  }

  return data.map((row) => ({
    ...row,
    profile: row.profile ?? null,
    purchase: row.purchase ?? null,
  }));
}

/**
 * Approves a customer payment and unlocks the linked purchase.
 */
export async function approvePayment(
  paymentId: string,
  adminNote?: string
): Promise<ApprovePaymentResult> {
  const adminUserId = await requireAdminUserId();
  const trimmedPaymentId = paymentId.trim();
  if (!trimmedPaymentId) {
    throw new Error('Payment ID is required.');
  }

  const now = new Date().toISOString();
  const note = adminNote?.trim() || null;

  const { data: updatedPayment, error: paymentError } = await supabase
    .from('payments')
    .update({
      status: 'approved',
      verified_by: adminUserId,
      verified_at: now,
      admin_note: note,
    })
    .eq('id', trimmedPaymentId)
    .select('*')
    .single();

  if (paymentError) {
    throw new Error(formatPlannerError('approve payment', paymentError));
  }

  const { data: updatedPurchase, error: purchaseError } = await supabase
    .from('purchases')
    .update({
      status: 'active',
      approved_by: adminUserId,
      approved_at: now,
    })
    .eq('id', updatedPayment.purchase_id)
    .select('*')
    .single();

  if (purchaseError) {
    throw new Error(formatPlannerError('unlock linked purchase', purchaseError));
  }

  return {
    payment: updatedPayment,
    purchase: updatedPurchase,
  };
}

/**
 * Rejects a customer payment with a required reason while keeping the purchase `'locked'`.
 */
export async function rejectPayment(paymentId: string, adminNote: string): Promise<Payment> {
  const adminUserId = await requireAdminUserId();
  const trimmedPaymentId = paymentId.trim();
  const trimmedNote = adminNote.trim();

  if (!trimmedPaymentId) {
    throw new Error('Payment ID is required.');
  }
  if (!trimmedNote) {
    throw new Error('A rejection reason is required.');
  }

  const { data, error } = await supabase
    .from('payments')
    .update({
      status: 'rejected',
      verified_by: adminUserId,
      verified_at: new Date().toISOString(),
      admin_note: trimmedNote,
    })
    .eq('id', trimmedPaymentId)
    .select('*')
    .single();

  if (error) {
    throw new Error(formatPlannerError('reject payment', error));
  }

  return data;
}

/**
 * Lists customer password reset requests, optionally filtered by status.
 */
export async function listPasswordResetRequests(
  filters: ListPasswordResetRequestsFilters = {}
): Promise<PasswordResetRequest[]> {
  await requireAdminUserId();

  let query = supabase
    .from('password_reset_requests')
    .select('*')
    .order('created_at', { ascending: false });

  if (filters.status) {
    query = query.eq('status', filters.status);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(formatPlannerError('load password reset requests', error));
  }

  return data;
}

/**
 * Marks a password reset request as rejected.
 */
export async function rejectPasswordResetRequest(
  requestId: string,
  adminNote?: string
): Promise<PasswordResetRequest> {
  const adminUserId = await requireAdminUserId();
  const trimmedRequestId = requestId.trim();
  if (!trimmedRequestId) {
    throw new Error('Reset request ID is required.');
  }

  const { data, error } = await supabase
    .from('password_reset_requests')
    .update({
      status: 'rejected',
      reviewed_by: adminUserId,
      reviewed_at: new Date().toISOString(),
      admin_note: adminNote?.trim() || null,
    })
    .eq('id', trimmedRequestId)
    .select('*')
    .single();

  if (error) {
    throw new Error(formatPlannerError('reject password reset request', error));
  }

  return data;
}

/**
 * Completes a customer password reset by invoking the secure `admin-reset-password`
 * Supabase Edge Function.
 */
export async function completePasswordResetViaEdgeFunction({
  requestId,
  newPassword,
  adminNote,
}: CompletePasswordResetInput): Promise<CompletePasswordResetResult> {
  await requireAdminUserId();

  const trimmedRequestId = requestId.trim();
  if (!trimmedRequestId) {
    throw new Error('Reset request ID is required.');
  }
  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`New password must be at least ${MIN_PASSWORD_LENGTH} characters long.`);
  }

  const { data, error } = await supabase.functions.invoke<CompletePasswordResetResult>(
    'admin-reset-password',
    {
      body: {
        requestId: trimmedRequestId,
        newPassword,
        adminNote: adminNote?.trim() || undefined,
      },
    }
  );

  if (error) {
    throw new Error(error.message || 'Failed to complete password reset via Edge Function.');
  }

  if (!data || !data.success) {
    throw new Error(data?.message || 'Password reset did not complete successfully.');
  }

  return data;
}
