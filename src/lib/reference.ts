const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const PREFIX = 'AWARIF';

export function generateReference(now: Date = new Date()): string {
  const shifted = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  const bytes = new Uint32Array(5);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < 5; i++) {
    suffix += ALPHABET[bytes[i] % 36];
  }
  return `${PREFIX}-${y}${m}${d}-${suffix}`;
}
