/**
 * Builds the booking payload(s) exactly like the Clean7 mobile app (app/booking.tsx):
 *
 *  - ONE booking  → POST /orders | /orders/razorpay/initiate
 *      { serviceId, items, addOns?, bookingType, scheduledDate?, scheduledSlotCode?,
 *        addressId, specialInstructions?, serviceDateTimeNotes: null,
 *        couponCode?, contactOverride }
 *  - SEVERAL      → POST /orders/bulk/cod | /orders/bulk/razorpay/initiate  { bookings: [...] }
 *      each booking: { serviceId, items, addOns?, addressId, bookingType,
 *        scheduledDate?, scheduledSlotCode?, specialInstructions?, couponCode? }
 *      (no contactOverride / serviceDateTimeNotes inside bulk bookings, same as the app;
 *       the coupon is sent on every booking)
 *
 * branchId is NEVER sent: users cannot choose a branch ("Users cannot choose a branch for
 * this service"), the server resolves it from addressId + service.
 * ASAP never carries scheduledDate / scheduledSlotCode. paymentMethod is NOT part of the
 * booking: orderApi adds it (COD | WALLET on POST /orders, RAZORPAY on the initiate call).
 * Prices / totals are never sent; the server recomputes them.
 */
import type { BookingBody } from "@/redux/api/orderApi";
import type { SlotCode } from "@/app/lib/booking";

type LineLike = { kind?: string; qty: number; variantId?: string; addOnId?: string };
export type GroupLike = {
  serviceId: string | null;
  branchId?: string | null; // read-only info, never sent
  lines: LineLike[];
};

export interface PayloadInput {
  groups: GroupLike[];
  bookingType: "ASAP" | "SCHEDULED";
  /** YYYY-MM-DD, only used for SCHEDULED */
  scheduledDate?: string | null;
  scheduledSlotCode?: SlotCode | null;
  addressId: string;
  couponCode?: string | null;
  specialInstructions?: string;
  contact: { fullName?: string; email?: string; phoneNumber?: string };
}

/** null → a cart line has no catalog item id (cart not fully loaded) */
export function buildBookings(input: PayloadInput): BookingBody[] | null {
  const scheduled = input.bookingType === "SCHEDULED";
  const date = scheduled && input.scheduledDate ? input.scheduledDate : undefined;
  const slot = scheduled ? (input.scheduledSlotCode ?? undefined) : undefined;
  const notes = input.specialInstructions?.trim() || undefined;
  const coupon = input.couponCode || undefined;
  const single = input.groups.length === 1;
  const out: BookingBody[] = [];

  for (const g of input.groups) {
    const items = g.lines
      .filter((l) => l.kind !== "addOn" && l.variantId)
      .map((l) => ({ itemId: l.variantId as string, quantity: l.qty }));
    if (!items.length) return null;

    const addOnQty = new Map<string, number>();
    for (const l of g.lines) {
      if (l.kind === "addOn" && l.addOnId) {
        addOnQty.set(l.addOnId, (addOnQty.get(l.addOnId) ?? 0) + l.qty);
      }
    }
    const addOns = addOnQty.size
      ? [...addOnQty].map(([addOnId, quantity]) => ({ addOnId, quantity }))
      : undefined;

    if (single) {
      out.push({
        serviceId: g.serviceId ?? null,
        items,
        addOns,
        bookingType: input.bookingType,
        scheduledDate: date,
        scheduledSlotCode: slot,
        addressId: input.addressId,
        specialInstructions: notes,
        serviceDateTimeNotes: null,
        couponCode: coupon,
        contactOverride: {
          fullName: input.contact.fullName || undefined,
          email: input.contact.email || undefined,
          phoneNumber: input.contact.phoneNumber || undefined,
        },
      });
    } else {
      out.push({
        serviceId: g.serviceId ?? null,
        items,
        addOns,
        addressId: input.addressId,
        bookingType: input.bookingType,
        scheduledDate: date,
        scheduledSlotCode: slot,
        specialInstructions: notes,
        couponCode: coupon,
      });
    }
  }
  return out;
}
