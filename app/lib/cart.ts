// "use client";

// /**
//  * Cart = SERVER cart (Persistent Cart Module).
//  *
//  *  - Logged out: the backend keeps a guest cart in the HttpOnly cookie
//  *    `clean7_guest_cart` (sent automatically: credentials "include").
//  *  - Logged in:  the cart belongs to the user; on login the backend merges the
//  *    guest cart (authApi invalidates the "Cart" tag so GET /cart refetches).
//  *  - Prices / taxes / totals ALWAYS come from the server. Nothing is calculated
//  *    here except display sums used as a fallback.
//  *
//  * The UI still talks in "groups" and "lines" (one group per service, laundry
//  * items bundled per category). Those are just a VIEW built from GET /cart.
//  *
//  *   useCart()         → read the cart (groups, count, total, flags)
//  *   useCartActions()  → add / change quantity / remove / clear (async)
//  */

// import { useCallback, useMemo } from "react";
// import type { BookingLine } from "@/app/lib/booking";
// import {
//   useAddCartItemMutation,
//   useClearCartMutation,
//   useGetCartQuery,
//   useRemoveCartItemMutation,
//   useUpdateCartItemMutation,
//   type CartLine,
//   type CartSummary,
// } from "@/redux/api/cartApi";

// /* ---------- types ---------- */

// export type CartViewLine = BookingLine & {
//   /** server cart line id (use for PATCH / DELETE) */
//   cartItemId: string;
//   /** add-on lines only */
//   addOnId?: string;
//   /** item lines: catalog variant id (what POST /orders expects as itemId) */
//   variantId?: string;
//   /** FIXED services (home cleaning, pest control, car wash): quantity is locked to 1 */
//   fixed?: boolean;
//   minQty?: number;
//   unavailable?: boolean;
//   unavailableReason?: string | null;
//   priceChanged?: boolean;
//   previousUnitPrice?: number | null;
// };

// export type CartGroup = {
//   /** `svc:<serviceId>` or `mixed:<category>` */
//   key: string;
//   category: string;
//   categoryName?: string;
//   service?: string;
//   serviceId: string | null;
//   serviceName: string;
//   serviceMode?: string | null;
//   /** Branch that serves the customer */
//   branchId?: string | null;
//   lines: CartViewLine[];
// };

// export type AddToCartInput = Omit<CartGroup, "key" | "lines"> & {
//   /**
//    * "merge"   (default) add to what is already in the cart (server merges
//    *           identical configurations)
//    * "replace" the service holds ONE option → first remove this service's
//    *           existing lines, then add
//    */
//   mode?: "merge" | "replace";
//   /** item lines (kind "item") and add-on lines (kind "addOn") */
//   lines: BookingLine[];
// };

// /* ---------- branch (remembered from the serviceability check) ---------- */

// const BRANCH_KEY = "clean7_cart_branch_v1";

// /** Branch found by the last serviceability check (undefined if none yet). */
// export function getCartBranch(): string | undefined {
//   try {
//     return (typeof window !== "undefined" && localStorage.getItem(BRANCH_KEY)) || undefined;
//   } catch {
//     return undefined;
//   }
// }

// /** Remembers the serving branch; it is sent with the next item added. */
// export function setCartBranch(branchId?: string | null) {
//   if (!branchId) return;
//   try {
//     localStorage.setItem(BRANCH_KEY, branchId);
//   } catch {
//     /* ignore */
//   }
// }

// /* ---------- server cart → groups (view) ---------- */

// const categoryOf = (l: CartLine) => {
//   const c = l.service?.category;
//   if (!c) return { slug: "", name: "" };
//   if (typeof c === "string") return { slug: c, name: c };
//   return { slug: c.slug ?? c.name ?? "", name: c.name ?? c.slug ?? "" };
// };

// const serviceIdOf = (l: CartLine) => l.service?.id ?? l.serviceId ?? null;
// const variantIdOf = (l: CartLine) => l.itemId ?? l.item?.id ?? l.id;

// const isFixed = (l: CartLine) => l.item?.pricingType === "FIXED";

