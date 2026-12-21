// Light sanity checks for free-text address lines. They catch keyboard-mash
// like "sfsdfsdfsdafasf…", not every bad address (a real check needs geocoding).

/** Returns an error message, or null when the line looks like a real address. */
export function validateAddressLine(
  raw: string,
  label = "Address line 1",
): string | null {
  const v = raw.trim().replace(/\s+/g, " ");
  if (v.length < 5) return `${label} is too short. Add house no. and street.`;
  if (v.length > 100) return `${label} is too long (max 100 characters).`;
  if (!/[A-Za-z0-9ऀ-ॿ]/.test(v))
    return `${label} must contain letters or numbers.`;
  if (/(.)\1{3,}/.test(v))
    return `${label} has repeated characters. Please enter a valid address.`;

  const words = v.split(" ");
  // no real word is this long
  if (words.some((w) => w.length > 20))
    return `${label} doesn't look like a valid address.`;

  // keyboard-mash: long Latin words with almost no vowels or almost all vowels
  const latinLetters = v.replace(/[^A-Za-z]/g, "");
  if (latinLetters.length >= 8) {
    const vowels = (latinLetters.match(/[aeiouAEIOU]/g) ?? []).length;
    const ratio = vowels / latinLetters.length;
    const hasDigit = /\d/.test(v);
    if (ratio < 0.15 || ratio > 0.7)
      return `${label} doesn't look like a valid address.`;
    // a single long word with no number, e.g. "sfsdfsdfsd": not a street address
    if (words.length === 1 && !hasDigit && latinLetters.length > 12)
      return `${label} doesn't look like a valid address.`;
  }
  return null;
}