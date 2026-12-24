import test from 'node:test';
import assert from 'node:assert/strict';
import { ticketApi } from '../src/api/support/tickets.js';
import { actionsFor, referralTypes, referralReferences, referralStatus } from '../src/contracts/support/tickets.js';

test('referral submission uses the opened version and only explicitly selected evidence', async t => {
  const api = ticketApi({ baseUrl: '/api/v1', getAccessToken: () => 'sample' });
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ state: 'PENDING' }));
  const ticket = { id: 'a/b', version: 2, fileIds: ['one', 'two'] };
  await api.evidence({ id: ticket.id, page: 2 });
  await api.refer(ticket, {
    caseType: 'WARRANTY', reason: ' Review ', reference: ' B17 ', caseIdHint: ' ',
    evidenceIds: ['two'], expectedVersion: 7, state: 'LINKED',
  });
  await api.referrals({ id: ticket.id, page: 1 });
  const [files, submission, history] = fetch.mock.calls.map(call => call.arguments);
  assert.equal(files[0], '/api/v1/support/tickets/a%2Fb/referrals/evidence?page=2&size=5');
  assert.equal(submission[0], '/api/v1/support/tickets/a%2Fb/referrals');
  assert.equal(submission[1].method, 'POST');
  assert.deepEqual(JSON.parse(submission[1].body), {
    caseType: 'WARRANTY', reason: 'Review', reference: 'B17', evidenceIds: ['two'], expectedVersion: 2,
  });
  assert.equal(history[0], '/api/v1/support/tickets/a%2Fb/referrals?page=1&size=4');
});

test('only a returned referral enables the assigned officer to resume', () => {
  const ticket = { status: 'REFERRED_TO_ADMIN' };
  assert.deepEqual(actionsFor(ticket, true), []);
  for (const state of ['PENDING', 'LINKED']) assert.deepEqual(actionsFor(ticket, true, { state }), []);
  const returned = { state: 'DISPOSITION_RECORDED' };
  assert.deepEqual(actionsFor(ticket, false, returned), []);
  assert.equal(actionsFor(ticket, true, returned)[0].to, 'IN_PROGRESS');
  assert.equal(referralStatus(returned.state), 'Returned to support');
  assert.equal(new Set(referralTypes).size, 8);
  assert.equal(referralReferences.SUSPENSION_APPEAL, 'Suspension reference');
});
