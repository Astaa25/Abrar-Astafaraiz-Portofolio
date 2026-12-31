const idrFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

const plainNumberFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

export function formatRupiah(amount: number | bigint): string {
  const num = typeof amount === 'bigint' ? Number(amount) : amount;
  if (!Number.isFinite(num)) return 'Rp 0';
  return idrFormatter.format(Math.trunc(num));
}

export function formatPlainThousand(amount: number | string): string {
  const digits = String(amount).replace(/[^\d]/g, '');
  if (!digits) return '';
  const parsed = Number(digits);
  if (!Number.isFinite(parsed) || parsed <= 0) return digits === '0' ? '0' : '';
  return plainNumberFormatter.format(parsed);
}

export function parseRupiahDigits(raw: string | number): number {
  if (typeof raw === 'number') return Math.trunc(raw);
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return 0;
  const num = Number(digits);
  return Number.isSafeInteger(num) ? num : 0;
}

export function toBigIntAmount(raw: unknown): bigint {
  if (typeof raw === 'bigint') return raw;
  if (typeof raw === 'number' && Number.isFinite(raw)) return BigInt(Math.trunc(raw));
  if (typeof raw === 'string' && /^-?\d+$/.test(raw.trim())) return BigInt(raw.trim());
  return BigInt(0);
}

/**
 * Returns today's date in YYYY-MM-DD using Asia/Jakarta timezone so evening entries in WIB
 * never shift to the previous UTC day.
 */
export function getJakartaTodayISO(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

export function getCurrentJakartaMonthKey(): string {
  return getJakartaTodayISO().slice(0, 7);
}

export function getPreviousMonthKey(monthKey: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) return monthKey;
  let year = Number(match[1]);
  let month = Number(match[2]) - 1;
  if (month <= 0) {
    month = 12;
    year -= 1;
  }
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
}

export function computeGoalTimeline(
  targetDateISO: string | null,
  remainingAmount: number,
  todayISO: string
): { daysRemaining: number | null; suggestedMonthly: number | null } {
  if (!targetDateISO) {
    return { daysRemaining: null, suggestedMonthly: null };
  }
  const tMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(targetDateISO);
  const cMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(todayISO);
  if (!tMatch || !cMatch) {
    return { daysRemaining: null, suggestedMonthly: null };
  }

  const targetMs = Date.UTC(Number(tMatch[1]), Number(tMatch[2]) - 1, Number(tMatch[3]));
  const todayMs = Date.UTC(Number(cMatch[1]), Number(cMatch[2]) - 1, Number(cMatch[3]));
  const diffDays = Math.ceil((targetMs - todayMs) / (1000 * 60 * 60 * 24));

  if (remainingAmount <= 0) {
    return { daysRemaining: diffDays, suggestedMonthly: 0 };
  }
  if (diffDays <= 0) {
    return { daysRemaining: diffDays, suggestedMonthly: remainingAmount };
  }

  const approxMonths = Math.max(1, diffDays / 30);
  const suggestedMonthly = Math.ceil(remainingAmount / approxMonths);
  return { daysRemaining: diffDays, suggestedMonthly };
}

export function formatMonthLabel(monthKey: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) return 'Semua Periode';
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const dt = new Date(Date.UTC(year, monthIdx, 15));
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

export function formatShortDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!match) return isoDate;
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

export const WALLET_TYPE_LABELS: Record<string, string> = {
  cash: 'Tunai',
  bank: 'Rekening Bank',
  ewallet: 'E-Wallet',
  savings: 'Tabungan',
  other: 'Lainnya',
};
