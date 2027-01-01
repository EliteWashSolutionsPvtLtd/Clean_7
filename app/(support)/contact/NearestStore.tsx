"use client";

import { createContext, useContext } from "react";
import { useLocationSelector } from "@/app/hooks/useLocationSelector";
import { useGetStoresQuery, type Store } from "@/redux/api/storeApi";

/** Beyond this, a store in another city is not treated as "yours". */
const MAX_DISTANCE_KM = 150;

/** The address selected on the home page (selected → default → first saved). */
interface Visitor {
  address: string;
  latitude: number | null;
  longitude: number | null;
}

interface Match {
  store: Store;
  /** the visitor's address, and its label, e.g. "Work" */
  tag: string;
  address: string;
}

// Straight-line distance; Infinity if either side has no coordinates
function distanceKm(v: Visitor, s: Store) {
  if (v.latitude === null || v.longitude === null) return Infinity;
  if (!s.latitude && !s.longitude) return Infinity;
  const rad = Math.PI / 180;
  const a =
    Math.sin(((s.latitude - v.latitude) * rad) / 2) ** 2 +
    Math.cos(v.latitude * rad) *
      Math.cos(s.latitude * rad) *
      Math.sin(((s.longitude - v.longitude) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}

/** A store in the address's city, otherwise the closest one within range. */
function pickStore(v: Visitor, stores: Store[]): Store | null {
  const byDistance = [...stores].sort(
    (a, b) => distanceKm(v, a) - distanceKm(v, b) || 0,
  );
  // "Line 1, City 248001" → ["line 1", "city"]
  const parts = v.address
    .toLowerCase()
    .split(",")
    .map((p) => p.replace(/\d{6}/, "").trim());
  const sameCity = byDistance.find((s) => parts.includes(s.city.toLowerCase()));
  if (sameCity) return sameCity;
  const nearest = byDistance[0];
  return nearest && distanceKm(v, nearest) <= MAX_DISTANCE_KM ? nearest : null;
}

/** null until an address is known, or if no store is near it. */
const NearestStoreContext = createContext<Match | null>(null);

export function NearestStoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { currentLocation } = useLocationSelector();
  const { data: stores } = useGetStoresQuery();

  const store =
    currentLocation.id && stores ? pickStore(currentLocation, stores) : null;

  return (
    <NearestStoreContext.Provider
      value={
        store
          ? { store, tag: currentLocation.tag, address: currentLocation.address }
          : null
      }
    >
      {children}
    </NearestStoreContext.Provider>
  );
}

export function StorePhone({ fallback }: { fallback: string }) {
  const store = useContext(NearestStoreContext)?.store;
  const phone = store?.phone || fallback;
  return (
    <>
      <a
        href={`tel:${phone.replace(/[^\d+]/g, "")}`}
        className="text-[var(--gold)] hover:underline"
      >
        {phone}
      </a>
      {store && ` (${store.name})`}
    </>
  );
}

interface StoreLocationProps {
  fallbackAddress: string;
  fallbackLink: string;
  fallbackMap: string;
}

export function StoreLocation({
  fallbackAddress,
  fallbackLink,
  fallbackMap,
}: StoreLocationProps) {
  const match = useContext(NearestStoreContext);
  const store = match?.store;

  const place =
    store && (store.latitude || store.longitude)
      ? `${store.latitude},${store.longitude}`
      : encodeURIComponent(store?.address ?? "");
  const link = store
    ? store.directionsUrl ||
      `https://www.google.com/maps/search/?api=1&query=${place}`
    : fallbackLink;
  const map = store
    ? `https://www.google.com/maps?q=${place}&z=15&output=embed`
    : fallbackMap;

  return (
    <>
      <p>
        <strong>{store?.name ?? "Clean7"}</strong>
      </p>
      {match && (
        <p className="text-[14px]">
          Nearest store for your {match.tag.toLowerCase()} location:{" "}
          {match.address}
        </p>
      )}
      <a
        href={link}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-start gap-[12px] mb-[32px] text-[var(--ink-soft)] hover:text-[var(--ink)] transition-colors cursor-pointer"
      >
        <p>{store?.address ?? fallbackAddress}</p>
      </a>

      <div className="mt-6 overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--card)] shadow-sm">
        <iframe
          title={`${store?.name ?? "Clean7"} location on Google Maps`}
          src={map}
          className="aspect-[16/10] min-h-[260px] w-full border-0 sm:min-h-[340px] md:min-h-[400px]"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      </div>
    </>
  );
}
