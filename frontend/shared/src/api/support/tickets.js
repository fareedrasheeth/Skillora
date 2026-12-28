import { ticketQuery } from '../../contracts/support/tickets.js';
import { watchTicket } from './watchTicket.js';

export class TicketError extends Error {
  constructor(status, body) {
    const fields = body?.fieldErrors ?? {};
    const fallback = {
      401: 'Sign in again to access tickets.',
      403: 'You do not have permission for this action.',
      404: 'This ticket is no longer available.',
    };
    super(Object.values(fields).join(' ') || fallback[status] || body?.message || 'Could not load ticket data. Please retry.');
    this.status = status;
    this.code = body?.code;
    this.fields = fields;
  }
}

// Signed-out appeals never receive a ticket bearer token or use a code in a URL.
export function appealApi(baseUrl) {
  const path = baseUrl.replace(/\/+$/, '') + '/support/suspension-appeals';
  let previous;
  let key;
  async function post(suffix, headers, body) {
    let response;
    try {
      response = await fetch(path + suffix, { method: 'POST', credentials: 'omit', headers, body });
    } catch {
      throw new Error('Cannot reach support. Check your connection and try again.');
    }
    if (response.status === 202) return;
    const data = await response.json().catch(() => null);
    if (response.ok && data?.ticketStatus) return data;
    if (response.status === 413) throw new Error('Choose a smaller attachment.');
    throw new Error(Object.values(data?.fieldErrors ?? {}).join(' ') || data?.message || 'Could not process this appeal.');
  }
  return {
    async submit({ email, reference, grounds, file }) {
      const fields = { email: email.trim(), reference: reference.trim(), grounds: grounds.trim() };
      const text = JSON.stringify(fields);
      if (previous?.text !== text || previous?.file !== file) {
        previous = { text, file };
        key = globalThis.crypto?.randomUUID?.() ?? Date.now() + '-' + Math.random().toString(36).slice(2);
      }
      const form = new FormData();
      for (const [name, value] of Object.entries(fields)) form.append(name, value);
      if (file) form.append('file', file);
      await post('', { 'Idempotency-Key': key }, form);
      previous = undefined;
    },
    status: code => post('/status', { 'Content-Type': 'application/json' }, JSON.stringify({ code: code.trim() })),
  };
}

