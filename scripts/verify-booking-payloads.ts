/**
 * Verifies the requests the website sends for Pay online / COD / Wallet, for ONE booking
 * and for SEVERAL bookings (bulk), ASAP and SCHEDULED, against the mobile-app contract.
 * It runs the REAL redux/api/orderApi endpoints and records the HTTP request with a mocked fetch.
 *
 *   npx tsx scripts/verify-booking-payloads.ts
 */
import { configureStore } from "@reduxjs/toolkit";
import { apiSlice } from "../redux/api/apiSlice";
import authReducer from "../redux/slices/authSlice";
import { orderApi } from "../redux/api/orderApi";
import { buildBookings, type GroupLike } from "../app/lib/orderPayload";

type Rec = { method: string; path: string; key?: string; body: any };
const calls: Rec[] = [];
(globalThis as any).fetch = async (req: Request) => {
  const text = await req.clone().text();
  calls.push({
    method: req.method,
    path: new URL(req.url).pathname.replace(/^\/backend/, ""),
    key: req.headers.get("idempotency-key") ?? undefined,
    body: text ? JSON.parse(text) : undefined,
  });
  return new Response(JSON.stringify({ success: true, data: {} }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
};

const store = configureStore({
  reducer: { auth: authReducer, [apiSlice.reducerPath]: apiSlice.reducer },
  middleware: (g) => g().concat(apiSlice.middleware),
});
const d = store.dispatch as any;

const L = (variantId: string, qty = 1) => ({ kind: "item", qty, variantId });
const A = (addOnId: string, qty = 1) => ({ kind: "addOn", qty, addOnId });
const carwash: GroupLike = { serviceId: "svc-carwash", branchId: "br-1", lines: [L("var-cw-1"), A("addon-wax")] };
const laundry: GroupLike = { serviceId: null, branchId: "br-1", lines: [L("var-shirt", 3), L("var-pant", 2)] };
const cleaning: GroupLike = { serviceId: "svc-clean", branchId: null, lines: [L("var-cl-1")] };

const carts: Record<string, GroupLike[]> = {
  "single (car wash + add-on)": [carwash],
  "single (laundry, serviceId null)": [laundry],
  "bulk (car wash + laundry)": [carwash, laundry],
};
const common = {
  addressId: "addr-1",
  couponCode: "SAVE10",
  specialInstructions: "  call before arriving ",
  contact: { fullName: "mohit nautiyal", email: "mohitnautiyal@pearlorganisation.com", phoneNumber: "9999999999" },
};

let pass = 0, fail = 0;
const lines: string[] = [];
const check = (name: string, ok: boolean, extra = "") => {
  ok ? pass++ : fail++;
  lines.push(`   ${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : "  <- " + extra}`);
};

async function send(method: "ONLINE" | "COD" | "WALLET", bookings: any[]) {
  const key = `idem-${method}-${bookings.length}`;
  calls.length = 0;
  if (bookings.length > 1) {
    if (method === "ONLINE") await d(orderApi.endpoints.initiateBulkRazorpayOrder.initiate({ bookings, idempotencyKey: key }));
    else if (method === "COD") await d(orderApi.endpoints.createBulkCodOrder.initiate({ bookings, idempotencyKey: key }));
    else return null; // wallet is single-booking only
  } else if (method === "ONLINE") {
    await d(orderApi.endpoints.initiateRazorpayOrder.initiate({ ...bookings[0], idempotencyKey: key }));
  } else {
    await d(orderApi.endpoints.createOrder.initiate({ ...bookings[0], paymentMethod: method, idempotencyKey: key }));
  }
  return calls[0];
}

(async () => {
  for (const [cartName, groups] of Object.entries(carts)) {
    for (const bookingType of ["ASAP", "SCHEDULED"] as const) {
      for (const method of ["ONLINE", "COD", "WALLET"] as const) {
        const bookings = buildBookings({
          ...common, groups, bookingType,
          scheduledDate: "2026-12-10", scheduledSlotCode: "MORNING",
        })!;
        const bulk = bookings.length > 1;
        lines.push(`\n## ${cartName} | ${bookingType} | ${method}`);
        const r = await send(method, bookings);
        if (!r) {
          check("wallet is blocked for multi-service (UI disables it, hook toasts)", method === "WALLET" && bulk);
          continue;
        }
        const expectPath = bulk
          ? method === "ONLINE" ? "/orders/bulk/razorpay/initiate" : "/orders/bulk/cod"
          : method === "ONLINE" ? "/orders/razorpay/initiate" : "/orders";
        lines.push(`   ${r.method} ${r.path}   idempotency-key: ${r.key}`);
        lines.push("   " + JSON.stringify(r.body));
        check(`endpoint is ${expectPath}`, r.method === "POST" && r.path === expectPath, `${r.method} ${r.path}`);
        check("idempotency-key header sent", r.key === `idem-${method}-${bookings.length}`);
        const list: any[] = bulk ? r.body.bookings : [r.body];
        if (bulk) {
          check("body is { bookings: [...] } only", Object.keys(r.body).join() === "bookings");
          check("no paymentMethod in bulk body (endpoint decides)", !("paymentMethod" in r.body));
        } else {
          const pm = method === "ONLINE" ? "RAZORPAY" : method;
          check(`paymentMethod = ${pm}`, r.body.paymentMethod === pm, String(r.body.paymentMethod));
          check("contactOverride present (single)", r.body.contactOverride?.fullName === "mohit nautiyal" && !!r.body.contactOverride.email);
          check("serviceDateTimeNotes: null (as app)", r.body.serviceDateTimeNotes === null);
        }
        for (const b of list) {
          const tag = `[${b.serviceId ?? "laundry"}]`;
          check(`${tag} serviceId/items/addressId`, "serviceId" in b && Array.isArray(b.items) && b.items.every((i: any) => i.itemId && i.quantity > 0) && b.addressId === "addr-1");
          check(`${tag} NO branchId sent`, !("branchId" in b), String(b.branchId));
          check(`${tag} bookingType = ${bookingType}`, b.bookingType === bookingType);
          if (bookingType === "ASAP") check(`${tag} ASAP has NO scheduledDate / scheduledSlotCode`, !("scheduledDate" in b) && !("scheduledSlotCode" in b));
          else check(`${tag} SCHEDULED has date + slot`, b.scheduledDate === "2026-12-10" && b.scheduledSlotCode === "MORNING");
          check(`${tag} couponCode on booking`, b.couponCode === "SAVE10");
          check(`${tag} specialInstructions trimmed`, b.specialInstructions === "call before arriving");
          if (bulk) check(`${tag} no contactOverride / serviceDateTimeNotes inside bulk booking`, !("contactOverride" in b) && !("serviceDateTimeNotes" in b));
          check(`${tag} no price / total fields sent`, !Object.keys(b).some((k) => /price|total|amount|fee|charge/i.test(k)));
        }
        if (!bulk && groups[0] === carwash) check("add-on sent as addOns[{addOnId,quantity}]", JSON.stringify(list[0].addOns) === JSON.stringify([{ addOnId: "addon-wax", quantity: 1 }]));
      }
    }
  }
  // empty-cart guard
  lines.push("\n## extras");
  check("branchId never sent even when the cart group carries one", !JSON.stringify(buildBookings({ ...common, groups: [carwash, cleaning], bookingType: "ASAP" })).includes("branchId"));
  check("buildBookings returns null when an item has no catalog id", buildBookings({ ...common, groups: [{ serviceId: "x", lines: [{ kind: "item", qty: 1 }] }], bookingType: "ASAP" }) === null);
  console.log(lines.join("\n"));
  console.log(`\n==== ${pass} passed, ${fail} failed ====`);
  process.exit(fail ? 1 : 0);
})();
