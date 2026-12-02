import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

/** Hech narsa saqlanmagan bo'lsa PIN shu. Foydalanuvchi sozlamalarda o'zgartiradi. */
export const DEFAULT_PIN = '0000';
const KEY = 'zumda.pin';

type Saved = { salt: string; hash: string };

const hash = (salt: string, pin: string) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);

async function read(): Promise<Saved | null> {
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}

/** PIN hech o'zgartirilmagan: ilova hali 0000 bilan ochiladi. */
export async function isDefaultPin(): Promise<boolean> {
  return (await read()) === null;
}

export async function verifyPin(pin: string): Promise<boolean> {
  const saved = await read();
  if (!saved) return pin === DEFAULT_PIN;
  return (await hash(saved.salt, pin)) === saved.hash;
}

export async function setPin(pin: string): Promise<void> {
  const salt = Crypto.randomUUID();
  const value: Saved = { salt, hash: await hash(salt, pin) };
  await SecureStore.setItemAsync(KEY, JSON.stringify(value));
}

export async function resetPin(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY);
}
