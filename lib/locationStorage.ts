import type { LocalAddress } from "@/redux/slices/locationSlice";

const KEY = "clean7_local_addresses";

export function loadLocalAddresses(): LocalAddress[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalAddresses(list: LocalAddress[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* storage full / blocked — ignore */
  }
}

const SELECTED_KEY = "clean7_selected_address";

/** The address the user picked by hand — kept so a reload doesn't replace it. */
export function loadSelectedId(): string | null {
  try {
    return localStorage.getItem(SELECTED_KEY);
  } catch {
    return null;
  }
}

export function saveSelectedId(id: string | null) {
  try {
    if (id && id !== "current") localStorage.setItem(SELECTED_KEY, id);
    else localStorage.removeItem(SELECTED_KEY);
  } catch {
    /* storage full / blocked — ignore */
  }
}
