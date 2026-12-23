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

export function ticketApi({ baseUrl, getAccessToken }) {
  const root = baseUrl.replace(/\/+$/, '') + '/support';
  const path = id => '/tickets/' + encodeURIComponent(id);

  async function request(route, { method = 'GET', body, signal, key, form, download } = {}) {
    const token = await getAccessToken();
    if (!token) throw new TicketError(401);
    const headers = { Accept: 'application/json', Authorization: 'Bearer ' + token };
    if (download) headers.Accept = 'application/octet-stream, application/json';
    if (body) headers['Content-Type'] = 'application/json';
    if (key) headers['Idempotency-Key'] = key;

    let response;
    try {
      response = await fetch(root + route, { method, headers, signal, body: form ?? JSON.stringify(body) });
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
    templates: (query, signal) => request('/response-templates?' + contentQuery(query), { signal }),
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
