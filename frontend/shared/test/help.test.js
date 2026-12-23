import test from 'node:test';
import assert from 'node:assert/strict';
import { ticketApi } from '../src/api/support/tickets.js';

const api = ticketApi({ baseUrl: '/api/v1/', getAccessToken: () => 'sample' });
const item = { id: 'a/b', version: 3, revision: 2 };

function requests(t) {
  const log = [];
  t.mock.method(globalThis, 'fetch', async (url, { method, headers, body }) => {
    assert.equal(headers.Authorization, 'Bearer sample');
    log.push([method, url, body && JSON.parse(body)]);
    return url.endsWith('/feedback') && method === 'PUT' ? new Response(null, { status: 204 }) : Response.json({});
  });
  return log;
}

test('published and management views are separate and use the Help Centre base path', async t => {
  const log = requests(t);
  await api.helpPermissions();
  await api.helpCategories('management');
  await api.articles({ q: ' A & B ', page: 2 });
  await api.article({ id: item.id, scope: 'management' });
  await api.revisions({ id: item.id, page: 1 });
  assert.deepEqual(log.map(call => call[1]), [
    '/api/v1/help/permissions', '/api/v1/help/article-categories?scope=management',
    '/api/v1/help/articles?q=A%20%26%20B&page=2&size=20',
    '/api/v1/help/articles/a%2Fb?scope=management', '/api/v1/help/articles/a%2Fb/revisions?page=1&size=20',
  ]);
});

test('management writes use the selected version and feedback uses the revision read', async t => {
  const log = requests(t);
  await api.saveHelpCategory(null, { name: 'Visits' });
  await api.saveHelpCategory('cat', { active: false });
  await api.saveArticle({}, { title: 'New' });
  await api.saveArticle(item, { title: 'Edited' });
  await api.publication(item, 'PUBLISH');
  await api.saveTemplate(item, { active: false });
  await api.vote(item, false);
  await api.rate('ticket', 5, '  ');
  assert.deepEqual(log, [
    ['POST', '/api/v1/help/article-categories', { name: 'Visits' }],
    ['PATCH', '/api/v1/help/article-categories/cat', { active: false }],
    ['POST', '/api/v1/help/articles', { title: 'New' }],
    ['PUT', '/api/v1/help/articles/a%2Fb', { title: 'Edited', expectedVersion: 3 }],
    ['POST', '/api/v1/help/articles/a%2Fb/publication', { action: 'PUBLISH', expectedVersion: 3 }],
    ['PATCH', '/api/v1/support/response-templates/a%2Fb', { active: false, expectedVersion: 3 }],
    ['PUT', '/api/v1/help/articles/a%2Fb/feedback', { helpful: false, revision: 2 }],
    ['POST', '/api/v1/support/tickets/ticket/feedback', { rating: 5 }],
  ]);
});
