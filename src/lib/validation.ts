export const VALIDATION_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  EMAIL_PATTERN: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PHONE_PATTERN: /^[0-9+\-().\s]{7,30}$/,
  DATE_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
  TIME_PATTERN: /^\d{2}:\d{2}$/,
  NAME_MIN: 2,
  NAME_MAX: 100,
  NOTES_MAX: 500,
  EMAIL_MAX: 120,
  PHONE_MIN: 7,
  PHONE_MAX: 30,
  URL_MAX: 600,
};

export function sanitizeString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return (
    trimmed.length >= 5 &&
    trimmed.length <= VALIDATION_LIMITS.EMAIL_MAX &&
    VALIDATION_LIMITS.EMAIL_PATTERN.test(trimmed)
  );
}

export function isValidPhone(phone: string): boolean {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, '');
  return (
    trimmed.length >= VALIDATION_LIMITS.PHONE_MIN &&
    trimmed.length <= VALIDATION_LIMITS.PHONE_MAX &&
    digits.length >= 7 &&
    VALIDATION_LIMITS.PHONE_PATTERN.test(trimmed)
  );
}

export function isValidHttpOrLocalUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > VALIDATION_LIMITS.URL_MAX) return false;
  return (
    trimmed.startsWith('/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  );
}

export function generateReferenceCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'LUM-';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export async function computeBookingLookupKey(
  referenceCode: string,
  email: string
): Promise<string> {
  const normalized = `${referenceCode.trim().toUpperCase()}:${email.trim().toLowerCase()}`;
  const data = new TextEncoder().encode(normalized);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  return `lk_${hex.slice(0, 32)}`;
}
