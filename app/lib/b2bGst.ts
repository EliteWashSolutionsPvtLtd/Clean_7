/**
 * B2B GST (customer GSTIN) helpers. GST details are NEVER part of the booking payload:
 * they are saved after the order exists, via POST /orders/:orderId/b2b-gst.
 */
export type B2bGstInput = { gstNumber: string; businessName?: string };

const INDIAN_GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export function validateB2bGstin(rawGstin: string): string | null {
  if (!INDIAN_GSTIN_REGEX.test(rawGstin.trim().toUpperCase())) {
    return "Please enter a valid 15-character Indian GSTIN (e.g. 29ABCDE1234F1Z5).";
  }
  return null;
}

export const toB2bGstInput = (gstNumber: string, businessName: string): B2bGstInput => ({
  gstNumber: gstNumber.trim().toUpperCase(),
  businessName: businessName.trim() || undefined,
});

// Kept in localStorage so a payment confirmed after a refresh still gets its GSTIN.
const KEY = "clean7_b2b_gst";

/** Pass null for a normal (B2C) checkout: it removes any leftover details. */
export function saveB2bGstDraft(userId: string | undefined, gst: B2bGstInput | null) {
  try {
    if (gst) localStorage.setItem(KEY, JSON.stringify({ userId, gst }));
    else localStorage.removeItem(KEY);
  } catch {}
}

export function loadB2bGstDraft(userId: string | undefined): B2bGstInput | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as { userId?: string; gst: B2bGstInput };
    return saved.userId === userId ? saved.gst : null;
  } catch {
    return null;
  }
}
