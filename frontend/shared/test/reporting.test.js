import test from 'node:test';
import assert from 'node:assert/strict';
import { ticketApi } from '../src/api/support/tickets.js';
import { durationLabel, nextDeadline, timingRows } from '../src/contracts/support/tickets.js';

const api = ticketApi({ baseUrl: '/api/v1/', getAccessToken: () => 'officer' });

test('report routes use the caller token and ignore scope, account and pagination overrides', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ total: 0 }));
  const { signal } = new AbortController();
  await api.reportingCategories(null, signal);
  await api.dashboard({ scope: 'all', categoryId: '' }, signal);
  await api.analytics({
    from: '2026-02-01', to: '2026-02-12', categoryId: 'a&b', priority: 'HIGH', accountId: 'other', page: 2,
  }, signal);
  assert.deepEqual(fetch.mock.calls.map(call => call.arguments[0]), [
    '/api/v1/support/reporting-categories', '/api/v1/support/dashboard',
    '/api/v1/support/analytics?from=2026-02-01&to=2026-02-12&categoryId=a%26b&priority=HIGH',
  ]);
  for (const { arguments: [, options] } of fetch.mock.calls) {
    assert.equal(options.headers.Authorization, 'Bearer officer');
    assert.equal(options.signal, signal);
  }
});

test('access loss returns an error instead of an empty report', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 403 }));
  await assert.rejects(api.dashboard(), { status: 403 });
  await assert.rejects(api.analytics(), { status: 403 });
});

test('deadlines use server flags and keep a response deadline when resolution pauses', () => {
  const due = '2026-04-10T08:00:00Z';
  assert.deepEqual(nextDeadline({ firstResponseDueAt: due, resolutionPaused: true, upcoming: true }),
    { state: 'Upcoming', target: 'First response', due });
  assert.deepEqual(nextDeadline({ resolutionDueAt: due, overdue: true }),
    { state: 'Overdue', target: 'Resolution', due });
  assert.equal(nextDeadline({ resolutionPaused: true }).state, 'Paused');
  assert.equal(nextDeadline({}).state, 'Complete');
});

test('duration display distinguishes absent, zero and multi-day measurements across reopenings', () => {
  assert.equal(durationLabel(null), '—');
  assert.equal(durationLabel(0), '0s');
  assert.equal(durationLabel(3599), '1h');
  assert.equal(durationLabel(90120), '1d 1h 2m');
  assert.deepEqual(timingRows({
    firstResponseSeconds: 0, queueWaitSeconds: 180, firstResolutionSeconds: 5400,
    resolutionCycle: 2, resolutionPaused: true, resolutionElapsedSeconds: 600,
  }), [
    ['Queue wait', '3m'], ['First response', '0s'], ['First resolution', '1h 30m'],
    ['Cycle 2 elapsed', '10m'], ['Resolution timer', 'Paused'],
  ]);
});
