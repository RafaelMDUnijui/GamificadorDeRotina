import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateTask, validateAuth, payload } from '../src/lib/validate.js';
import { progress, streak, bestStreak, weekDays } from '../src/lib/streak.js';
process.env.EXPO_PUBLIC_API_URL = 'https://example.test';
const { api, setNetworkFailure } = await import('../src/lib/api.js');
const valid = { name: 'Estudar inglês', category: 'Estudos', frequency: 'weekly', target: '4', time: '19:00', plan: '', days: ['mon'] };
test('valid form and numeric payload', () => { assert.deepEqual(validateTask(valid), {}); assert.equal(payload(valid).target, 4); });
test('invalid required fields, limits and time', () => { const e = validateTask({ ...valid, name: 'a', category: '', target: 8, time: '25:90', plan: 'a'.repeat(301) }); assert.deepEqual(Object.keys(e), ['name', 'category', 'target', 'time', 'plan']); });
test('registration validation', () => { assert.deepEqual(Object.keys(validateAuth({ name: 'a', email: 'x', password: '123', confirm: '4' }, true)), ['name', 'email', 'password', 'confirm']); });
test('streak with yesterday and day before', () => { const t = { frequency: 'daily', target: 1, checkins: ['2026-12-01', '2026-11-30'] }; assert.equal(progress(t, '2026-12-02'), 0); assert.equal(streak(t, '2026-12-02'), 2); assert.equal(bestStreak(t, '2026-12-02'), 2); assert.equal(weekDays(t, '2026-12-02').length, 7); });
test('HTTP contract and failure recovery (mock fetch)', async () => { const old = global.fetch, calls = []; global.fetch = async (url, options) => { calls.push([url, options.method, options.body]); if (url.includes('.invalid'))
    throw new TypeError('Network error'); if (options.method === 'DELETE')
    return new Response(null, { status: 204 }); return Response.json(options.method === 'GET' ? [] : { id: '1' }); }; try {
    await api.list();
    await api.create(payload(valid));
    await api.update('1', payload(valid));
    await api.toggle('1', '2026-12-02');
    await api.remove('1');
    assert.deepEqual(calls.map(c => c[1]), ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
    setNetworkFailure(true);
    await assert.rejects(api.list(), e => e.message.includes('Falha de comunicação'));
    setNetworkFailure(false);
    assert.deepEqual(await api.list(), []);
}
finally {
    global.fetch = old;
    setNetworkFailure(false);
} });
