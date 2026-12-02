import type { GoalIcon, Relation, ShareKind, TaxKind, UtilityKind } from '../domain/types';

export const colors = {
  bg: '#F0F4EC',
  card: '#FFFFFF',
  text: '#0A140E',
  ink: '#0A140E',
  muted: '#6B7A70',
  primary: '#1F9D4B',
  primaryDark: '#07120B',
  primarySoft: '#E5F4D8',
  accent: '#C4F561',
  onDark: '#FFFFFF',
  onDarkMuted: '#A5C4AF',
  danger: '#D23B2E',
  dangerSoft: '#FDECEA',
  warn: '#B86E00',
  warnSoft: '#FFF1D2',
  success: '#1F9D4B',
  border: '#E4EADF',
};

export const gradients = {
  hero: ['#050D08', '#0D2717', '#1B5430'],
  primary: ['#CFF77E', '#86E06C'],
  lime: ['#D6F98B', '#7FD96B'],
} as const;

export const shareMeta = {
  family: { icon: 'people', color: '#0F766E' },
  parents: { icon: 'heart', color: '#DB5A7B' },
  other: { icon: 'pricetag', color: '#7C6BD6' },
  self: { icon: 'wallet', color: '#E08A1E' },
  safe: { icon: 'lock-closed', color: '#2F7FD1' },
} as const satisfies Record<ShareKind, { icon: string; color: string }>;

export const relationMeta = {
  family: { icon: 'people', color: '#0F766E' },
  father: { icon: 'man', color: '#2F6FB0' },
  mother: { icon: 'woman', color: '#DB5A7B' },
  child: { icon: 'happy', color: '#E08A1E' },
  relative: { icon: 'person-add', color: '#7C6BD6' },
  parents: { icon: 'heart', color: '#DB5A7B' },
  other: { icon: 'person', color: '#6B7C78' },
} as const satisfies Record<Relation, { icon: string; color: string }>;

export const utilityMeta = {
  electricity: { icon: 'flash', color: '#E5A100' },
  gas: { icon: 'flame', color: '#E2693A' },
  water: { icon: 'water', color: '#2F8FD6' },
  trash: { icon: 'trash', color: '#6F8B5E' },
  heating: { icon: 'thermometer', color: '#D2503F' },
  internet: { icon: 'wifi', color: '#7C6BD6' },
} as const satisfies Record<UtilityKind, { icon: string; color: string }>;

export const taxMeta = {
  land: { icon: 'leaf', color: '#4F9A3C' },
  property: { icon: 'business', color: '#2F7FD1' },
  vehicle: { icon: 'car', color: '#6B7C78' },
  income: { icon: 'cash', color: '#1F9D4B' },
} as const satisfies Record<TaxKind, { icon: string; color: string }>;

export const goalMeta = {
  car: { icon: 'car-sport', color: '#2F7FD1' },
  home: { icon: 'home', color: '#1F9D4B' },
  airplane: { icon: 'airplane', color: '#7C6BD6' },
  school: { icon: 'school', color: '#E5A100' },
  gift: { icon: 'gift', color: '#DB5A7B' },
  phone: { icon: 'phone-portrait', color: '#2F8FD6' },
  wallet: { icon: 'wallet', color: '#E2693A' },
} as const satisfies Record<GoalIcon, { icon: string; color: string }>;
