"use client";

import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "./store";
import { cartApi } from "./api/cartApi";

/**
 * Safety net for "guest cart → user cart" after a LOGIN.
 *
 * The backend normally merges the guest cart while logging in (it reads the
 * `clean7_guest_cart` cookie and answers with `x-cart-merged: true`). If that
 * did not happen, the guest items would stay behind and the cart would look
 * empty after login. So on every login (token appears after the session was
 * already hydrated) we also call POST /cart/merge. It is idempotent: when the
 * login already merged, it is a no-op. Then GET /cart refetches (tag "Cart").
 *
 * Not fired on a page reload of an already logged-in user.
 */
export default function CartMergeWatcher() {
  const dispatch = useDispatch<AppDispatch>();
  const token = useSelector((s: RootState) => s.auth.token);
  const hydrated = useSelector((s: RootState) => s.auth.hydrated);
  const prev = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (!hydrated) return;
    if (prev.current === undefined) {
      prev.current = token; // first value after hydration: not a login event
      return;
    }
    const justLoggedIn = !prev.current && !!token;
    prev.current = token;
    if (justLoggedIn) {
      void dispatch(cartApi.endpoints.mergeCart.initiate());
    }
  }, [token, hydrated, dispatch]);

  return null;
}
