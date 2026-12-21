import { ticketQuery } from '../../contracts/support/tickets.js';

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

  async function request(route, { method = 'GET', body, signal, key } = {}) {
    const token = await getAccessToken();
    if (!token) throw new TicketError(401);
    const headers = { Accept: 'application/json', Authorization: 'Bearer ' + token };
    if (body) headers['Content-Type'] = 'application/json';
    if (key) headers['Idempotency-Key'] = key;

    let response;
    try {
      response = await fetch(root + route, { method, headers, signal, body: JSON.stringify(body) });
    } catch (error) {
      if (signal?.aborted) throw error;
      throw new TicketError(0, { message: 'Cannot reach support. Check your connection and retry.' });
    }
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) throw new TicketError(response.status, data);
    return data;
  }

  return {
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

// Keep one key per draft across uncertain network responses. An edited draft is a new request.
export function ticketSubmission(api) {
  let previous;
  let key;
  return async ({ subject, description, categoryId, companyId, fileIds = [] }) => {
    const body = { subject: subject.trim(), description: description.trim(), categoryId, companyId, fileIds };
    const fingerprint = JSON.stringify(body);
    if (previous !== fingerprint) {
      previous = fingerprint;
      key = globalThis.crypto?.randomUUID?.() ?? Date.now() + '-' + Math.random().toString(36).slice(2);
    }
    const created = await api.create(body, key);
    previous = undefined;
    return created;
  };
}
