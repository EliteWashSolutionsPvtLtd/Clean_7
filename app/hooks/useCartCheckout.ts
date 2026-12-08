"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  newCartIdempotencyKey,
  useCheckoutCartCodMutation,
  useConfirmCartRazorpayMutation,
  useInitiateCartRazorpayMutation,
  type CartOrderResult,
  type CheckoutBody,
} from "@/redux/api/cartApi";
import { useRazorpay, type RazorpaySuccess } from "@/app/hooks/useRazorpay";
import {
  clearPendingPayment,
  loadPendingPayment,
  savePendingPayment,
  type PendingPayment,
} from "@/app/lib/pendingPayment";

export type CartCheckoutStatus =
  | "idle"
  | "starting" // POST /cart/checkout/razorpay/initiate  (or /cod)
  | "paying" // Razorpay popup open
  | "confirming" // POST /cart/checkout/razorpay/confirm
  | "unconfirmed"; // paid, but the server hasn't confirmed yet → keep retrying

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Every order of this checkout, read by /order-success. */
const rememberOrders = (ids: (string | undefined)[]) => {
  try {
    sessionStorage.setItem(
      "clean7_order_success_ids",
      JSON.stringify(ids.filter(Boolean)),
    );
  } catch {
    /* storage blocked: the page falls back to the single order id */
  }
};

/** Pulls order id / number out of a cart-checkout result (shape is read defensively). */
function readOrders(d: CartOrderResult | undefined) {
  const ids = (d?.orders ?? []).map((o) => o.id).filter(Boolean);
  const id = ids[0] ?? d?.order?.id ?? d?.id;
  const number = d?.groupNumber ?? d?.orders?.[0]?.orderNumber ?? d?.order?.orderNumber ?? d?.orderNumber;
  const all = ids.length ? ids : id ? [id] : [];
  return { id, number, all };
}

/**
 * Cart checkout (Persistent Cart Module), login required.
 *
 *   Razorpay: initiate (Idempotency-Key) → popup → confirm → cart CONVERTED
 *             cancel / failure → the cart stays intact; retrying reuses the
 *             pending checkout group (no duplicate orders)
 *   COD:      POST /cart/checkout/cod (Idempotency-Key) → 201 converts the cart
 *             400 (total above COD_MAX_AMOUNT) → cart intact, offer online payment
 *
 * The payment ids are saved before confirm, so a refresh / closed tab can't
 * lose a paid-but-unconfirmed order (confirm retries with the SAME key).
 */
