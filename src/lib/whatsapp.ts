import { Capacitor } from '@capacitor/core';
import type { BookEntry, BookPaymentProfile } from '../types';
import { formatDate } from './formatters';
import { HunterAlarm } from './hunter-alarm-plugin';

export interface NormalizedPhone {
  valid: boolean;
  digits: string; // e.g. '919876543210'
  display: string; // e.g. '+91 98765 43210'
}

/**
 * Normalizes a WhatsApp phone input into clean international digits (defaults 10-digit Indian numbers to +91).
 */
export function normalizeWhatsAppPhone(rawInput?: string | null): NormalizedPhone {
  if (!rawInput) return { valid: false, digits: '', display: '' };
  let digits = String(rawInput).replace(/\D/g, '');
  // Strip international 00 prefix or leading trunk 0 on local 11-digit numbers
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);

  if (digits.length === 10) {
    const full = `91${digits}`;
    return {
      valid: true,
      digits: full,
      display: `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`,
    };
  }

  if (digits.length === 12 && digits.startsWith('91')) {
    const local = digits.slice(2);
    return {
      valid: true,
      digits,
      display: `+91 ${local.slice(0, 5)} ${local.slice(5)}`,
    };
  }

  if (digits.length >= 10 && digits.length <= 15) {
    return {
      valid: true,
      digits,
      display: `+${digits}`,
    };
  }

  return { valid: false, digits, display: rawInput.trim() };
}

export interface ResolvedPaymentInfo {
  hasLinkOrUpi: boolean;
  payLink?: string;
  upiId?: string;
}

/**
 * Builds either a direct custom HTTPS payment link or a pre-filled UPI pay link (`upi://pay?...&am=<pending>`).
 */
export function resolvePaymentLinkForEntry(
  entryPaymentLink: string | undefined,
  profile: BookPaymentProfile,
  amount: number,
  reason?: string
): ResolvedPaymentInfo {
  const candidate = (entryPaymentLink || '').trim() || (profile.defaultPaymentLink || '').trim();
  const profileUpi = (profile.upiId || '').trim();
  const payee = (profile.payeeName || 'Leena Mundhada').trim();
  const safeAmt = Math.max(1, Math.round(amount * 100) / 100);
  const amtParam = Number.isInteger(safeAmt) ? String(safeAmt) : safeAmt.toFixed(2);
  const txnNote = (reason || `Payment return to ${payee}`).slice(0, 60);

  if (candidate) {
    if (/^https?:\/\//i.test(candidate)) {
      return {
        hasLinkOrUpi: true,
        payLink: candidate,
        upiId: profileUpi || undefined,
      };
    }

    if (/^upi:\/\//i.test(candidate)) {
      return {
        hasLinkOrUpi: true,
        payLink: candidate,
        upiId: profileUpi || undefined,
      };
    }

    // If user typed a UPI ID (e.g. name@okaxis) or domain without https://
    if (candidate.includes('@')) {
      const upiUrl = `upi://pay?pa=${encodeURIComponent(candidate).replace(/%40/g, '@')}&pn=${encodeURIComponent(payee)}&am=${amtParam}&cu=INR&tn=${encodeURIComponent(txnNote)}`;
      return {
        hasLinkOrUpi: true,
        payLink: upiUrl,
        upiId: candidate,
      };
    }

    const withHttps = `https://${candidate}`;
    return {
      hasLinkOrUpi: true,
      payLink: withHttps,
      upiId: profileUpi || undefined,
    };
  }

  if (profileUpi && profileUpi.includes('@')) {
    const upiUrl = `upi://pay?pa=${encodeURIComponent(profileUpi).replace(/%40/g, '@')}&pn=${encodeURIComponent(payee)}&am=${amtParam}&cu=INR&tn=${encodeURIComponent(txnNote)}`;
    return {
      hasLinkOrUpi: true,
      payLink: upiUrl,
      upiId: profileUpi,
    };
  }

  return { hasLinkOrUpi: false };
}

/**
 * Generates clean personalized WhatsApp recovery message with exact due amount and payment link.
 */
export function buildWhatsAppReminderMessage(
  entry: BookEntry,
  profile: BookPaymentProfile,
  overridePaymentLink?: string
): { message: string; paymentInfo: ResolvedPaymentInfo } {
  const pendingStr = entry.pending_amount.toLocaleString('en-IN');
  const principalStr = entry.principal_amount.toLocaleString('en-IN');
  const recoveredStr = entry.recovered_amount.toLocaleString('en-IN');
  const paymentInfo = resolvePaymentLinkForEntry(
    overridePaymentLink ?? entry.payment_link,
    profile,
    entry.pending_amount,
    entry.reason
  );

  const lines: string[] = [
    `Namaste ${entry.person_name} ji 🙏`,
    '',
    `Payment Reminder: Aapko *₹${pendingStr}* dene baki hain.`,
    `• Total Given: ₹${principalStr} (${formatDate(entry.given_date, 'medium')})`,
  ];

  if (entry.recovered_amount > 0) {
    lines.push(`• Recovered: ₹${recoveredStr}`);
  }
  if (entry.due_date) {
    lines.push(`• Return Due Date: ${formatDate(entry.due_date, 'medium')}`);
  }
  if (entry.reason) {
    lines.push(`• Note: ${entry.reason}`);
  }

  if (paymentInfo.payLink || paymentInfo.upiId) {
    lines.push('');
    lines.push(`*Pay ₹${pendingStr} — Link ye hai:*`);
    if (paymentInfo.payLink) {
      lines.push(paymentInfo.payLink);
    }
    if (paymentInfo.upiId) {
      lines.push(`UPI ID: ${paymentInfo.upiId}`);
    }
  }

  lines.push('');
  lines.push('Payment karne ke baad screenshot bhej dena. Thank you!');

  return {
    message: lines.join('\n'),
    paymentInfo,
  };
}

/**
 * Launches WhatsApp directly to the contact's WhatsApp chat (`wa.me/<digits>?text=...`).
 * Uses native Android Intent targeting WhatsApp when running inside the Capacitor Android app.
 */
export async function launchDirectWhatsApp(
  phoneInput: string,
  message: string
): Promise<{ launched: boolean; method: 'native' | 'web' | 'clipboard'; displayPhone: string }> {
  const normalized = normalizeWhatsAppPhone(phoneInput);
  if (!normalized.valid) {
    throw new Error('Valid 10-digit WhatsApp number is required.');
  }

  if (Capacitor.isNativePlatform()) {
    try {
      const res = await HunterAlarm.openWhatsAppChat({
        phone: normalized.digits,
        message,
      });
      if (res?.opened) {
        return { launched: true, method: 'native', displayPhone: normalized.display };
      }
    } catch (err) {
      console.warn('Native WhatsApp intent fallback to wa.me:', err);
    }
  }

  const waUrl = `https://wa.me/${normalized.digits}?text=${encodeURIComponent(message)}`;
  if (typeof window !== 'undefined') {
    const win = window.open(waUrl, '_blank', 'noopener,noreferrer');
    if (win) {
      return { launched: true, method: 'web', displayPhone: normalized.display };
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    await navigator.clipboard.writeText(message);
    return { launched: false, method: 'clipboard', displayPhone: normalized.display };
  }

  throw new Error('Could not open WhatsApp on this device.');
}
