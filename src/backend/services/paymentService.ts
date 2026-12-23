import QRCode from 'qrcode';
import { getNormalPlannerPriceInr, getPaymentConfig } from '../lib/paymentConfig.js';
import { supabase } from '../lib/supabase.js';
import type { Payment, PaymentStatus, Purchase } from '../types/database.js';
import { formatPlannerError, requireAuthenticatedUserId } from './planner/plannerHelpers.js';

export const NORMAL_PLANNER_PRODUCT_CODE = 'normal_planner';

export type BuildUpiPaymentLinkInput = {
  orderCode: string;
  amountInr?: number;
};

export type UpiPaymentLinkResult = {
  upiLink: string;
  upiId: string;
  payeeName: string;
  amountInr: number;
  orderCode: string;
  note: string;
};

export type UpiQrCodeResult = {
  qrDataUrl: string;
  upiLink: string;
  upiId: string;
  payeeName: string;
  amountInr: number;
  orderCode: string;
};

export type SubmitManualUpiPaymentInput = {
  payerUpiId: string;
  orderCode?: string;
};

export type MyPaymentStatusResult = {
  status: 'none' | PaymentStatus;
  hasPlannerAccess: boolean;
  purchase: Purchase | null;
  latestPayment: Payment | null;
};

const ORDER_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomSuffix(length: number): string {
  const bytes = new Uint8Array(length);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }

  let out = '';
  for (let i = 0; i < length; i += 1) {
    const byte = bytes[i] ?? 0;
    out += ORDER_CODE_ALPHABET[byte % ORDER_CODE_ALPHABET.length];
  }
  return out;
}

function validatePayerUpiId(payerUpiId: string): string {
  const trimmed = payerUpiId.trim();
  if (!trimmed) {
    throw new Error('Please enter your UPI ID.');
  }
  if (/\s/.test(trimmed)) {
    throw new Error('UPI ID must not contain spaces.');
  }

  const parts = trimmed.split('@');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    throw new Error('Please enter a valid UPI ID (for example, name@okaxis).');
  }

  return trimmed;
}

/**
 * Generates a readable unique order code in the format `PLN-YYYYMMDD-XXXX`.
 */
export function generateOrderCode(): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const day = String(now.getUTCDate()).padStart(2, '0');
  return `PLN-${year}${month}${day}-${randomSuffix(4)}`;
}

/**
 * Builds a standard `upi://pay` deep link for mobile UPI apps (GPay, PhonePe, Paytm).
 */
export function buildUpiPaymentLink({
  orderCode,
  amountInr,
}: BuildUpiPaymentLinkInput): UpiPaymentLinkResult {
  const config = getPaymentConfig();
  const resolvedAmount = amountInr ?? config.normalPlannerPriceInr;
  const trimmedOrderCode = orderCode.trim();

  if (!trimmedOrderCode) {
    throw new Error('Order code is required to build a UPI payment link.');
  }
  if (!Number.isFinite(resolvedAmount) || resolvedAmount <= 0) {
    throw new Error('Payment amount must be greater than zero.');
  }

  const note = `PLANNORA Normal Planner ${trimmedOrderCode}`;
  const formattedAmount = resolvedAmount.toFixed(2);

  const params = new URLSearchParams({
    pa: config.upiId,
    pn: config.payeeName,
    am: formattedAmount,
    cu: 'INR',
    tn: note,
  });

  // Use %20 instead of + so all Indian UPI apps decode spaces cleanly.
  const queryString = params.toString().replace(/\+/g, '%20');

  return {
    upiLink: `upi://pay?${queryString}`,
    upiId: config.upiId,
    payeeName: config.payeeName,
    amountInr: resolvedAmount,
    orderCode: trimmedOrderCode,
    note,
  };
}

/**
 * Generates a crisp scannable PNG data URL QR code for desktop/laptop users.
 */
export async function generateUpiQrCode(
  input: BuildUpiPaymentLinkInput
): Promise<UpiQrCodeResult> {
  const linkInfo = buildUpiPaymentLink(input);

  const qrDataUrl = await QRCode.toDataURL(linkInfo.upiLink, {
    width: 320,
    margin: 2,
    errorCorrectionLevel: 'M',
  });

  return {
    qrDataUrl,
    upiLink: linkInfo.upiLink,
    upiId: linkInfo.upiId,
    payeeName: linkInfo.payeeName,
    amountInr: linkInfo.amountInr,
    orderCode: linkInfo.orderCode,
  };
}

