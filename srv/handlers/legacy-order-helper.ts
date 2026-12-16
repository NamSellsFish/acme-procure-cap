/**
 * Legacy PO threshold helper prior to refactoring into srv/lib/approval-validator.ts.
 */
export function isWithinAutoApprovalLimit(totalAmount: number): boolean {
  return totalAmount <= 10000;
}
