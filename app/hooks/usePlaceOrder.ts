"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  confirmedOrderId,
  useConfirmBulkRazorpayOrderMutation,
  useConfirmRazorpayOrderMutation,
  useCreateBulkCodOrderMutation,
  useCreateOrderMutation,
  useInitiateBulkRazorpayOrderMutation,
  useInitiateRazorpayOrderMutation,
  type BookingBody,
  type RazorpayInitiateData,
} from "@/redux/api/orderApi";
import { useClearCartMutation } from "@/redux/api/cartApi";
import { useRazorpay, type RazorpaySuccess } from "@/app/hooks/useRazorpay";
import { newIdempotencyKey } from "@/app/lib/booking";
import {
  clearPendingPayment,
  loadPendingPayment,
  savePendingPayment,
  type PendingPayment,
} from "@/app/lib/pendingPayment";

export type PlaceOrderStatus =
  | "idle"
  | "starting" // POST /orders/razorpay/initiate
  | "paying" // Razorpay popup open
  | "confirming" // POST /orders/razorpay/confirm
  | "unconfirmed"; // paid, but server hasn't confirmed yet → keep retrying

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Every order of this checkout, read by /order-success to show all of them + the combined total. */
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

/**
 * Booking → pay flow, same as the mobile app:
 *   initiate (gets pendingOrderToken + Razorpay checkout)
 *   → Razorpay popup → confirm (token + payment ids) → order exists.
 *
 * Differences from the app: the payment ids are saved before confirm, so a
 * refresh / closed tab / timeout can't lose a paid-but-unconfirmed order;
 * confirm is retried with the SAME idempotency key (safe to repeat).
 */