/**
 * Returns an existing `'active'` or `'locked'` Normal Planner purchase for the
 * authenticated user, or creates a new `'locked'` purchase if none exists.
 */
export async function getOrCreateNormalPlannerPurchase(): Promise<Purchase> {
  const userId = await requireAuthenticatedUserId();

  const { data: existingPurchases, error: lookupError } = await supabase
    .from('purchases')
    .select('*')
    .eq('user_id', userId)
    .eq('product_code', NORMAL_PLANNER_PRODUCT_CODE)
    .in('status', ['active', 'locked'])
    .order('created_at', { ascending: false });

  if (lookupError) {
    throw new Error(formatPlannerError('check purchase status', lookupError));
  }

  const activePurchase = existingPurchases.find((purchase) => purchase.status === 'active');
  if (activePurchase) {
    return activePurchase;
  }

  const lockedPurchase = existingPurchases.find((purchase) => purchase.status === 'locked');
  if (lockedPurchase) {
    return lockedPurchase;
  }

  const { data: created, error: createError } = await supabase
    .from('purchases')
    .insert({
      user_id: userId,
      product_code: NORMAL_PLANNER_PRODUCT_CODE,
      amount_inr: getNormalPlannerPriceInr(),
      status: 'locked',
    })
    .select('*')
    .single();

  if (createError) {
    throw new Error(formatPlannerError('create purchase record', createError));
  }

  return created;
}

/**
 * Submits a manual UPI payment proof for admin verification.
 * Blocks duplicate submissions when a `'pending'` or `'approved'` payment exists.
 * Rejected payments allow resubmission.
 */
export async function submitManualUpiPayment({
  payerUpiId,
  orderCode,
}: SubmitManualUpiPaymentInput): Promise<Payment> {
  const userId = await requireAuthenticatedUserId();
  const validatedUpiId = validatePayerUpiId(payerUpiId);

  const { data: existingPayments, error: paymentLookupError } = await supabase
    .from('payments')
    .select('*')
    .eq('user_id', userId)
    .in('status', ['pending', 'approved'])
    .order('created_at', { ascending: false });

  if (paymentLookupError) {
    throw new Error(formatPlannerError('check existing payments', paymentLookupError));
  }

  if (existingPayments.some((payment) => payment.status === 'approved')) {
    throw new Error('Your payment has already been approved and your planner is unlocked.');
  }

  if (existingPayments.some((payment) => payment.status === 'pending')) {
    throw new Error(
      'You already have a payment pending admin verification. Please wait for it to be reviewed.'
    );
  }

  const purchase = await getOrCreateNormalPlannerPurchase();
  if (purchase.status === 'active') {
    throw new Error('Your PLANNORA planner is already active.');
  }

  const resolvedOrderCode = orderCode?.trim() || generateOrderCode();
  const amountInr = purchase.amount_inr || getNormalPlannerPriceInr();

  const { data: createdPayment, error: insertError } = await supabase
    .from('payments')
    .insert({
      purchase_id: purchase.id,
      user_id: userId,
      order_code: resolvedOrderCode,
      amount_inr: amountInr,
      payer_upi_id: validatedUpiId,
      status: 'pending',
    })
    .select('*')
    .single();

  if (insertError) {
    throw new Error(formatPlannerError('submit payment verification', insertError));
  }

  return createdPayment;
}

/**
 * Fetches the authenticated user's latest Normal Planner purchase and payment status.
 */
export async function getMyPaymentStatus(): Promise<MyPaymentStatusResult> {
  const userId = await requireAuthenticatedUserId();

  const [purchaseResult, paymentResult] = await Promise.all([
    supabase
      .from('purchases')
      .select('*')
      .eq('user_id', userId)
      .eq('product_code', NORMAL_PLANNER_PRODUCT_CODE)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('payments')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (purchaseResult.error) {
    throw new Error(formatPlannerError('load purchase status', purchaseResult.error));
  }
  if (paymentResult.error) {
    throw new Error(formatPlannerError('load payment status', paymentResult.error));
  }

  const purchase = purchaseResult.data;
  const latestPayment = paymentResult.data;

  return {
    status: latestPayment ? latestPayment.status : 'none',
    hasPlannerAccess: purchase?.status === 'active',
    purchase,
    latestPayment,
  };
}
