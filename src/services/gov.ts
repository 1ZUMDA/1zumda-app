import { mockDue } from '../domain/home';
import type { Dues, Tax, UtilityKind } from '../domain/types';

const SOM = 100;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Haqiqiy ulanish (provayderlar va my.soliq.uz) backend orqali shu interfeysni amalga oshiradi. */
export interface GovAdapter {
  lookupUtility(kind: UtilityKind, account: string, now: Date): Promise<Dues>;
  fetchTaxes(now: Date): Promise<Tax[]>;
  pay(request: { kind: 'utility' | 'tax'; id: string; amount: number }): Promise<{ id: string; date: string }>;
}

/** DEMO: ma'lumotlar soxta, haqiqiy to'lov o'tmaydi. */
export const gov: GovAdapter = {
  async lookupUtility(kind, account, now) {
    await wait(600);
    return mockDue(kind, account, now);
  },
  async fetchTaxes(now) {
    await wait(700);
    const day = (offset: number) =>
      new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 12).toISOString();
    const period = String(now.getFullYear());
    return [
      { id: `tax-land-${period}`, kind: 'land', period, due: 180000 * SOM, dueDate: day(-12) },
      { id: `tax-property-${period}`, kind: 'property', period, due: 640000 * SOM, dueDate: day(25) },
      { id: `tax-vehicle-${period}`, kind: 'vehicle', period, due: 0, dueDate: day(60) },
    ];
  },
  async pay() {
    await wait(900);
    return { id: `pay-${Date.now()}`, date: new Date().toISOString() };
  },
};