// export function buildGroups(items: CartLine[]): CartGroup[] {
//   const map = new Map<string, CartGroup>();
//   for (const l of items) {
//     const cat = categoryOf(l);
//     const fixed = isFixed(l);
//     const sid = serviceIdOf(l);
//     const key = fixed
//       ? `svc:${sid ?? l.service?.name ?? l.id}`
//       : `mixed:${cat.slug || l.service?.serviceMode || "items"}`;

//     let g = map.get(key);
//     if (!g) {
//       g = {
//         key,
//         category: cat.slug,
//         categoryName: cat.name || undefined,
//         service: l.service?.slug,
//         serviceId: fixed ? sid : null,
//         serviceName: fixed ? (l.service?.name ?? cat.name) : (cat.name || l.service?.name || "Items"),
//         serviceMode: l.service?.serviceMode ?? null,
//         branchId: l.bookingDetails?.branchId ?? null,
//         lines: [],
//       };
//       map.set(key, g);
//     }
//     g.branchId = g.branchId || l.bookingDetails?.branchId || null;

//     g.lines.push({
//       id: l.id,
//       cartItemId: l.id,
//       variantId: variantIdOf(l),
//       name: l.item?.name ?? l.service?.name ?? "Item",
//       serviceName: l.service?.name,
//       serviceId: sid ?? undefined,
//       price: l.unitPrice,
//       qty: l.quantity,
//       kind: "item",
//       maxQty: l.item?.maxQty ?? null,
//       minQty: l.item?.minQty,
//       fixed,
//       unavailable: l.isAvailable === false,
//       unavailableReason: l.unavailableReason ?? null,
//       priceChanged: l.priceChanged === true,
//       previousUnitPrice: l.previousUnitPrice ?? null,
//     });

//     for (const a of l.addOns ?? []) {
//       const addOnId = a.addOnId ?? a.id;
//       if (!addOnId) continue;
//       const qty = a.quantity ?? 1;
//       g.lines.push({
//         id: `${l.id}::${addOnId}`,
//         cartItemId: l.id,
//         addOnId,
//         name: a.name ?? "Add-on",
//         serviceName: l.service?.name,
//         price: a.unitPrice ?? (qty > 0 && a.lineTotal != null ? a.lineTotal / qty : 0),
//         qty,
//         kind: "addOn",
//       });
//     }
//   }
//   return [...map.values()];
// }

// /** Sum of a group's lines (display only; the server total is the truth). */
// export const groupTotal = (g: CartGroup) =>
//   g.lines.reduce((s, l) => s + l.price * l.qty, 0);

// /* ---------- read hook ---------- */

// const EMPTY_ITEMS: CartLine[] = [];

// export function useCart() {
//   const { data, isLoading, isFetching, isError, refetch } = useGetCartQuery();
//   const cart = data?.data;
//   const items = cart?.items ?? EMPTY_ITEMS;
//   const summary: CartSummary | undefined = cart?.summary;

//   const groups = useMemo(() => buildGroups(items), [items]);

//   const itemsTotal = groups.reduce((s, g) => s + groupTotal(g), 0);
//   // server numbers first; fallback to the sum of the lines
//   const total = summary
//     ? Number(summary.subtotalAmount ?? 0) + Number(summary.addOnTotalAmount ?? 0)
//     : itemsTotal;
//   const count =
//     summary?.totalQuantity ??
//     groups.reduce(
//       (n, g) => n + g.lines.filter((l) => l.kind !== "addOn").reduce((a, l) => a + l.qty, 0),
//       0,
//     );

//   return {
//     groups,
//     items,
//     summary,
//     count,
//     total,
//     isEmpty: groups.length === 0,
//     /** first load only (no cached cart yet) */
//     isLoading,
//     isFetching,
//     isError,
//     refetch,
//     /** server flag: false when something is unavailable / not checkout-ready */
//     canCheckout: summary ? summary.canCheckout !== false : !groups.length ? false : true,
//     unavailableCount: summary?.unavailableItemCount ?? 0,
//     priceChangedCount: summary?.priceChangedCount ?? 0,
//     hasPendingPayment: cart?.hasPendingPayment === true,
//   };
// }

// /* ---------- write hook ---------- */

