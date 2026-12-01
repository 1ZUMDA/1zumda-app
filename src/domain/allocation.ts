import type { Share } from './types';

export const FULL_PERCENT = 10000;

export type AllocationError = 'amount' | 'percentOver' | 'over' | 'noSafe';

export interface Allocated {
  share: Share;
  amount: number;
}

export type AllocationResult =
  | { ok: true; parts: Allocated[] }
  | { ok: false; error: AllocationError };

/**
 * Summani ulushlarga bo'ladi. "safe" ulushi qoldiqni (yaxlitlash bilan) oladi,
 * shuning uchun ulushlar yig'indisi har doim total ga teng.
 */
export function allocate(total: number, shares: Share[]): AllocationResult {
  if (!Number.isSafeInteger(total) || total <= 0) return { ok: false, error: 'amount' };
  if (shares.filter((s) => s.kind === 'safe').length !== 1) return { ok: false, error: 'noSafe' };

  const others = shares.filter((s) => s.kind !== 'safe');
  const percent = others.reduce((sum, s) => sum + (s.mode === 'percent' ? s.value : 0), 0);
  if (percent > FULL_PERCENT) return { ok: false, error: 'percentOver' };

  const amountOf = (s: Share) =>
    s.mode === 'fixed' ? s.value : Math.floor((total * s.value) / FULL_PERCENT);
  const used = others.reduce((sum, s) => sum + amountOf(s), 0);
  if (used > total) return { ok: false, error: 'over' };

  return {
    ok: true,
    parts: shares.map((share) => ({
      share,
      amount: share.kind === 'safe' ? total - used : amountOf(share),
    })),
  };
}
