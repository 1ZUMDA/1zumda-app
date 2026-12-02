import type { AdvisorContext } from '../domain/advisor';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

/**
 * Maslahatchi serveri. Claude kaliti faqat serverda turadi, ilovada emas.
 * Telefon USB orqali: `adb reverse tcp:8787 tcp:8787`. Haqiqiy server: EXPO_PUBLIC_ADVISOR_URL.
 */
const URL = process.env.EXPO_PUBLIC_ADVISOR_URL ?? 'http://localhost:8787';
const APP_KEY = process.env.EXPO_PUBLIC_ADVISOR_KEY ?? '';

export type AdvisorError = 'network' | 'busy' | 'refused' | 'server';

export class AdvisorFailure extends Error {
  constructor(public reason: AdvisorError) {
    super(reason);
  }
}

/** Oxirgi xabarlar yetarli: uzun tarix keraksiz xarajat. */
const KEEP = 12;

export async function askAdvisor(p: {
  messages: ChatMessage[];
  context: AdvisorContext;
  language: string;
  signal?: AbortSignal;
}): Promise<string> {
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), 70_000);
  p.signal?.addEventListener('abort', () => timeout.abort());
  try {
    const res = await fetch(`${URL}/chat`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(APP_KEY ? { 'x-app-key': APP_KEY } : {}) },
      body: JSON.stringify({
        messages: p.messages.slice(-KEEP),
        context: p.context,
        language: p.language,
      }),
      signal: timeout.signal,
    });
    if (res.status === 429 || res.status === 503) throw new AdvisorFailure('busy');
    if (!res.ok) throw new AdvisorFailure('server');
    const data = (await res.json()) as { reply: string | null; refused?: boolean };
    if (data.refused) throw new AdvisorFailure('refused');
    if (!data.reply) throw new AdvisorFailure('server');
    return data.reply;
  } catch (error) {
    if (error instanceof AdvisorFailure) throw error;
    throw new AdvisorFailure('network');
  } finally {
    clearTimeout(timer);
  }
}
