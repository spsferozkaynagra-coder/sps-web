/**
 * Pakistani mobile number normalizer and WhatsApp click-to-chat URL builder
 * for parents missing Gmail addresses or urgent fee/attendance notices.
 */

export function normalizePkPhone(raw?: string | null): string {
  const digits = String(raw || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('92') && digits.length >= 11) return digits;
  if (digits.startsWith('0') && digits.length === 11) return `92${digits.slice(1)}`;
  if (digits.startsWith('3') && digits.length === 10) return `92${digits}`;
  return digits.length >= 10 ? digits : '';
}

export function buildWhatsAppUrl(phone: string | null | undefined, message: string): string | null {
  const normalized = normalizePkPhone(phone);
  if (!normalized) return null;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
