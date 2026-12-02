import { create } from 'zustand';

/** Qulf holati xotirada turadi (saqlanmaydi): ilova ochilganda har doim qulflangan. */
export const useLock = create<{ locked: boolean; lock(): void; unlock(): void }>((set) => ({
  locked: true,
  lock: () => set({ locked: true }),
  unlock: () => set({ locked: false }),
}));