// export function useCartActions() {
//   const { items, groups } = useCart();
//   const [addItem, { isLoading: adding }] = useAddCartItemMutation();
//   const [updateItem, { isLoading: updating }] = useUpdateCartItemMutation();
//   const [removeItem, { isLoading: removing }] = useRemoveCartItemMutation();
//   const [clear, { isLoading: clearing }] = useClearCartMutation();

//   /**
//    * Adds the lines to the server cart. Resolves true on success, false if the
//    * server refused (the shared base query already showed the reason toast).
//    * Never sends prices.
//    */
//   const addToCart = useCallback(
//     async (input: AddToCartInput): Promise<boolean> => {
//       const { mode = "merge", lines } = input;
//       const itemLines = lines.filter((l) => l.qty > 0 && (l.kind ?? "item") === "item");
//       if (itemLines.length === 0) return false;
//       const addOns = lines
//         .filter((l) => l.qty > 0 && l.kind === "addOn")
//         .map((l) => ({ addOnId: l.id, quantity: l.qty }));
//       // branchId is NOT sent: users cannot choose a branch, the server resolves it

//       try {
//         // one option per service: drop what this service already has in the cart
//         if (mode === "replace" && input.serviceId) {
//           const old = items.filter((l) => serviceIdOf(l) === input.serviceId);
//           for (const l of old) await removeItem(l.id).unwrap();
//         }
//         // sequential on purpose (the server merges identical lines)
//         for (let i = 0; i < itemLines.length; i++) {
//           const l = itemLines[i];
//           await addItem({
//             itemId: String(l.id),
//             quantity: l.qty,
//             addOns: i === 0 && addOns.length ? addOns : undefined,
//           }).unwrap();
//         }
//         return true;
//       } catch {
//         return false;
//       }
//     },
//     [items, addItem, removeItem],
//   );

//   /** Change a line's quantity (0 removes it). Add-on lines: 0 removes the add-on. */
//   const setLineQty = useCallback(
//     async (_groupKey: string, line: CartViewLine, qty: number): Promise<boolean> => {
//       try {
//         if (line.kind === "addOn") {
//           const parent = items.find((i) => i.id === line.cartItemId);
//           const rest = (parent?.addOns ?? [])
//             .map((a) => ({
//               addOnId: (a.addOnId ?? a.id) as string,
//               quantity: a.quantity ?? 1,
//             }))
//             .filter((a) => a.addOnId && a.addOnId !== line.addOnId);
//           if (qty > 0 && line.addOnId) rest.push({ addOnId: line.addOnId, quantity: qty });
//           await updateItem({ cartItemId: line.cartItemId, addOns: rest }).unwrap();
//           return true;
//         }
//         if (qty <= 0) {
//           await removeItem(line.cartItemId).unwrap();
//           return true;
//         }
//         if (line.fixed) return true; // FIXED services stay at 1
//         const max = line.maxQty && line.maxQty > 0 ? line.maxQty : 99;
//         await updateItem({
//           cartItemId: line.cartItemId,
//           quantity: Math.min(qty, max),
//         }).unwrap();
//         return true;
//       } catch {
//         return false;
//       }
//     },
//     [items, updateItem, removeItem],
//   );

//   /** Remove every line of a group (one service / one laundry bundle). */
//   const removeGroup = useCallback(
//     async (groupKey: string): Promise<boolean> => {
//       const g = groups.find((x) => x.key === groupKey);
//       if (!g) return true;
//       const ids = [...new Set(g.lines.map((l) => l.cartItemId))];
//       try {
//         for (const id of ids) await removeItem(id).unwrap();
//         return true;
//       } catch {
//         return false;
//       }
//     },
//     [groups, removeItem],
//   );

//   /** DELETE /cart */
//   const clearCart = useCallback(async (): Promise<boolean> => {
//     try {
//       await clear().unwrap();
//       return true;
//     } catch {
//       return false;
//     }
//   }, [clear]);

//   return {
//     addToCart,
//     setLineQty,
//     removeGroup,
//     clearCart,
//     /** any cart write in flight */
//     busy: adding || updating || removing || clearing,
//   };
// }

