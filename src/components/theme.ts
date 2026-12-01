import type { Relation, ShareKind } from '../domain/types';

export const colors = {
  bg: '#F3F6F5',
  card: '#FFFFFF',
  text: '#0F1F1C',
  muted: '#6B7C78',
  primary: '#0F766E',
  primaryDark: '#0B3B37',
  primarySoft: '#E3F2EF',
  onDark: '#FFFFFF',
  onDarkMuted: '#A7CFC8',
  danger: '#C0362C',
  dangerSoft: '#FCEBE9',
  success: '#15803D',
  border: '#E3EAE8',
};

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
