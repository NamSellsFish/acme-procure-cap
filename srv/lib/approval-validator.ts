export const MAX_AUTO_APPROVE_EUR = 10000;

export interface ValidationResult {
  allowed: boolean;
  reason?: string;
}

/**
 * Validates whether a purchase order total amount falls within the configured auto-approval ceiling.
 */
export function validateApprovalThreshold(
  totalAmount: number,
  currency: string,
  maxCeiling: number = MAX_AUTO_APPROVE_EUR
): ValidationResult {
  if (!Number.isFinite(totalAmount) || totalAmount < 0) {
    return {
      allowed: false,
      reason: "Order total amount must be a non-negative finite number."
    };
  }

  if (currency !== "EUR") {
    return {
      allowed: false,
      reason: `Unsupported currency '${currency}' for auto-approval; expected EUR.`
    };
  }

  if (totalAmount > maxCeiling) {
    return {
      allowed: false,
      reason: `Order amount ${totalAmount} EUR exceeds auto-approval ceiling of ${maxCeiling} EUR.`
    };
  }

  return { allowed: true };
}