// /** Server variant id of a cart line (kept for callers that need it). */
// export { variantIdOf };



"use client";

/**
 * Cart = SERVER cart (Persistent Cart Module).
 *
 *  - Logged out: the backend keeps a guest cart in the HttpOnly cookie
 *    `clean7_guest_cart` (sent automatically: credentials "include").
 *  - Logged in:  the cart belongs to the user; on login the backend merges the
 *    guest cart (authApi invalidates the "Cart" tag so GET /cart refetches).
 *  - Prices / taxes / totals ALWAYS come from the server. Nothing is calculated
 *    here except display sums used as a fallback.
 *
 * The UI still talks in "groups" and "lines" (one group per service, laundry
 * items bundled per category). Those are just a VIEW built from GET /cart.
 *
 *   useCart()         → read the cart (groups, count, total, flags)
 *   useCartActions()  → add / change quantity / remove / clear (async)
 */

import { useCallback, useMemo } from "react";
import { isListBooking, type BookingLine } from "@/app/lib/booking";
import {
  useAddCartItemMutation,
  useClearCartMutation,
  useGetCartQuery,
  useRemoveCartItemMutation,
  useUpdateCartItemMutation,
  type CartLine,
  type CartSummary,
} from "@/redux/api/cartApi";

/* ---------- types ---------- */

export type CartViewLine = BookingLine & {
  /** server cart line id (use for PATCH / DELETE) */
  cartItemId: string;
  /** add-on lines only */
  addOnId?: string;
  /** item lines: catalog variant id (what POST /orders expects as itemId) */
  variantId?: string;
  /** FIXED services (home cleaning, pest control, car wash): quantity is locked to 1 */
  fixed?: boolean;
  minQty?: number;
  unavailable?: boolean;
  unavailableReason?: string | null;
  priceChanged?: boolean;
  previousUnitPrice?: number | null;
};

export type CartGroup = {
  /** `svc:<serviceId>` or `mixed:<category>` */
  key: string;
  category: string;
  categoryName?: string;
  service?: string;
  serviceId: string | null;
  serviceName: string;
  serviceMode?: string | null;
  /** Branch that serves the customer */
  branchId?: string | null;
  lines: CartViewLine[];
};

export type AddToCartInput = Omit<CartGroup, "key" | "lines"> & {
  /**
   * "merge"   (default) add to what is already in the cart (server merges
   *           identical configurations)
   * "replace" the service holds ONE option → first remove this service's
   *           existing lines, then add
   */
  mode?: "merge" | "replace";
  /** item lines (kind "item") and add-on lines (kind "addOn") */
  lines: BookingLine[];
};

/* ---------- branch (remembered from the serviceability check) ---------- */

const BRANCH_KEY = "clean7_cart_branch_v1";

/** Branch found by the last serviceability check (undefined if none yet). */
export function getCartBranch(): string | undefined {
  try {
    return (typeof window !== "undefined" && localStorage.getItem(BRANCH_KEY)) || undefined;
  } catch {
    return undefined;
  }
}

/** Remembers the serving branch; it is sent with the next item added. */
export function setCartBranch(branchId?: string | null) {
  if (!branchId) return;
  try {
    localStorage.setItem(BRANCH_KEY, branchId);
  } catch {
    /* ignore */
  }
}

/* ---------- server cart → groups (view) ---------- */

const categoryOf = (l: CartLine) => {
  const c = l.service?.category;
  if (!c) return { slug: "", name: "" };
  if (typeof c === "string") return { slug: c, name: c };
  return { slug: c.slug ?? c.name ?? "", name: c.name ?? c.slug ?? "" };
};

const serviceIdOf = (l: CartLine) => l.service?.id ?? l.serviceId ?? null;
const variantIdOf = (l: CartLine) => l.itemId ?? l.item?.id ?? l.id;

const isFixed = (l: CartLine) => l.item?.pricingType === "FIXED";

