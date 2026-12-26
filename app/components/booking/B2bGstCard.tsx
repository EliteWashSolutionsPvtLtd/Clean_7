"use client";

import { useState } from "react";
import { FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";

import B2bGstFields from "@/app/components/booking/B2bGstFields";
import { toB2bGstInput, validateB2bGstin } from "@/app/lib/b2bGst";
import { useGetB2bGstQuery, useSaveB2bGstMutation } from "@/redux/api/b2bGstApi";
import { useAppSelector } from "@/redux/hooks";
import { BASE_URL, orderPath } from "@/lib/constants";

/** Order details: view / add / edit the customer GSTIN and download the B2B tax invoice. */
export default function B2bGstCard({
  orderId,
  orderNumber,
  invoiceReady,
  cancelled,
}: {
  orderId: string;
  orderNumber?: string;
  invoiceReady: boolean;
  cancelled: boolean;
}) {
  const token = useAppSelector((s) => s.auth.token);
  const { data, isLoading, isError } = useGetB2bGstQuery(orderId);
  const [save, { isLoading: saving }] = useSaveB2bGstMutation();
  const [editing, setEditing] = useState(false);
  const [gstNumber, setGstNumber] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [downloading, setDownloading] = useState(false);
  const gst = data?.data;

  if (isLoading || isError || (!gst && cancelled)) return null;

  function startEdit() {
    setGstNumber(gst?.gstNumber ?? "");
    setBusinessName(gst?.businessName ?? "");
    setEditing(true);
  }

  async function submit() {
    const problem = validateB2bGstin(gstNumber);
    if (problem) return toast.error(problem);
    try {
      await save({ orderId, ...toB2bGstInput(gstNumber, businessName) }).unwrap();
      setEditing(false);
      toast.success("GST details saved.");
    } catch {
      /* base query already toasted the reason */
    }
  }

  // The PDF needs the Authorization header, so it is fetched and saved as a file.
  async function download() {
    setDownloading(true);
    try {
      // same proxy rule as redux/api/apiSlice.ts
      const base =
        process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_API_PROXY === "true"
          ? "/backend"
          : BASE_URL;
      const res = await fetch(`${base}${orderPath(orderId)}/b2b-invoice/pdf`, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: "include",
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { message?: string } | null;
        throw new Error(body?.message);
      }
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = `B2B-Invoice-${orderNumber || orderId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      toast.error((e as Error).message || "Couldn't download the B2B invoice. Please try again.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-[17px] font-semibold">B2B Tax Invoice (GST)</h3>
        {!editing && !cancelled && (
          <button type="button" onClick={startEdit} className="text-[13px] text-[var(--gold)] underline">
            {gst ? "Edit" : "Add GST"}
          </button>
        )}
      </div>

      {editing ? (
        <>
          <B2bGstFields
            gstNumber={gstNumber}
            businessName={businessName}
            onGstNumber={setGstNumber}
            onBusinessName={setBusinessName}
          />
          <div className="mt-3 flex gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => void submit()}
              className="rounded-xl bg-[var(--gold)] px-5 py-2.5 text-[14px] font-semibold text-white disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save"}
            </button>
            <button type="button" onClick={() => setEditing(false)} className="text-[14px] text-[var(--ink-soft)]">
              Cancel
            </button>
          </div>
        </>
      ) : gst ? (
        <>
          {gst.businessName && <p className="text-[14px]">{gst.businessName}</p>}
          <p className="text-[14px] text-[var(--ink-soft)]">GSTIN: {gst.gstNumber}</p>
          {invoiceReady ? (
            <button
              type="button"
              disabled={downloading}
              onClick={() => void download()}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-[var(--gold)] px-6 py-3 text-[15px] font-semibold text-[var(--gold)] disabled:opacity-50"
            >
              {downloading ? <Loader2 size={18} className="animate-spin" /> : <FileText size={18} />}
              Download B2B Invoice
            </button>
          ) : (
            <p className="mt-2 text-[13px] text-[var(--ink-soft)]">
              The B2B invoice will be available after payment is completed.
            </p>
          )}
        </>
      ) : (
        <p className="text-[14px] text-[var(--ink-soft)]">No GST details on this order.</p>
      )}
    </section>
  );
}
