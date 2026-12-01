import type { Currency, Transfer, TransferItem } from '../domain/types';

export interface BatchRequest {
  currency: Currency;
  total: number;
  items: TransferItem[];
  spent?: number;
  prepaid?: number;
  extra?: number;
}

/** Haqiqiy bank integratsiyasi (backend orqali) shu interfeysni amalga oshiradi. */
export interface BankAdapter {
  sendBatch(request: BatchRequest): Promise<Transfer>;
}

/** DEMO: haqiqiy pul o'tkazilmaydi. */
export const bank: BankAdapter = {
  async sendBatch(request) {
    await new Promise((resolve) => setTimeout(resolve, 900));
    return { id: `demo-${Date.now()}`, date: new Date().toISOString(), ...request };
  },
};
