"use client";

import { useCallback, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAppSelector } from "@/redux/hooks";
import { loginUrl } from "@/lib/authRedirect";
import { bookingPath } from "@/app/lib/booking";

/**
 * "Book now" handler: services and booking pages are public, so everyone goes
 * straight to the booking page. Login is asked only at checkout.
 */
export function useBookNow() {
  const router = useRouter();

  const bookNow = useCallback(
    (categorySlug: string) => {
      router.push(bookingPath(categorySlug));
    },
    [router],
  );

  return { bookNow, ready: true };
}

/**
 * Guard for the booking pages themselves (direct URL / logout on the page):
 * sends logged-out users to /login?next=<this page>.
 */
export function useRequireAuth() {
  const router = useRouter();
  const pathname = usePathname();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const hydrated = useAppSelector((s) => s.auth.hydrated);

  useEffect(() => {
    if (hydrated && !isAuthenticated) router.replace(loginUrl(pathname));
  }, [hydrated, isAuthenticated, pathname, router]);

  return { allowed: hydrated && isAuthenticated };
}