export function ticketApi({ baseUrl, getAccessToken }) {
  const base = baseUrl.replace(/\/+$/, '');
  const root = base + '/support';
  const article = id => '/help/articles/' + encodeURIComponent(id);
  const scopeQuery = scope => scope === 'management' ? '?scope=management' : '';
  const path = id => '/tickets/' + encodeURIComponent(id);

  function report(route, { from, to, categoryId, priority } = {}, signal) {
    const query = Object.entries({ from, to, categoryId, priority })
      .filter(([, value]) => value)
      .map(([key, value]) => key + '=' + encodeURIComponent(value)).join('&');
    return request(query ? route + '?' + query : route, { signal });
  }

  async function request(route, { method = 'GET', body, signal, key, form, download } = {}) {
    const token = await getAccessToken();
    if (!token) throw new TicketError(401);
    const headers = { Accept: 'application/json', Authorization: 'Bearer ' + token };
    if (download) headers.Accept = 'application/octet-stream, application/json';
    if (body) headers['Content-Type'] = 'application/json';
    if (key) headers['Idempotency-Key'] = key;

    let response;
    try {
      const url = (route.startsWith('/help/') ? base : root) + route;
      response = await fetch(url, { method, headers, signal, body: form ?? JSON.stringify(body) });
    } catch (error) {
      if (signal?.aborted) throw error;
      throw new TicketError(0, { message: 'Cannot reach support. Check your connection and retry.' });
    }
    if (response.status === 204) return;
    if (download && response.ok) {
      const disposition = response.headers.get('content-disposition') || '';
      const encoded = /filename\*=UTF-8''([^;]+)/i.exec(disposition)?.[1];
      const name = encoded ? decodeURIComponent(encoded) : /filename="([^"]+)"/i.exec(disposition)?.[1];
      const fileName = name?.split(/[/\\]/).pop()?.replace(/[\x00-\x1f]/g, '').replace(/^\.+/, '') || 'attachment';
      return { fileName, bytes: new Uint8Array(await response.arrayBuffer()) };
    }
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) throw new TicketError(response.status, data);
    return data;
  }

  return {
    reportingCategories: (_, signal) => request('/reporting-categories', { signal }),
    dashboard: (filters, signal) => report('/dashboard', filters, signal),
    analytics: (filters, signal) => report('/analytics', filters, signal),
    helpPermissions: (_, signal) => request('/help/permissions', { signal }),
    helpCategories: (scope, signal) => request('/help/article-categories' + scopeQuery(scope), { signal }),
    saveHelpCategory: (id, body) => id
      ? request('/help/article-categories/' + encodeURIComponent(id), { method: 'PATCH', body })
      : request('/help/article-categories', { method: 'POST', body }),
    articles: (query, signal) => request('/help/articles?' + contentQuery(query), { signal }),
    article: ({ id, scope }, signal) => request(article(id) + scopeQuery(scope), { signal }),
    revisions: ({ id, page }, signal) => request(article(id) + '/revisions?' + contentQuery({ page }), { signal }),
    saveArticle: ({ id, version }, body) => id
      ? request(article(id), { method: 'PUT', body: { ...body, expectedVersion: version } })
      : request('/help/articles', { method: 'POST', body }),
    publication: ({ id, version }, action) => request(article(id) + '/publication', {
      method: 'POST', body: { action, expectedVersion: version },
    }),
    vote: ({ id, revision }, helpful) => request(article(id) + '/feedback', {
      method: 'PUT', body: { helpful, revision },
    }),
    templates: (query, signal) => request('/response-templates?' + contentQuery(query), { signal }),
    saveTemplate: ({ id, version }, body) => id
      ? request('/response-templates/' + encodeURIComponent(id), {
        method: 'PATCH', body: { ...body, expectedVersion: version },
      })
      : request('/response-templates', { method: 'POST', body }),
    rate: (id, rating, comment) => request(path(id) + '/feedback', {
      method: 'POST', body: { rating, comment: comment?.trim() || undefined },
    }),
    watch: (id, refresh) => watchTicket(root, getAccessToken, id, refresh),
    conversation: (id, signal) => request(path(id) + '/conversation', { signal }),
    messages: (id, page, signal) => request(path(id) + '/messages?page=' + page + '&size=20', { signal }),
    send: (id, body, key) => request(path(id) + '/messages', { method: 'POST', body, key }),
    markRead: (id, throughMessageId) => request(path(id) + '/conversation/read', {
      method: 'PUT', body: { throughMessageId },
    }),
    upload(file, id, companyId) {
      const form = new FormData();
      form.append('file', file);
      if (!id && companyId) form.append('companyId', companyId);
      return request((id ? path(id) : '') + '/attachments', { method: 'POST', form });
    },
    download: (id, fileId) => request(path(id) + '/attachments/' + encodeURIComponent(fileId), { download: true }),
    notifications: (page, signal) => request('/notifications?page=' + page + '&size=20', { signal }),
    notification: id => request('/notifications/' + encodeURIComponent(id)),
    readNotification: id => request('/notifications/' + encodeURIComponent(id) + '/read', { method: 'PUT' }),
    categories: signal => request('/ticket-categories', { signal }),
    list: (query, signal) => request('/tickets?' + ticketQuery(query), { signal }),
    detail: (id, signal) => request(path(id), { signal }),
    referrals: ({ id, page }, signal) => request(path(id) + '/referrals?page=' + page + '&size=4', { signal }),
    evidence: ({ id, page }, signal) => request(path(id) + '/referrals/evidence?page=' + page + '&size=5', { signal }),
    refer: ({ id, version }, { caseType, reason, reference, evidenceIds, caseIdHint }) =>
      request(path(id) + '/referrals', { method: 'POST', body: {
        caseType, reason: reason.trim(), reference: reference?.trim() || undefined,
        caseIdHint: caseIdHint?.trim() || undefined, evidenceIds, expectedVersion: version,
      } }),
    create: (body, key) => request('/tickets', { method: 'POST', body, key }),
    assign: ({ id, version }, officerId, reason) => request(path(id) + '/assignment', {
      method: 'PUT', body: { expectedVersion: version, officerId, reason },
    }),
    triage: ({ id, version }, { priority, categoryId, reason }) => request(path(id), {
      method: 'PATCH', body: { expectedVersion: version, priority, categoryId, reason },
    }),
    transition: ({ id, version }, { to, reason, resolution }) => request(path(id) + '/transitions', {
      method: 'POST', body: { expectedVersion: version, to, reason, resolution },
    }),
  };
}

function contentQuery({ q, categoryId, active, scope, page = 0, size = 20 }) {
  return Object.entries({ q: q?.trim(), categoryId, active, scope, page, size })
    .filter(([, value]) => value != null && value !== '')
    .map(([key, value]) => key + '=' + encodeURIComponent(value)).join('&');
}

export function insertTemplate(draft, template) {
  if (!template.active) return draft;
  return draft.trim() ? draft.trimEnd() + '\n\n' + template.body : template.body;
}

// Keep one key per draft across uncertain network responses. An edited draft is a new request.
function submission(api, ticketId) {
  let previous;
  let key;
  let uploaded;
  return async ({ file, ...body }) => {
    if (file) {
      if (uploaded?.file !== file || uploaded.companyId !== body.companyId) {
        const receipt = await api.upload(file, ticketId, body.companyId);
        uploaded = { file, companyId: body.companyId, id: receipt.id };
      }
      body.fileIds = [...body.fileIds, uploaded.id];
    }
    const fingerprint = JSON.stringify(body);
    if (previous !== fingerprint) {
      previous = fingerprint;
      key = globalThis.crypto?.randomUUID?.() ?? Date.now() + '-' + Math.random().toString(36).slice(2);
    }
    const created = await (ticketId ? api.send(ticketId, body, key) : api.create(body, key));
    previous = undefined;
    uploaded = undefined;
    return created;
  };
}

export function ticketSubmission(api) {
  const submit = submission(api);
  return ({ subject, description, categoryId, companyId, fileIds = [], file }) =>
    submit({ subject: subject.trim(), description: description.trim(), categoryId, companyId, fileIds, file });
}

export function messageSubmission(api, id) {
  const submit = submission(api, id);
  return ({ body, file, requestAdditionalInfo = false }) =>
    submit({ body: body.trim() || undefined, fileIds: [], file, requestAdditionalInfo });
}

export async function messagePage(api, id, page, signal) {
  const result = await api.messages(id, page ?? 0, signal);
  const latest = Math.ceil(result.totalItems / result.size) - 1;
  return page == null && latest > 0 ? api.messages(id, latest, signal) : result;
}
