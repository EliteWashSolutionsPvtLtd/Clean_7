import { apiSlice } from "./apiSlice";
import type { ApiResponse } from "./authApi";
import type { BookingType, SlotCode } from "./orderApi";
import { CART_ENDPOINTS, cartItemPath } from "@/lib/constants";

/**
 * Persistent cart module (see "Clean7 Cart Module - Frontend Integration Guide").
 *
 * Rules:
 *  - `credentials: "include"` is already set in apiSlice, so the HttpOnly guest
 *    cookie `clean7_guest_cart` is sent/stored by the browser automatically.
 *  - Authorization header is added by apiSlice only when logged in.
 *  - NEVER send prices/totals - the server calculates everything.
 *
 * NOTE: response shapes below follow the PDF; fields not listed there are
 * optional. Verify against the Postman collection before relying on them.
 */

/* ---------- types ---------- */

export interface CartAddOnInput {
  addOnId: string;
  quantity: number;
}

export interface AddCartItemArgs {
  /** variant uuid */
  itemId: string;
  quantity: number;
  addOns?: CartAddOnInput[];
  bookingType?: BookingType;
  /** YYYY-MM-DD */
  scheduledDate?: string;
  scheduledSlotCode?: SlotCode;
  specialInstructions?: string;
  addressId?: string;
  branchId?: string;
  couponCode?: string;
}

export interface UpdateCartItemArgs
  extends Partial<Omit<AddCartItemArgs, "itemId">> {
  /** cart line id (`items[].id` from GET /cart) */
  cartItemId: string;
}

export interface CartLineAddOn {
  id?: string;
  addOnId?: string;
  name?: string;
  quantity?: number;
  unitPrice?: number;
  lineTotal?: number;
}

export interface CartLine {
  /** use as :itemId for PATCH / DELETE */
  id: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  addOnTotal?: number;
  /** variant id - the exact field name is not in the PDF, so read defensively */
  itemId?: string;
  serviceId?: string;
  service?: {
    id?: string;
    slug?: string;
    name?: string;
    serviceMode?: string | null;
    category?: string | { name?: string; slug?: string } | null;
  };
  item?: {
    id?: string;
    name?: string;
    pricingType?: "PER_ITEM" | "FIXED" | string;
    unitLabel?: string;
    minQty?: number;
    maxQty?: number;
  };
  addOns?: CartLineAddOn[];
  bookingDetails?: {
    bookingType?: BookingType;
    scheduledDate?: string | null;
    scheduledSlotCode?: SlotCode | null;
    specialInstructions?: string | null;
    addressId?: string | null;
    branchId?: string | null;
    couponCode?: string | null;
  } | null;
  /** live validation */
  isAvailable?: boolean;
  unavailableReason?: string | null;
  priceChanged?: boolean;
  previousUnitPrice?: number | null;
}

export interface CartSummary {
  itemCount: number;
  totalQuantity: number;
  unavailableItemCount: number;
  priceChangedCount: number;
  subtotalAmount: number;
  addOnTotalAmount: number;
  taxRate: number;
  estimatedTaxAmount: number;
  estimatedTotalAmount: number;
  /** disable the Checkout button when false */
  canCheckout: boolean;
}

export interface CartData {
  id?: string;
  items: CartLine[];
  summary: CartSummary;
  /** a Razorpay checkout is in progress; items stay until payment succeeds */
  hasPendingPayment?: boolean;
  pendingCheckoutGroupId?: string | null;
}

export interface CheckoutBody {
  /** only addressId is required */
  addressId: string;
  bookingType?: BookingType;
  scheduledDate?: string;
  scheduledSlotCode?: SlotCode;
  couponCode?: string;
  contactOverride?: Record<string, unknown>;
}

export interface CheckoutWithKey extends CheckoutBody {
  /** new UUID per checkout attempt; reuse ONLY when retrying that same attempt */
  idempotencyKey?: string;
}

export interface CartRazorpayInitiateData {
  groupId: string;
  pendingOrderToken: string;
  checkout: { key: string; orderId: string; amount: number; currency: string };
  orders?: unknown[];
}

/** Orders created by a cart checkout (COD / Razorpay confirm). Read defensively. */
export interface CartOrderResult {
  groupId?: string;
  groupNumber?: string;
  orders?: { id: string; orderNumber?: string }[];
  order?: { id?: string; orderNumber?: string };
  id?: string;
  orderNumber?: string;
}

