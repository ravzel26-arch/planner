import type { Session, User } from '@supabase/supabase-js';
import { normalizePhone, phoneToInternalEmail } from '../lib/phoneAuth.js';
import { supabase } from '../lib/supabase.js';
import type { Payment, Profile, Purchase } from '../types/database.js';

export interface RegisterCustomerInput {
  fullName: string;
  phone: string;
  password: string;
}

export interface RegisterCustomerResult {
  user: User;
  session: Session;
  profile: Profile;
}

export interface LoginCustomerInput {
  phone: string;
  password: string;
}

export interface SessionWithAccess {
  user: User | null;
  profile: Profile | null;
  hasPlannerAccess: boolean;
  isAdmin: boolean;
  latestPurchase: Purchase | null;
  latestPayment: Payment | null;
}

export interface AuthenticatedSessionWithAccess extends SessionWithAccess {
  user: User;
}

export interface PasswordResetRequestResult {
  success: true;
  message: string;
}

const DUPLICATE_PHONE_MESSAGE = 'An account with this phone number already exists.';
const MIN_PASSWORD_LENGTH = 6;

function isDuplicateAuthError(error: { message?: string; code?: string }): boolean {
  const message = (error.message ?? '').toLowerCase();
  const code = (error.code ?? '').toLowerCase();

  return (
    code === 'user_already_exists' ||
    code === 'email_exists' ||
    message.includes('already registered') ||
    message.includes('already exists') ||
    message.includes('duplicate')
  );
}

async function loadUserAccess(user: User): Promise<AuthenticatedSessionWithAccess> {
  const [profileResult, purchaseResult, paymentResult] = await Promise.all([
    supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle(),
    supabase
      .from('purchases')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('payments')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (profileResult.error) {
    throw new Error(`Failed to load user profile: ${profileResult.error.message}`);
  }
  if (purchaseResult.error) {
    throw new Error(`Failed to load purchase status: ${purchaseResult.error.message}`);
  }
  if (paymentResult.error) {
    throw new Error(`Failed to load payment status: ${paymentResult.error.message}`);
  }

  const profile = profileResult.data;
  const latestPurchase = purchaseResult.data;
  const latestPayment = paymentResult.data;

  return {
    user,
    profile,
    hasPlannerAccess: latestPurchase?.status === 'active',
    isAdmin: profile?.role === 'admin',
    latestPurchase,
    latestPayment,
  };
}

/**
 * Registers a new customer using phone + password (no OTP, no email verification).
 */
export async function registerCustomer({
  fullName,
  phone,
  password,
}: RegisterCustomerInput): Promise<RegisterCustomerResult> {
  const trimmedName = fullName.trim();
  if (!trimmedName) {
    throw new Error('Full name is required.');
  }

  const normalizedPhone = normalizePhone(phone);

  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`);
  }

  const internalEmail = phoneToInternalEmail(normalizedPhone);

  const { data, error } = await supabase.auth.signUp({
    email: internalEmail,
    password,
    options: {
      data: {
        full_name: trimmedName,
        phone: normalizedPhone,
      },
    },
  });

  if (error) {
    if (isDuplicateAuthError(error)) {
      throw new Error(DUPLICATE_PHONE_MESSAGE);
    }
    throw new Error(error.message || 'Unable to create account. Please try again.');
  }

  const user = data.user;
  if (!user) {
    throw new Error('Account creation failed. Please try again.');
  }

  // Supabase returns an empty identities array for duplicate sign-ups when email confirmation is on.
  if (Array.isArray(user.identities) && user.identities.length === 0) {
    throw new Error(DUPLICATE_PHONE_MESSAGE);
  }

  if (!data.session) {
    throw new Error(
      'Registration succeeded, but no active session was created. Disable "Confirm email" in Supabase Auth settings to allow instant phone + password sign-up.'
    );
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .insert({
      id: user.id,
      full_name: trimmedName,
      phone: normalizedPhone,
      role: 'customer',
    })
    .select('*')
    .single();

  if (profileError) {
    if (profileError.code === '23505') {
      throw new Error(DUPLICATE_PHONE_MESSAGE);
    }
    throw new Error(`Failed to create customer profile: ${profileError.message}`);
  }

  return {
    user,
    session: data.session,
    profile,
  };
}

/**
 * Logs in an existing customer using phone + password and returns access status.
 */
export async function loginCustomer({
  phone,
  password,
}: LoginCustomerInput): Promise<AuthenticatedSessionWithAccess> {
  const normalizedPhone = normalizePhone(phone);

  if (!password) {
    throw new Error('Password is required.');
  }

  const internalEmail = phoneToInternalEmail(normalizedPhone);

  const { data, error } = await supabase.auth.signInWithPassword({
    email: internalEmail,
    password,
  });

  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes('invalid login credentials') || msg.includes('invalid credentials')) {
      throw new Error('Invalid phone number or password.');
    }
    throw new Error(error.message || 'Unable to sign in. Please try again.');
  }

  if (!data.user) {
    throw new Error('Unable to sign in. Please try again.');
  }

  return loadUserAccess(data.user);
}

/**
 * Signs out the current Supabase session.
 */
export async function logoutCustomer(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(error.message || 'Unable to sign out. Please try again.');
  }
}

/**
 * Returns the current authenticated session along with profile, latest purchase,
 * latest payment, and derived planner entitlement flags.
 */
export async function getCurrentSessionWithAccess(): Promise<SessionWithAccess> {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    throw new Error(error.message || 'Unable to check current session.');
  }

  const user = data.session?.user;
  if (!user) {
    return {
      user: null,
      profile: null,
      hasPlannerAccess: false,
      isAdmin: false,
      latestPurchase: null,
      latestPayment: null,
    };
  }

  return loadUserAccess(user);
}

/**
 * Submits a pending password reset request for admin review.
 * Never reveals whether the phone number exists in the system.
 */
export async function submitPasswordResetRequest(phone: string): Promise<PasswordResetRequestResult> {
  const normalizedPhone = normalizePhone(phone);

  const { error } = await supabase.from('password_reset_requests').insert({
    phone: normalizedPhone,
    status: 'pending',
  });

  if (error) {
    throw new Error('Unable to submit password reset request right now. Please try again later.');
  }

  return {
    success: true,
    message:
      'If an account matches this phone number, a password reset request has been submitted for admin review.',
  };
}
