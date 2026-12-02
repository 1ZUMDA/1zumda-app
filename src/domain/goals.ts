import { convert, UZS_PER_UNIT } from '../services/rates';
import type { Currency, Goal } from './types';

export const GOAL_ICONS = ['car', 'home', 'airplane', 'school', 'gift', 'phone', 'wallet'] as const;

/** Yig'ilgan ulush 0–100 oralig'ida (maqsaddan oshsa ham 100). */
export function goalProgress(goal: Pick<Goal, 'saved' | 'target'>) {
  const pct = goal.target > 0 ? Math.min(100, Math.floor((goal.saved / goal.target) * 100)) : 0;
  return {
    pct,
    remaining: Math.max(0, goal.target - goal.saved),
    done: goal.target > 0 && goal.saved >= goal.target,
  };
}

/** Muddatgacha qolgan to'liq oylar (kamida 1, muddat o'tgan bo'lsa 0). */
export function monthsLeft(deadline: string, now: Date): number {
  const d = new Date(deadline);
  const months = (d.getFullYear() - now.getFullYear()) * 12 + (d.getMonth() - now.getMonth());
  return d < now ? 0 : Math.max(1, months);
}

/** Muddatga yetish uchun oyiga qancha yig'ish kerak. Muddatsiz yoki bajarilgan bo'lsa null. */
export function monthlyNeed(goal: Goal, now: Date): number | null {
  if (!goal.deadline) return null;
  const { remaining, done } = goalProgress(goal);
  const months = monthsLeft(goal.deadline, now);
  if (done || months === 0) return null;
  return Math.ceil(remaining / months);
}

/** Karta valyutasida yechiladigan summa: yuqoriga yaxlitlanadi, bank kam yechmaydi. */
export function convertUp(amount: number, from: Currency, to: Currency): number {
  if (from === to) return amount;
  return Math.ceil((amount * UZS_PER_UNIT[from]) / UZS_PER_UNIT[to]);
}

/** Omonatga qo'shish (musbat) yoki yechish (manfiy). Yechish yig'ilgandan ko'p bo'lmaydi. */
export function applyMove(
  goal: Goal,
  delta: number,
  entry: { id: string; date: string; accountId?: string },
) {
  const applied = delta >= 0 ? delta : -Math.min(-delta, goal.saved);
  if (applied === 0) return { goal, applied: 0 };
  return {
    applied,
    goal: {
      ...goal,
      saved: goal.saved + applied,
      entries: [{ ...entry, amount: applied }, ...goal.entries],
    },
  };
}

/** Karta balansiga ta'siri: qo'shishda yechiladi (yuqoriga), yechishda qaytadi (pastga). */
export function cardDelta(applied: number, from: Currency, card: Currency): number {
  return applied >= 0 ? -convertUp(applied, from, card) : convert(-applied, from, card);
}

/** Davr ichidagi sof omonat (qo'shilgan - yechilgan), baza valyutasida. */
export function savedInPeriod(goals: Goal[], base: Currency, from: Date, to: Date): number {
  return goals
    .flatMap((g) => g.entries.map((e) => ({ e, currency: g.currency })))
    .filter(({ e }) => {
      const d = new Date(e.date);
      return d >= from && d < to;
    })
    .reduce(
      (sum, { e, currency }) =>
        sum + (e.amount >= 0 ? 1 : -1) * convert(Math.abs(e.amount), currency, base),
      0,
    );
}
