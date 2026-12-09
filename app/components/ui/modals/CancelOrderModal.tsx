"use client";

import { TriangleAlert } from "lucide-react";

import Modal, { secondaryBtnClass } from "@/app/components/ui/modals/Modal";

// Same styling as the danger button in DeleteAccountModal (text-[#fff]: --white is not defined)
const dangerBtnClass =
  "w-full rounded-full bg-red-400 px-8 py-3.5 text-[16px] font-semibold text-[#fff] shadow-lg shadow-red-400/30 transition-colors hover:bg-red-500 active:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50";

/**
 * "Cancel this order?" confirmation (replaces the browser confirm() alert).
 * The parent owns the request: it calls the cancel API in `onConfirm`, and
 * passes `loading` while it runs. Close the modal from the parent on success.
 */
export default function CancelOrderModal({
  orderNumber,
  loading,
  onConfirm,
  onClose,
}: {
  orderNumber?: string;
  loading: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal
      open
      onClose={onClose}
      title="Cancel order"
      size="sm"
      closeOnBackdrop={!loading}
    >
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-2xl border border-red-600/25 bg-red-600/10 p-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-600/15">
            <TriangleAlert size={18} className="text-red-600" />
          </span>
          <div className="text-[14px] leading-snug text-[var(--ink)]">
            <p className="font-semibold text-red-600">
              Are you sure you want to cancel this order?
            </p>
            <p className="mt-0.5 text-[var(--ink-soft)]">
              {orderNumber ? `Order ${orderNumber} ` : "This order "}
              will be cancelled and this can&apos;t be undone.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={dangerBtnClass}
          >
            {loading ? "Cancelling…" : "Yes, cancel order"}
          </button>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className={secondaryBtnClass}
          >
            Keep order
          </button>
        </div>
      </div>
    </Modal>
  );
}