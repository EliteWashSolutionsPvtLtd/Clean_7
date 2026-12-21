// // Reverse geocoding via OpenStreetMap Nominatim (free, no API key).
// // Usage policy: max ~1 request/second, light use only. For production traffic
// // swap this for your own geocoder / a paid provider (Google, Mapbox, MapTiler…).

// export interface ReverseGeocodeResult {
//   line1: string;
//   line2: string;
//   city: string;
//   state: string;
//   postalCode: string;
//   country: string;
// }

// type NominatimAddress = Record<string, string | undefined>;

// export async function reverseGeocode(
//   lat: number,
//   lng: number,
//   signal?: AbortSignal,
// ): Promise<ReverseGeocodeResult | null> {
//   const url =
//     "https://nominatim.openstreetmap.org/reverse" +
//     `?format=jsonv2&addressdetails=1&zoom=18&accept-language=en&lat=${lat}&lon=${lng}`;

//   const res = await fetch(url, { signal });
//   if (!res.ok) throw new Error(`Reverse geocode failed (${res.status})`);

//   const json = (await res.json()) as {
//     address?: NominatimAddress;
//     display_name?: string;
//   };
//   const a = json.address;
//   if (!a) return null;

//   const road = a.road || a.pedestrian || a.footway || a.path || "";
//   const line1 =
//     [a.house_number, road].filter(Boolean).join(" ") ||
//     (json.display_name ?? "").split(",")[0].trim();

//   return {
//     line1,
//     line2: a.neighbourhood || a.suburb || a.quarter || a.city_district || "",
//     city:
//       a.city ||
//       a.town ||
//       a.village ||
//       a.municipality ||
//       a.county ||
//       a.state_district ||
//       "",
//     state: a.state || "",
//     postalCode: a.postcode || "",
//     country: a.country || "",
//   };
// }


// Reverse geocoding via OpenStreetMap Nominatim (free, no API key).
// Usage policy: max ~1 request/second, light use only. For production traffic
// swap this for your own geocoder / a paid provider (Google, Mapbox, MapTiler…).

export interface ReverseGeocodeResult {
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

type NominatimAddress = Record<string, string | undefined>;

export async function reverseGeocode(
  lat: number,
  lng: number,
  signal?: AbortSignal,
): Promise<ReverseGeocodeResult | null> {
  const url =
    "https://nominatim.openstreetmap.org/reverse" +
    `?format=jsonv2&addressdetails=1&zoom=18&accept-language=en&lat=${lat}&lon=${lng}`;

  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Reverse geocode failed (${res.status})`);

  const json = (await res.json()) as {
    address?: NominatimAddress;
    display_name?: string;
  };
  const a = json.address;
  if (!a) return null;

  const road = a.road || a.pedestrian || a.footway || a.path || "";
  const line1 =
    [a.house_number, road].filter(Boolean).join(" ") ||
    (json.display_name ?? "").split(",")[0].trim();

  return {
    line1,
    line2: a.neighbourhood || a.suburb || a.quarter || a.city_district || "",
    city:
      a.city ||
      a.town ||
      a.village ||
      a.municipality ||
      a.county ||
      a.state_district ||
      "",
    state: a.state || "",
    postalCode: a.postcode || "",
    country: a.country || "",
  };
}
export interface ForwardGeocodeInput {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

async function searchNominatim(
  params: Record<string, string>,
  signal?: AbortSignal,
): Promise<{ latitude: number; longitude: number } | null> {
  const qs = new URLSearchParams({
    format: "jsonv2",
    limit: "1",
    "accept-language": "en",
    ...params,
  });
  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?${qs.toString()}`,
    { signal },
  );
  if (!res.ok) throw new Error(`Forward geocode failed (${res.status})`);
  const rows = (await res.json()) as { lat?: string; lon?: string }[];
  const lat = Number(rows[0]?.lat);
  const lon = Number(rows[0]?.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  return { latitude: lat, longitude: lon };
}

/**
 * Address -> coordinates. Tries the most specific query first, then relaxes
 * (street + city, then PIN code, then city) so a slightly-off street name still
 * yields an approximate point. Returns null if nothing matches.
 */
export async function forwardGeocode(
  a: ForwardGeocodeInput,
  signal?: AbortSignal,
): Promise<{ latitude: number; longitude: number } | null> {
  const attempts: Record<string, string>[] = [
    {
      q: [a.line1, a.line2, a.city, a.state, a.postalCode, a.country]
        .filter(Boolean)
        .join(", "),
    },
    { q: [a.line1, a.city, a.state, a.country].filter(Boolean).join(", ") },
    { postalcode: a.postalCode, country: a.country },
    { q: [a.city, a.state, a.country].filter(Boolean).join(", ") },
  ];
  for (let i = 0; i < attempts.length; i++) {
    if (signal?.aborted) return null;
    const hit = await searchNominatim(attempts[i], signal);
    if (hit) return hit;
    if (i < attempts.length - 1) await new Promise((r) => setTimeout(r, 1100)); // Nominatim: ~1 req/s
  }
  return null;
}

/** India PIN code -> { city (district), state } via India Post (free, no key). */
export async function lookupPincode(
  pin: string,
  signal?: AbortSignal,
): Promise<{ city: string; state: string } | null> {
  if (!/^[1-9]\d{5}$/.test(pin)) return null;
  const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`, {
    signal,
  });
  if (!res.ok) throw new Error(`PIN lookup failed (${res.status})`);
  const json = (await res.json()) as {
    Status?: string;
    PostOffice?: { District?: string; State?: string }[] | null;
  }[];
  const po = json?.[0]?.Status === "Success" ? json[0].PostOffice?.[0] : null;
  if (!po?.State) return null;
  return { city: po.District ?? "", state: po.State };
}