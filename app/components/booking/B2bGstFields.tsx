"use client";

import { validateB2bGstin } from "@/app/lib/b2bGst";

const input =
  "w-full rounded-xl border border-[var(--line)] bg-white p-3 text-[14px] text-black outline-none focus:border-[var(--gold)]";

export default function B2bGstFields({
  gstNumber,
  businessName,
  onGstNumber,
  onBusinessName,
}: {
  gstNumber: string;
  businessName: string;
  onGstNumber: (v: string) => void;
  onBusinessName: (v: string) => void;
}) {
  // don't complain while the user is still typing
  const error = gstNumber.length === 15 ? validateB2bGstin(gstNumber) : null;
  return (
    <div className="space-y-3">
      <label className="block text-[13px] font-medium">
        GSTIN *
        <input
          value={gstNumber}
          onChange={(e) => onGstNumber(e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 15))}
          placeholder="29ABCDE1234F1Z5"
          autoCapitalize="characters"
          spellCheck={false}
          aria-invalid={!!error}
          className={`${input} mt-1 uppercase`}
        />
      </label>
      {error && <p className="text-[13px] text-red-400">{error}</p>}
      <label className="block text-[13px] font-medium">
        Business name (optional)
        <input
          value={businessName}
          onChange={(e) => onBusinessName(e.target.value)}
          placeholder="Acme Hospitality Pvt Ltd"
          className={`${input} mt-1`}
        />
      </label>
    </div>
  );
}