export interface CartRazorpayConfirmArgs {
  /** reuse the same key when retrying the same confirm */
  idempotencyKey?: string;
  pendingOrderToken: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}

/* ---------- helpers ---------- */

export const newCartIdempotencyKey = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

function splitKey<T extends { idempotencyKey?: string }>(args: T) {
  const { idempotencyKey, ...body } = args;
  return {
    body: body as Omit<T, "idempotencyKey">,
    headers: { "idempotency-key": idempotencyKey ?? newCartIdempotencyKey() },
  };
}

/* ---------- endpoints ---------- */

export const cartApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // GET /cart - creates an empty guest cart on first visit
    getCart: builder.query<ApiResponse<CartData>, void>({
      query: () => ({ url: CART_ENDPOINTS.CART, method: "GET" }),
      providesTags: ["Cart"],
    }),

    // POST /cart/items
    addCartItem: builder.mutation<ApiResponse<CartData>, AddCartItemArgs>({
      query: (body) => ({ url: CART_ENDPOINTS.ITEMS, method: "POST", body }),
      invalidatesTags: ["Cart"],
    }),

    // PATCH /cart/items/:itemId
    updateCartItem: builder.mutation<ApiResponse<CartData>, UpdateCartItemArgs>({
      query: ({ cartItemId, ...body }) => ({
        url: cartItemPath(cartItemId),
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Cart"],
    }),

    // DELETE /cart/items/:itemId
    removeCartItem: builder.mutation<ApiResponse<CartData>, string>({
      query: (cartItemId) => ({ url: cartItemPath(cartItemId), method: "DELETE" }),
      invalidatesTags: ["Cart"],
    }),

    // DELETE /cart
    clearCart: builder.mutation<ApiResponse, void>({
      query: () => ({ url: CART_ENDPOINTS.CART, method: "DELETE" }),
      invalidatesTags: ["Cart"],
    }),

    // POST /cart/merge - fallback only (login already merges). Idempotent.
    mergeCart: builder.mutation<ApiResponse<CartData>, void>({
      query: () => ({ url: CART_ENDPOINTS.MERGE, method: "POST" }),
      invalidatesTags: ["Cart"],
      extraOptions: { silent: true },
    }),

    // POST /cart/checkout/prepare - server-calculated final pricing
    prepareCartCheckout: builder.mutation<ApiResponse, CheckoutBody>({
      query: (body) => ({
        url: CART_ENDPOINTS.CHECKOUT_PREPARE,
        method: "POST",
        body,
      }),
      // a preview that runs while the user edits the form: no error toasts
      extraOptions: { silent: true },
    }),

    // POST /cart/checkout/razorpay/initiate (cart stays intact until confirm)
    initiateCartRazorpay: builder.mutation<
      ApiResponse<CartRazorpayInitiateData>,
      CheckoutWithKey
    >({
      query: (args) => {
        const { body, headers } = splitKey(args);
        return {
          url: CART_ENDPOINTS.CHECKOUT_RAZORPAY_INITIATE,
          method: "POST",
          body,
          headers,
        };
      },
    }),

    // POST /cart/checkout/razorpay/confirm - cart becomes CONVERTED
    confirmCartRazorpay: builder.mutation<
      ApiResponse<CartOrderResult>,
      CartRazorpayConfirmArgs
    >({
      query: (args) => {
        const { idempotencyKey, ...body } = args;
        return {
          url: CART_ENDPOINTS.CHECKOUT_RAZORPAY_CONFIRM,
          method: "POST",
          body,
          headers: idempotencyKey ? { "idempotency-key": idempotencyKey } : undefined,
        };
      },
      invalidatesTags: ["Cart", "Order"],
    }),

    // POST /cart/checkout/cod - 201 converts cart; 400 = above COD_MAX_AMOUNT
    checkoutCartCod: builder.mutation<ApiResponse<CartOrderResult>, CheckoutWithKey>({
      query: (args) => {
        const { body, headers } = splitKey(args);
        return {
          url: CART_ENDPOINTS.CHECKOUT_COD,
          method: "POST",
          body,
          headers,
        };
      },
      invalidatesTags: ["Cart", "Order"],
    }),
  }),
});

export const {
  useGetCartQuery,
  useAddCartItemMutation,
  useUpdateCartItemMutation,
  useRemoveCartItemMutation,
  useClearCartMutation,
  useMergeCartMutation,
  usePrepareCartCheckoutMutation,
  useInitiateCartRazorpayMutation,
  useConfirmCartRazorpayMutation,
  useCheckoutCartCodMutation,
} = cartApi;