export function buildGroups(items: CartLine[]): CartGroup[] {
  const map = new Map<string, CartGroup>();
  for (const l of items) {
    const cat = categoryOf(l);
    // Quantity stepper (+ / -) only for list categories (laundry / dry clean).
    // Every other category: one of each option, removed with the X button.
    const fixed = isFixed(l) || !isListBooking(cat.slug);
    const sid = serviceIdOf(l);
    // Only list categories (laundry / dry clean) are bundled per CATEGORY.
    // Every other service (house help, car wash, solar…) is ONE booking per
    // SERVICE, whatever the pricing type of each option is - otherwise options
    // of the same service (FIXED + PER_ITEM) were split into separate cards.
    const perService = !isListBooking(cat.slug) && !!sid;
    const key = perService
      ? `svc:${sid}`
      : fixed
        ? `svc:${sid ?? l.service?.name ?? l.id}`
        : `mixed:${cat.slug || l.service?.serviceMode || "items"}`;

    let g = map.get(key);
    if (!g) {
      g = {
        key,
        category: cat.slug,
        categoryName: cat.name || undefined,
        service: l.service?.slug,
        serviceId: perService || fixed ? sid : null,
        serviceName:
          perService || fixed
            ? (l.service?.name ?? cat.name)
            : (cat.name || l.service?.name || "Items"),
        serviceMode: l.service?.serviceMode ?? null,
        branchId: l.bookingDetails?.branchId ?? null,
        lines: [],
      };
      map.set(key, g);
    }
    g.branchId = g.branchId || l.bookingDetails?.branchId || null;

    g.lines.push({
      id: l.id,
      cartItemId: l.id,
      variantId: variantIdOf(l),
      name: l.item?.name ?? l.service?.name ?? "Item",
      serviceName: l.service?.name,
      serviceId: sid ?? undefined,
      price: l.unitPrice,
      qty: l.quantity,
      kind: "item",
      maxQty: l.item?.maxQty ?? null,
      minQty: l.item?.minQty,
      fixed,
      unavailable: l.isAvailable === false,
      unavailableReason: l.unavailableReason ?? null,
      priceChanged: l.priceChanged === true,
      previousUnitPrice: l.previousUnitPrice ?? null,
    });

    for (const a of l.addOns ?? []) {
      const addOnId = a.addOnId ?? a.id;
      if (!addOnId) continue;
      const qty = a.quantity ?? 1;
      g.lines.push({
        id: `${l.id}::${addOnId}`,
        cartItemId: l.id,
        addOnId,
        name: a.name ?? "Add-on",
        serviceName: l.service?.name,
        price: a.unitPrice ?? (qty > 0 && a.lineTotal != null ? a.lineTotal / qty : 0),
        qty,
        kind: "addOn",
      });
    }
  }
  return [...map.values()];
}

/** Sum of a group's lines (display only; the server total is the truth). */
export const groupTotal = (g: CartGroup) =>
  g.lines.reduce((s, l) => s + l.price * l.qty, 0);

/* ---------- read hook ---------- */

const EMPTY_ITEMS: CartLine[] = [];

export function useCart() {
  const { data, isLoading, isFetching, isError, refetch } = useGetCartQuery();
  const cart = data?.data;
  const items = cart?.items ?? EMPTY_ITEMS;
  const summary: CartSummary | undefined = cart?.summary;

  const groups = useMemo(() => buildGroups(items), [items]);

  const itemsTotal = groups.reduce((s, g) => s + groupTotal(g), 0);
  // server numbers first; fallback to the sum of the lines
  const total = summary
    ? Number(summary.subtotalAmount ?? 0) + Number(summary.addOnTotalAmount ?? 0)
    : itemsTotal;
  const count =
    summary?.totalQuantity ??
    groups.reduce(
      (n, g) => n + g.lines.filter((l) => l.kind !== "addOn").reduce((a, l) => a + l.qty, 0),
      0,
    );

  return {
    groups,
    items,
    summary,
    count,
    total,
    isEmpty: groups.length === 0,
    /** first load only (no cached cart yet) */
    isLoading,
    isFetching,
    isError,
    refetch,
    /** server flag: false when something is unavailable / not checkout-ready */
    canCheckout: summary ? summary.canCheckout !== false : !groups.length ? false : true,
    unavailableCount: summary?.unavailableItemCount ?? 0,
    priceChangedCount: summary?.priceChangedCount ?? 0,
    hasPendingPayment: cart?.hasPendingPayment === true,
  };
}

