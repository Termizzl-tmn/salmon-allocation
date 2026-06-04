import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Banker's Rounding (round half to even).
 * Standard JS Math.round always rounds 0.5 up, which introduces bias in
 * large datasets. Banker's rounding rounds to the nearest even number.
 */
export function bankersRound(num: number, decimals: number = 2): number {
  const factor = Math.pow(10, decimals);
  const shifted = num * factor;
  const floor = Math.floor(shifted);
  const diff = shifted - floor;

  if (Math.abs(diff - 0.5) < Number.EPSILON) {
    // Exactly halfway — round to even
    return (floor % 2 === 0 ? floor : floor + 1) / factor;
  }
  return Math.round(shifted) / factor;
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatNumber(value: number, decimals = 2): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    year: '2-digit',
    month: '2-digit',
    day: '2-digit',
  });
}
