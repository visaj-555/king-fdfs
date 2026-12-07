import type { CelebrationPackage } from '../types';

export type { CelebrationPackage };

export const PACKAGE_OPTIONS: {
  value: Exclude<CelebrationPackage, ''>;
  label: string;
  shortLabel: string;
  description: string;
  ticketLines: string[];
}[] = [
  {
    value: '400',
    label: '₹400 — Ticket + Cake + Celebration Activities',
    shortLabel: '₹400',
    description: 'Ticket + Cake + Celebration Activities',
    ticketLines: ['Ticket', 'Cake', 'Celebration Activities'],
  },
  {
    value: '600',
    label: '₹600 — Ticket + Merchandise + Cake + Celebration Activities',
    shortLabel: '₹600',
    description: 'Ticket + Merchandise + Cake + Celebration Activities',
    ticketLines: ['Ticket', 'Merchandise', 'Cake', 'Celebration Activities'],
  },
];

export function normalizeCelebrationPackage(value: unknown): CelebrationPackage {
  if (value === '400' || value === '600') return value;
  return '';
}

export function packageLabel(pkg: CelebrationPackage): string {
  if (!pkg) return '—';
  return PACKAGE_OPTIONS.find((o) => o.value === pkg)?.shortLabel ?? '—';
}

export function packageOption(pkg: CelebrationPackage) {
  if (!pkg) return null;
  return PACKAGE_OPTIONS.find((o) => o.value === pkg) ?? null;
}
