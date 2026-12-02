import type { Relation, ShareKind } from '../domain/types';

export const colors = {
  bg: '#F4F7F6',
  card: '#FFFFFF',
  text: '#0B1F1C',
  muted: '#728480',
  primary: '#0E7C6F',
  primaryDark: '#06302C',
  primarySoft: '#E2F4F0',
  accent: '#C8F36A',
  onDark: '#FFFFFF',
  onDarkMuted: '#B4DDD5',
  danger: '#C8372D',
  dangerSoft: '#FDEDEB',
  success: '#138A4A',
  border: '#E6EDEB',
};

export const gradients = {
  hero: ['#04241F', '#0A5A4F', '#119D82'],
  primary: ['#0B6B60', '#13A185'],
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
