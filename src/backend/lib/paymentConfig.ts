type EnvRecord = Record<string, string | undefined>;

const DEFAULT_PAYEE_NAME = 'PLANNORA';
const DEFAULT_NORMAL_PLANNER_PRICE_INR = 150;

export type PaymentConfig = {
  upiId: string;
  payeeName: string;
  normalPlannerPriceInr: number;
};

function readEnv(key: string): string | undefined {
  const metaEnv = (import.meta as ImportMeta & { env?: EnvRecord }).env;
  if (metaEnv && typeof metaEnv[key] === 'string' && metaEnv[key].trim().length > 0) {
    return metaEnv[key].trim();
  }

  if (
    typeof process !== 'undefined' &&
    process.env &&
    typeof process.env[key] === 'string' &&
    process.env[key].trim().length > 0
  ) {
    return process.env[key].trim();
  }

  return undefined;
}

/**
 * Reads the configured Normal Planner price in INR (falls back to 150).
 */
export function getNormalPlannerPriceInr(): number {
  const raw = readEnv('VITE_NORMAL_PLANNER_PRICE_INR');
  if (!raw) {
    return DEFAULT_NORMAL_PLANNER_PRICE_INR;
  }

  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_NORMAL_PLANNER_PRICE_INR;
  }

  return Math.round(parsed);
}

/**
 * Reads manual UPI payment configuration from environment variables.
 * Throws a clear error if `VITE_PLANNORA_UPI_ID` is not configured.
 */
export function getPaymentConfig(): PaymentConfig {
  const upiId = readEnv('VITE_PLANNORA_UPI_ID');
  if (!upiId) {
    throw new Error(
      'Missing required environment variable "VITE_PLANNORA_UPI_ID". ' +
        'Set your merchant UPI ID in backend/.env before generating payment links or QR codes.'
    );
  }

  const payeeName = readEnv('VITE_PLANNORA_UPI_NAME') ?? DEFAULT_PAYEE_NAME;

  return {
    upiId,
    payeeName,
    normalPlannerPriceInr: getNormalPlannerPriceInr(),
  };
}
