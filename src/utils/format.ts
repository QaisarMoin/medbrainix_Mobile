import { QUEUE_STATUS_COLORS, STATUS_COLORS } from '@/constants/theme';
import type { Patient, Vitals } from '@/types/models';

export const inr = (value?: number | string | null): string => {
  const amount = Number(value ?? 0);
  if (!Number.isFinite(amount)) return '₹0';
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(amount)}`;
};

export const compactNumber = (value?: number | null): string => {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return '0';
  if (n >= 10000000) return `${(n / 10000000).toFixed(1).replace(/\.0$/, '')}Cr`;
  if (n >= 100000) return `${(n / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(n);
};

export const formatDate = (value?: string | Date | null): string => {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateShort = (value?: string | Date | null): string => {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

export const formatTime = (value?: string | Date | null): string => {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
};

export const formatDateTime = (value?: string | Date | null): string => {
  if (!value) return '—';
  return `${formatDate(value)} · ${formatTime(value)}`;
};

export const relativeDay = (value?: string | Date | null): string => {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const today = new Date();
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((startOf(today) - startOf(date)) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff > 1 && diff < 7) return `${diff} days ago`;
  return formatDate(date);
};

export const initials = (name?: string | null): string => {
  if (!name) return '?';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
};

const AVATAR_COLORS = [
  '#f59e0b',
  '#ec4899',
  '#8b5cf6',
  '#6366f1',
  '#06b6d4',
  '#10b981',
  '#f43f5e',
];

export const avatarColor = (name?: string | null): string => {
  if (!name) return '#6366f1';
  return AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];
};

export const maskPhone = (phone?: string | null): string => {
  if (!phone) return '—';
  if (phone.length < 5) return 'XXXXX';
  return `${phone.slice(0, 5)}XXXXX`;
};

export const patientStatusMeta = (status?: string | null) => {
  const key = (status || 'active') as keyof typeof STATUS_COLORS;
  return STATUS_COLORS[key] ?? STATUS_COLORS.active;
};

export const queueStatusMeta = (status?: string | null) =>
  QUEUE_STATUS_COLORS[status || ''] ?? {
    bg: '#f4f4f5',
    fg: '#52525b',
    label: status ? status.replace(/\b\w/g, (c) => c.toUpperCase()) : 'Unknown',
  };

export const VITALS_CONFIG = [
  { key: 'bp', label: 'BP', unit: 'mmHg' },
  { key: 'pulse_rate', label: 'Pulse', unit: 'bpm' },
  { key: 'temperature', label: 'Temp', unit: '°F' },
  { key: 'spo2', label: 'SpO2', unit: '%' },
  { key: 'sugar', label: 'Sugar', unit: 'mg/dL' },
  { key: 'weight', label: 'Weight', unit: 'kg' },
] as const;

export type VitalsKey = (typeof VITALS_CONFIG)[number]['key'];

export const vitalsSummary = (vitals?: Vitals | null, max = 3): string => {
  if (!vitals) return '';
  return VITALS_CONFIG.filter((item) => vitals[item.key])
    .slice(0, max)
    .map((item) => `${item.label} ${vitals[item.key]}${item.unit ? ` ${item.unit}` : ''}`)
    .join(' · ');
};

export const presentVitals = (vitals?: Vitals | null) =>
  VITALS_CONFIG.filter((item) => Boolean(vitals?.[item.key]));

export const ageLabel = (patient?: Pick<Patient, 'age'> | null): string => {
  const age = patient?.age;
  if (age === null || age === undefined || age === '') return 'Age not set';
  return `${age} yrs`;
};

export const genderLabel = (gender?: string | null): string => {
  if (!gender) return '—';
  return gender.charAt(0).toUpperCase() + gender.slice(1);
};

export const titleCase = (value?: string | null): string => {
  if (!value) return '';
  return value.replace(/\b\w/g, (c) => c.toUpperCase());
};

export const truncate = (value: string, length = 80): string =>
  value.length > length ? `${value.slice(0, length - 1)}…` : value;