export function usePlaceOrder(opts: {
  onConfirmed: (orderId: string, orderNumber?: string) => void;
  /** COD refused by the server (e.g. above the COD limit) → let the page switch to online payment */
  onCodRefused?: () => void;
}) {
  const [status, setStatus] = useState<PlaceOrderStatus>("idle");
  const [initiate] = useInitiateRazorpayOrderMutation();
  const [confirm] = useConfirmRazorpayOrderMutation();
  const [initiateBulk] = useInitiateBulkRazorpayOrderMutation();
  const [confirmBulk] = useConfirmBulkRazorpayOrderMutation();
  const [createOrder] = useCreateOrderMutation();
  const [createBulkCod] = useCreateBulkCodOrderMutation();
  const [clearCart] = useClearCartMutation();
  const { openCheckout } = useRazorpay();
  // Same idempotency-key rule as the mobile app: a retry of the SAME checkout
  // (same method + same payload) re-uses its key, so a timeout/double click can't create
  // two orders; a changed cart / address / date gets a new key.
  const checkoutKey = useRef<{ fingerprint: string; key: string } | null>(null);
  const keyFor = useCallback((method: string, request: unknown) => {
    const fingerprint = JSON.stringify({ method, request });
    if (checkoutKey.current?.fingerprint !== fingerprint) {
      checkoutKey.current = { fingerprint, key: newIdempotencyKey() };
    }
    return checkoutKey.current.key;
  }, []);
  const onConfirmed = useRef(opts.onConfirmed);
  const onCodRefused = useRef(opts.onCodRefused);
  useEffect(() => {
    onConfirmed.current = opts.onConfirmed;
    onCodRefused.current = opts.onCodRefused;
  });
  // Orders created from explicit bookings do not convert the server cart, so empty it
  // once the order exists. A failed clean-up must never hide a placed order.
  const emptyCart = useCallback(async () => {
    checkoutKey.current = null; // checkout finished → next checkout gets a fresh key
    try {
      await clearCart().unwrap();
    } catch {
      /* ignore */
    }
  }, [clearCart]);
  const confirming = useRef(false);

  const runConfirm = useCallback(
    async (p: PendingPayment): Promise<boolean> => {
      if (confirming.current) return false;
      if (!p.razorpayOrderId || !p.razorpayPaymentId || !p.razorpaySignature) {
        return false;
      }
      confirming.current = true;
      setStatus("confirming");
      try {
        // Retry transient failures (timeout / 5xx / offline) - same key each time.
        for (let attempt = 0; attempt < 4; attempt++) {
          try {
            const args = {
              pendingOrderToken: p.pendingOrderToken,
              razorpayOrderId: p.razorpayOrderId,
              razorpayPaymentId: p.razorpayPaymentId,
              razorpaySignature: p.razorpaySignature,
              idempotencyKey: p.confirmKey,
            };
            let id: string | undefined;
            let number: string | undefined;
            if (p.bulk) {
              const res = await confirmBulk(args).unwrap();
              id = res.data?.orders?.[0]?.id || p.fallbackOrderId;
              rememberOrders(res.data?.orders?.map((o) => o.id) ?? []);
              number = res.data?.groupNumber || res.data?.orders?.[0]?.orderNumber || p.orderNumber;
            } else {
              const res = await confirm(args).unwrap();
              id = confirmedOrderId(res.data, p.fallbackOrderId);
              rememberOrders([id]);
              number = res.data?.orderNumber || res.data?.order?.orderNumber || p.orderNumber;
            }
            clearPendingPayment();
            await emptyCart();
            setStatus("idle");
            if (id) {
              onConfirmed.current(id, number);
            } else {
              toast.success("Payment confirmed. Check My Orders.");
            }
            return true;
          } catch (e) {
            const status = (e as { status?: unknown }).status;
            const transient =
              typeof status !== "number" || status >= 500 || status === 408;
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
    [confirm, confirmBulk, emptyCart],
  );

  /** Call on page load: finishes a payment that was paid but not confirmed. */
  const recover = useCallback(async () => {
    const p = loadPendingPayment();
    // cart checkouts (p.cart) are finished by useCartCheckout via /cart/checkout/razorpay/confirm
    if (!p || p.cart) return;
    if (p.stage === "paid") {
      await runConfirm(p);
    } else if (Date.now() - p.savedAt > 30 * 60 * 1000) {
      clearPendingPayment(); // abandoned checkout, nothing was paid
    }
  }, [runConfirm]);

  /** Opens Razorpay for an initiated (single or bulk) order. */
  const launch = useCallback(
    async (
      init: Partial<RazorpayInitiateData> | undefined,
      bulk: boolean,
      prefill?: { name?: string; email?: string; contact?: string },
    ) => {
      if (!init?.pendingOrderToken || !init.checkout) {
        setStatus("idle");
        toast.error("Payment could not be started. Please try again.");
        return;
      }

      const { checkout, pendingOrderToken } = init;
      const pending: PendingPayment = {
        stage: "initiated",
        pendingOrderToken,
        fallbackOrderId: init.orderId,
        orderNumber: checkout.orderNumber,
        confirmKey: newIdempotencyKey(),
        bulk,
        savedAt: Date.now(),
      };
      savePendingPayment(pending);
      setStatus("paying");

      await openCheckout({
        key: checkout.key,
        razorpayOrderId: checkout.orderId,
        amount: checkout.amount,
        currency: checkout.currency,
        description: `Order ${checkout.orderNumber}`,
        prefill,
        onSuccess: (r: RazorpaySuccess) => {
          const paid: PendingPayment = {
            ...pending,
            stage: "paid",
            razorpayOrderId: r.razorpay_order_id,
            razorpayPaymentId: r.razorpay_payment_id,
            razorpaySignature: r.razorpay_signature,
          };
          if (
            !paid.razorpayOrderId ||
            !paid.razorpayPaymentId ||
            !paid.razorpaySignature
          ) {
            setStatus("idle");
            toast.error(
              "Payment details were incomplete. If you were charged, please contact support.",
            );
            return;
          }
          savePendingPayment(paid); // persist BEFORE confirming
          void runConfirm(paid);
        },
        onFailure: (message) => toast.error(message),
        onDismiss: () => {
          clearPendingPayment();
          setStatus("idle");
          toast("Payment cancelled. Your booking was not placed.");
        },
      });
    },
    [openCheckout, runConfirm],
  );

  const placeOrder = useCallback(
    async (
      body: BookingBody,
      prefill?: { name?: string; email?: string; contact?: string },
    ) => {
      if (status !== "idle") return;
      setStatus("starting");

      let init;
      try {
        // Errors are already toasted by the shared base query.
        init = (
          await initiate({
            ...body,
            idempotencyKey: keyFor("RAZORPAY", body),
          }).unwrap()
        ).data;
      } catch {
        setStatus("idle");
        return;
      }
      await launch(init, false, prefill);
    },
    [initiate, keyFor, launch, status],
  );

  /** Several bookings (different services) paid with ONE payment. */
  const placeBulkOrder = useCallback(
    async (
      bookings: BookingBody[],
      prefill?: { name?: string; email?: string; contact?: string },
    ) => {
      if (status !== "idle") return;
      setStatus("starting");

      let init;
      try {
        init = (
          await initiateBulk({
            bookings,
            idempotencyKey: keyFor("RAZORPAY", { bookings }),
          }).unwrap()
        ).data;
      } catch {
        setStatus("idle");
        return;
      }
      await launch(init, true, prefill);
    },
    [initiateBulk, keyFor, launch, status],
  );

  /**
   * No-popup payment methods, sent as explicit bookings:
   *  - COD    → POST /orders (paymentMethod COD) or POST /orders/bulk/cod {bookings}
   *  - WALLET → POST /orders (paymentMethod WALLET), single booking only
   * Errors are already toasted by the shared base query.
   */
  const placeOffline = useCallback(
    async (bookings: BookingBody[], method: "COD" | "WALLET") => {
      if (status !== "idle" || bookings.length === 0) return;
      if (method === "WALLET" && bookings.length > 1) {
        toast.error("Wallet payment isn't available for multi-service bookings. Please pay online.");
        return;
      }
      setStatus("starting");
      const idempotencyKey = keyFor(method, bookings.length > 1 ? { bookings } : bookings[0]);
      try {
        let id: string | undefined;
        let number: string | undefined;
        if (bookings.length > 1) {
          const res = await createBulkCod({ bookings, idempotencyKey }).unwrap();
          id = res.data?.orders?.[0]?.id;
          rememberOrders(res.data?.orders?.map((o) => o.id) ?? []);
          number = res.data?.groupNumber || res.data?.orders?.[0]?.orderNumber;
        } else {
          const res = await createOrder({
            ...bookings[0],
            paymentMethod: method,
            idempotencyKey,
          }).unwrap();
          id = res.data?.id;
          rememberOrders([id]);
          number = res.data?.orderNumber;
        }
        await emptyCart();
        setStatus("idle");
        if (id) onConfirmed.current(id, number);
        else toast.success("Order placed. Check My Orders.");
      } catch (e) {
        setStatus("idle");
        if (method === "COD" && (e as { status?: unknown }).status === 400) {
          onCodRefused.current?.();
        }
      }
    },
    [createOrder, createBulkCod, emptyCart, keyFor, status],
  );

  return {
    placeOrder,
    placeBulkOrder,
    placeOffline,
    recover,
    status,
    busy: status !== "idle",
  };
}