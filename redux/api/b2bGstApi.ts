import { apiSlice } from "./apiSlice";
import type { ApiResponse } from "./authApi";
import { orderPath } from "@/lib/constants";
import type { B2bGstInput } from "@/app/lib/b2bGst";

export interface OrderB2bGst {
  id: string;
  orderId: string;
  businessName?: string | null;
  gstNumber: string;
  createdAt?: string;
  updatedAt?: string;
}

const b2bGstPath = (orderId: string) => `${orderPath(orderId)}/b2b-gst`;

export const b2bGstApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    /** data is null for a normal (B2C) order */
    getB2bGst: builder.query<ApiResponse<OrderB2bGst | null>, string>({
      query: (orderId) => b2bGstPath(orderId),
      extraOptions: { silent: true },
      providesTags: (_r, _e, orderId) => [{ type: "Order", id: `B2B-${orderId}` }],
    }),
    saveB2bGst: builder.mutation<ApiResponse<OrderB2bGst>, B2bGstInput & { orderId: string }>({
      query: ({ orderId, ...body }) => ({ url: b2bGstPath(orderId), method: "POST", body }),
      invalidatesTags: (_r, _e, { orderId }) => [{ type: "Order", id: `B2B-${orderId}` }],
    }),
  }),
});

export const { useGetB2bGstQuery, useSaveB2bGstMutation } = b2bGstApi;
