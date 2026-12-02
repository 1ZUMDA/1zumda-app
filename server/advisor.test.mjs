import assert from 'node:assert/strict';
import { test } from 'node:test';

import { answer, buildRequest, createLimiter, validate } from './advisor.mjs';

const ok = { messages: [{ role: 'user', content: 'Salom' }], context: { currency: 'USD' }, language: 'ru' };

test('validate', () => {
  assert.equal(validate(ok), null);
  assert.ok(validate({ messages: [] }));
  assert.ok(validate({ messages: [{ role: 'assistant', content: 'x' }] }));
  assert.ok(validate({ messages: [{ role: 'user', content: 'x'.repeat(2001) }] }));
  assert.ok(validate({ ...ok, context: { a: 'x'.repeat(9000) } }));
});

test('buildRequest: kesh bloki barqaror, hisobot va til keyin', () => {
  const a = buildRequest(ok, { model: 'm', fallback: true });
  const b = buildRequest({ ...ok, context: { currency: 'RUB' }, language: 'en' }, { model: 'm', fallback: true });
  assert.equal(a.system[0].text, b.system[0].text);
  assert.ok(a.system[1].text.includes('rus') && a.system[1].text.includes('USD'));
  assert.equal(a.fallbacks, 'default');
  assert.equal(buildRequest(ok, { model: 'm', fallback: false }).fallbacks, undefined);
});

test('buildRequest: suhbat user xabaridan boshlanadi', () => {
  const body = { messages: [{ role: 'assistant', content: 'a' }, { role: 'user', content: 'u' }] };
  assert.deepEqual(buildRequest(body, { model: 'm' }).messages, [{ role: 'user', content: 'u' }]);
});

test('answer: matn, rad etish', async () => {
  const fake = (r) => ({ beta: { messages: { create: async () => r } }, messages: { create: async () => r } });
  const good = fake({ stop_reason: 'end_turn', content: [{ type: 'thinking' }, { type: 'text', text: ' Javob ' }] });
  assert.deepEqual(await answer(good, ok, { model: 'm', fallback: true }), { reply: 'Javob', refused: false });
  const bad = fake({ stop_reason: 'refusal', content: [] });
  assert.equal((await answer(bad, ok, { model: 'm', fallback: false })).refused, true);
});

test('limiter', () => {
  let t = 0;
  const allow = createLimiter({ perMinute: 2, perDay: 3, now: () => t });
  assert.ok(allow('a') && allow('a'));
  assert.equal(allow('a'), false);
  t = 61_000;
  assert.ok(allow('a'));
  assert.equal(allow('a'), false); // kunlik 3 ta
  assert.ok(allow('b'));
});