export function useCartCheckout(opts: {
  onConfirmed: (orderId: string, orderNumber?: string, multi?: boolean) => void;
  /** COD refused (e.g. above COD_MAX_AMOUNT) → let the page switch to online payment */
  onCodRefused?: () => void;
}) {
  const [status, setStatus] = useState<CartCheckoutStatus>("idle");
  const [initiate] = useInitiateCartRazorpayMutation();
  const [confirm] = useConfirmCartRazorpayMutation();
  const [cod] = useCheckoutCartCodMutation();
  const { openCheckout } = useRazorpay();

  const cb = useRef(opts);
  useEffect(() => {
    cb.current = opts;
  });

  const confirming = useRef(false);

  const runConfirm = useCallback(
    async (p: PendingPayment): Promise<boolean> => {
      if (confirming.current) return false;
      if (!p.razorpayOrderId || !p.razorpayPaymentId || !p.razorpaySignature) return false;
      confirming.current = true;
      setStatus("confirming");
      try {
        for (let attempt = 0; attempt < 4; attempt++) {
          try {
            const res = await confirm({
              pendingOrderToken: p.pendingOrderToken,
              razorpayOrderId: p.razorpayOrderId,
              razorpayPaymentId: p.razorpayPaymentId,
              razorpaySignature: p.razorpaySignature,
              idempotencyKey: p.confirmKey,
            }).unwrap();
            const { id, number, all } = readOrders(res.data);
            const orderId = id ?? p.fallbackOrderId;
            rememberOrders(all.length ? all : [orderId]);
            clearPendingPayment();
            setStatus("idle");
            if (orderId) cb.current.onConfirmed(orderId, number ?? p.orderNumber, all.length > 1);
            else toast.success("Payment confirmed. Check My Orders.");
            return true;
          } catch (e) {
            const st = (e as { status?: unknown }).status;
            const transient = typeof st !== "number" || st >= 500 || st === 408;
            if (!transient) break; // 4xx → retrying the same call won't help
            await sleep(1500 * (attempt + 1));
          }
        }
        setStatus("unconfirmed");
        toast.error(
          "Your payment went through but we couldn't confirm the order yet. Please don't pay again - we'll keep trying.",
          { duration: 10000 },
        );
        return false;
      } finally {
        confirming.current = false;
      }
    },
    [confirm],
  );

  /** Call on page load: finishes a payment that was paid but not confirmed. */
  const recover = useCallback(async () => {
    const p = loadPendingPayment();
    // only cart checkouts confirm through /cart/checkout/razorpay/confirm
    if (!p || !p.cart) return;
    if (p.stage === "paid") {
      await runConfirm(p);
    } else if (Date.now() - p.savedAt > 30 * 60 * 1000) {
      clearPendingPayment(); // abandoned checkout, nothing was paid
    }
  }, [runConfirm]);

  /** Pay online (Razorpay). */
  const payOnline = useCallback(
    async (
      body: CheckoutBody,
      prefill?: { name?: string; email?: string; contact?: string },
    ) => {
      if (status !== "idle") return;
      setStatus("starting");

      let init;
      try {
        // one key per attempt; errors are already toasted by the shared base query
        init = (
          await initiate({ ...body, idempotencyKey: newCartIdempotencyKey() }).unwrap()
        ).data;
      } catch {
        setStatus("idle");
        return;
      }
      if (!init?.pendingOrderToken || !init.checkout) {
        setStatus("idle");
        toast.error("Payment could not be started. Please try again.");
        return;
      }

      const { checkout, pendingOrderToken } = init;
      const pending: PendingPayment = {
        stage: "initiated",
        pendingOrderToken,
        confirmKey: newCartIdempotencyKey(),
        cart: true,
        savedAt: Date.now(),
      };
      savePendingPayment(pending);
      setStatus("paying");

      await openCheckout({
        key: checkout.key,
        razorpayOrderId: checkout.orderId,
        amount: checkout.amount,
        currency: checkout.currency,
        description: "Clean7 booking",
        prefill,
        onSuccess: (r: RazorpaySuccess) => {
          const paid: PendingPayment = {
            ...pending,
            stage: "paid",
            razorpayOrderId: r.razorpay_order_id,
            razorpayPaymentId: r.razorpay_payment_id,
            razorpaySignature: r.razorpay_signature,
          };
          if (!paid.razorpayOrderId || !paid.razorpayPaymentId || !paid.razorpaySignature) {
            setStatus("idle");
            toast.error("Payment details were incomplete. If you were charged, please contact support.");
            return;
          }
          savePendingPayment(paid); // persist BEFORE confirming
          void runConfirm(paid);
        },
        onFailure: (message) => toast.error(message),
        onDismiss: () => {
          clearPendingPayment();
          setStatus("idle");
          // the cart is untouched; trying again reuses the pending checkout group
          toast("Payment cancelled. Your cart is still saved.");
        },
      });
    },
    [initiate, openCheckout, runConfirm, status],
  );

  /** Cash on delivery. */
  const payCod = useCallback(
    async (body: CheckoutBody) => {
      if (status !== "idle") return;
      setStatus("starting");
      try {
        const res = await cod({ ...body, idempotencyKey: newCartIdempotencyKey() }).unwrap();
        const { id, number, all } = readOrders(res.data);
        rememberOrders(all.length ? all : [id]);
        setStatus("idle");
        if (id) cb.current.onConfirmed(id, number, all.length > 1);
        else toast.success("Order placed. Check My Orders.");
      } catch (e) {
        setStatus("idle");
        // 400: cart total above COD_MAX_AMOUNT → the cart stays intact, pay online instead
        if ((e as { status?: unknown }).status === 400) cb.current.onCodRefused?.();
      }
    },
    [cod, status],
  );

  return { payOnline, payCod, recover, status, busy: status !== "idle" };
}
