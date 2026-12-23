import test from 'node:test';
import assert from 'node:assert/strict';
import { insertTemplate, messageSubmission, ticketApi } from '../src/api/support/tickets.js';

const api = ticketApi({ baseUrl: '/api/v1', getAccessToken: () => 'test' });

test('template lookup encodes the text and keeps explicit inactive filters', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ items: [] }));
  await api.templates({ q: ' A & B ', categoryId: 'category', active: false, page: 1 });
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.equal(url, '/api/v1/support/response-templates?q=A%20%26%20B&categoryId=category&active=false&page=1&size=20');
  assert.equal(options.headers.Authorization, 'Bearer test');
});

test('inserting a template preserves the draft and sends only the final edited text', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ id: 'reply' }));
  const template = { id: 'template', active: true, body: 'Which date?' };
  assert.equal(insertTemplate('Hello', { ...template, active: false }), 'Hello');
  const draft = insertTemplate('Hello', template);
  assert.equal(draft, 'Hello\n\nWhich date?');
  assert.equal(fetch.mock.callCount(), 0);
  await messageSubmission(api, 'ticket')({ body: draft.replace('date', 'booking date') });
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.equal(url, '/api/v1/support/tickets/ticket/messages');
  assert.deepEqual(JSON.parse(options.body), {
    body: 'Hello\n\nWhich booking date?', fileIds: [], requestAdditionalInfo: false,
  });
  assert.equal(template.body, 'Which date?');
});
