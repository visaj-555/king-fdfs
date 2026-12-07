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

export function packageFromFlags(
  beverages: boolean,
  merchandise: boolean,
): CelebrationPackage {
  if (merchandise) return '600';
  if (beverages) return '400';
  return '';
}

export function flagsFromPackage(pkg: CelebrationPackage): {
  beverages: boolean;
  merchandise: boolean;
} {
  if (pkg === '600') return { beverages: false, merchandise: true };
  if (pkg === '400') return { beverages: true, merchandise: false };
  return { beverages: false, merchandise: false };
}

export function packageLabel(pkg: CelebrationPackage): string {
  if (!pkg) return '—';
  return PACKAGE_OPTIONS.find((o) => o.value === pkg)?.shortLabel ?? '—';
}

export function packageOption(pkg: CelebrationPackage) {
  if (!pkg) return null;
  return PACKAGE_OPTIONS.find((o) => o.value === pkg) ?? null;
}
