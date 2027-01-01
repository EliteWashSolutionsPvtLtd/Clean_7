import { apiSlice } from "./apiSlice";
import { ENDPOINTS } from "@/lib/constants";

/* ---------- types ---------- */

/** Query parameters of the public GET /stores endpoint. */
export interface StoresArgs {
  city?: string;
  service?: string;
  availability?: "open" | "morning" | "afternoon" | "evening";
  search?: string;
  sort?: "rating" | "nearest";
  lat?: number;
  lng?: number;
  maxDistanceKm?: number;
}

export interface StoreSlot {
  label: "M" | "A" | "E";
  active: boolean;
}

/** One store as returned by GET /stores. */
export interface Store {
  id: string;
  name: string;
  code: string;
  status: string | null;
  statusColor: string | null;
  rating: number | null;
  reviews: number | null;
  tags: string[] | null;
  services: string[] | null;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  latitude: number;
  longitude: number;
  /** km — null when no lat/lng was sent or the store has no coordinates */
  distance: number | null;
  radius: string | null;
  serviceRadiusKm: number | null;
  pickupTime: string | null;
  readyWithin: string | null;
  todaySlots: StoreSlot[] | null;
  features: string[] | null;
  openHours: string | null;
  imageUrl: string | null;
  phoneNumber: string | null;
  phone: string | null;
  /** empty string when the store has no coordinates */
  directionsUrl: string | null;
}

/* ---------- endpoints ---------- */

export const storeApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // GET /stores  (public — no auth token, no cookies)
    getStores: builder.query<Store[], StoresArgs | void>({
      query: (args) => {
        const params: Record<string, string | number> = {};
        for (const [key, value] of Object.entries(args ?? {})) {
          if (value !== undefined && value !== "") params[key] = value;
        }
        return {
          url: ENDPOINTS.STORES,
          method: "GET",
          params,
          credentials: "omit",
        };
      },
      transformResponse: (res: { success?: boolean; data?: Store[] }) =>
        res?.success && Array.isArray(res.data) ? res.data : [],
      // the page shows its own error state
      extraOptions: { silent: true },
    }),
  }),
});

export const { useGetStoresQuery } = storeApi;