/* ---------- write hook ---------- */

export function useCartActions() {
  const { items, groups } = useCart();
  const [addItem, { isLoading: adding }] = useAddCartItemMutation();
  const [updateItem, { isLoading: updating }] = useUpdateCartItemMutation();
  const [removeItem, { isLoading: removing }] = useRemoveCartItemMutation();
  const [clear, { isLoading: clearing }] = useClearCartMutation();

  /**
   * Adds the lines to the server cart. Resolves true on success, false if the
   * server refused (the shared base query already showed the reason toast).
   * Never sends prices.
   */
  const addToCart = useCallback(
    async (input: AddToCartInput): Promise<boolean> => {
      const { mode = "merge", lines } = input;
      const itemLines = lines.filter((l) => l.qty > 0 && (l.kind ?? "item") === "item");
      if (itemLines.length === 0) return false;
      const addOns = lines
        .filter((l) => l.qty > 0 && l.kind === "addOn")
        .map((l) => ({ addOnId: l.id, quantity: l.qty }));
      // branchId is NOT sent: users cannot choose a branch, the server resolves it

      try {
        // one option per service: drop what this service already has in the cart
        if (mode === "replace" && input.serviceId) {
          const old = items.filter((l) => serviceIdOf(l) === input.serviceId);
          for (const l of old) await removeItem(l.id).unwrap();
        }
        // sequential on purpose (the server merges identical lines)
        for (let i = 0; i < itemLines.length; i++) {
          const l = itemLines[i];
          await addItem({
            itemId: String(l.id),
            quantity: l.qty,
            addOns: i === 0 && addOns.length ? addOns : undefined,
          }).unwrap();
        }
        return true;
      } catch {
        return false;
      }
    },
    [items, addItem, removeItem],
  );

  /** Change a line's quantity (0 removes it). Add-on lines: 0 removes the add-on. */
  const setLineQty = useCallback(
    async (_groupKey: string, line: CartViewLine, qty: number): Promise<boolean> => {
      try {
        if (line.kind === "addOn") {
          const parent = items.find((i) => i.id === line.cartItemId);
          const rest = (parent?.addOns ?? [])
            .map((a) => ({
              addOnId: (a.addOnId ?? a.id) as string,
              quantity: a.quantity ?? 1,
            }))
            .filter((a) => a.addOnId && a.addOnId !== line.addOnId);
          if (qty > 0 && line.addOnId) rest.push({ addOnId: line.addOnId, quantity: qty });
          await updateItem({ cartItemId: line.cartItemId, addOns: rest }).unwrap();
          return true;
        }
        if (qty <= 0) {
          await removeItem(line.cartItemId).unwrap();
          return true;
        }
        if (line.fixed) return true; // FIXED services stay at 1
        const max = line.maxQty && line.maxQty > 0 ? line.maxQty : 99;
        await updateItem({
          cartItemId: line.cartItemId,
          quantity: Math.min(qty, max),
        }).unwrap();
        return true;
      } catch {
        return false;
      }
    },
    [items, updateItem, removeItem],
  );

  /** Remove every line of a group (one service / one laundry bundle). */
  const removeGroup = useCallback(
    async (groupKey: string): Promise<boolean> => {
      const g = groups.find((x) => x.key === groupKey);
      if (!g) return true;
      const ids = [...new Set(g.lines.map((l) => l.cartItemId))];
      try {
        for (const id of ids) await removeItem(id).unwrap();
        return true;
      } catch {
        return false;
      }
    },
    [groups, removeItem],
  );

  /** DELETE /cart */
  const clearCart = useCallback(async (): Promise<boolean> => {
    try {
      await clear().unwrap();
      return true;
    } catch {
      return false;
    }
  }, [clear]);

  return {
    addToCart,
    setLineQty,
    removeGroup,
    clearCart,
    /** any cart write in flight */
    busy: adding || updating || removing || clearing,
  };
}

/** Server variant id of a cart line (kept for callers that need it). */
export { variantIdOf };