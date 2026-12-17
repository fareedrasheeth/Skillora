import assert from 'node:assert/strict';
import test from 'node:test';
import { createProfessionalApi } from './professionalApi.js';

function createRecordingClient() {
  const calls = [];
  const result = {};
  const methods = ['get', 'getPage', 'post', 'put'];
  const client = Object.fromEntries(methods.map((method) => [
    method,
    (...args) => {
      calls.push({ method, args });
      return Promise.resolve(result);
    },
  ]));
  return { calls, client, result };
}

test('professional API adapter requires the shared request helpers', () => {
  assert.throws(() => createProfessionalApi(null), TypeError);
  assert.throws(() => createProfessionalApi({ get() {} }), TypeError);

  const { client } = createRecordingClient();
  const api = createProfessionalApi(client);
  assert.equal(typeof api.auth.login, 'function');
  assert.equal(typeof api.auth.register, 'function');
  assert.equal(typeof api.auth.verifyEmail, 'function');
  assert.equal(typeof api.auth.requestPasswordReset, 'function');
  assert.equal(typeof api.auth.submitSuspensionAppeal, 'function');
  assert.equal(typeof api.profile.getDashboard, 'function');
  assert.equal(typeof api.profile.getProfile, 'function');
  assert.equal(typeof api.profile.updateProfile, 'function');
  assert.equal(typeof api.profile.selectPrimaryCategory, 'function');
  assert.equal(typeof api.categories.list, 'function');
  assert.equal(typeof api.portfolio.getPortfolio, 'function');
  assert.equal(typeof api.portfolio.savePortfolio, 'function');
  assert.equal(typeof api.verification.getStatus, 'function');
  assert.equal(typeof api.verification.submit, 'function');
  assert.equal(typeof api.requests.list, 'function');
  assert.equal(typeof api.requests.getById, 'function');
  assert.equal(typeof api.quotes.submitQuote, 'function');
  assert.equal(typeof api.quotes.reviseQuote, 'function');
  assert.equal(typeof api.schedule.getSchedule, 'function');
  assert.equal(typeof api.schedule.saveAvailability, 'function');
  assert.equal(typeof api.schedule.rescheduleBooking, 'function');
  assert.equal(typeof api.workOrders.list, 'function');
  assert.equal(typeof api.workOrders.submitCompletion, 'function');
  assert.equal(typeof api.history.listCompletedJobs, 'function');
  assert.equal(typeof api.history.getEarningsSummary, 'function');
});

test('career adapter follows the proposed vacancy and training routes', async () => {
  const { calls, client, result } = createRecordingClient();
  const api = createProfessionalApi(client);
  const query = { page: 1, size: 20 };
  const options = { signal: 'caller-owned-signal' };

  assert.equal(await api.career.listVacancies(query, options), result);
  assert.equal(await api.career.getVacancy('VAC/204', options), result);
  assert.equal(await api.career.listVacancyMatches(query, options), result);
  assert.equal(await api.career.getVacancySkillGaps('VAC/204', options), result);
  assert.equal(
    await api.career.listTrainingRecommendations('VAC-204', query, options),
    result,
  );
  assert.equal(await api.career.listTrainingCatalogue(query, options), result);
  assert.equal(await api.career.listApplications(query, options), result);
  assert.equal(
    await api.career.applyToVacancy('VAC-204', { motivation: 'Experienced HVAC tech.' }, options),
    result,
  );
  assert.deepEqual(calls, [
    { method: 'getPage', args: ['vacancies', query, options] },
    { method: 'get', args: ['vacancies/VAC%2F204', options] },
    { method: 'getPage', args: ['vacancy-matches', query, options] },
    { method: 'get', args: ['vacancies/VAC%2F204/skill-gaps', options] },
    {
      method: 'getPage',
      args: ['vacancies/VAC-204/training-recommendations', query, options],
    },
    { method: 'getPage', args: ['training-resources', query, options] },
    { method: 'getPage', args: ['professionals/me/applications', query, options] },
    {
      method: 'post',
      args: [
        'vacancies/VAC-204/applications',
        { motivation: 'Experienced HVAC tech.' },
        {
          idempotent: true,
          idempotencyOperation: 'vacancy-apply',
          ...options,
        },
      ],
    },
  ]);
});

test('support adapter forwards documented support and help requests', async () => {
  const { calls, client, result } = createRecordingClient();
  const api = createProfessionalApi(client);
  const ticketQuery = { scope: 'owner-supplied', page: 0, size: 10 };
  const body = { subject: 'Help', description: 'Need assistance', categoryId: 'CAT-1' };
  const pageQuery = { page: 1, size: 10 };
  const options = { signal: 'caller-owned-signal' };

  assert.equal(await api.support.listTicketCategories(options), result);
  assert.equal(await api.support.listTickets(ticketQuery, options), result);
  assert.equal(await api.support.createTicket(body, options), result);
  assert.equal(await api.support.getTicket('SUP/1', options), result);
  assert.equal(await api.support.getConversation('SUP-1', options), result);
  assert.equal(await api.support.listMessages('SUP-1', pageQuery, options), result);
  assert.equal(await api.support.sendMessage('SUP-1', { body: 'Reply' }, options), result);
  assert.equal(
    await api.support.markConversationRead('SUP-1', { throughMessageId: 'MSG-1' }, options),
    result,
  );
  assert.equal(await api.support.listReferrals('SUP-1', pageQuery, options), result);
  assert.equal(
    await api.support.submitTicketFeedback('SUP-1', { rating: 5 }, options),
    result,
  );
  assert.equal(await api.support.listHelpArticles(pageQuery, options), result);
  assert.equal(await api.support.getHelpArticle('HELP/1', options), result);
  assert.equal(await api.support.listHelpArticleCategories(options), result);
  assert.equal(
    await api.support.submitHelpArticleFeedback('HELP-1', { helpful: true }, options),
    result,
  );
  assert.deepEqual(calls, [
    { method: 'get', args: ['support/ticket-categories', options] },
    { method: 'getPage', args: ['support/tickets', ticketQuery, options] },
    { method: 'post', args: ['support/tickets', body, options] },
    { method: 'get', args: ['support/tickets/SUP%2F1', options] },
    { method: 'get', args: ['support/tickets/SUP-1/conversation', options] },
    { method: 'getPage', args: ['support/tickets/SUP-1/messages', pageQuery, options] },
    { method: 'post', args: ['support/tickets/SUP-1/messages', { body: 'Reply' }, options] },
    {
      method: 'put',
      args: ['support/tickets/SUP-1/conversation/read', { throughMessageId: 'MSG-1' }, options],
    },
    { method: 'getPage', args: ['support/tickets/SUP-1/referrals', pageQuery, options] },
    { method: 'post', args: ['support/tickets/SUP-1/feedback', { rating: 5 }, options] },
    { method: 'getPage', args: ['help/articles', pageQuery, options] },
    { method: 'get', args: ['help/articles/HELP%2F1', options] },
    { method: 'get', args: ['help/article-categories', options] },
    { method: 'put', args: ['help/articles/HELP-1/feedback', { helpful: true }, options] },
  ]);
});

test('adapter rejects missing IDs and incomplete paged queries before network calls', () => {
  const { client } = createRecordingClient();
  const api = createProfessionalApi(client);

  assert.throws(() => api.career.getVacancySkillGaps(' '), TypeError);
  assert.throws(() => api.career.listVacancyMatches({ page: 1 }), TypeError);
  assert.throws(() => api.support.listTickets({ page: 0, size: 10 }), TypeError);
  assert.throws(() => api.support.getTicket(''), TypeError);
  assert.throws(() => api.support.listMessages('SUP-1', { page: 0 }), TypeError);
  assert.throws(() => api.notifications.markRead(' '), TypeError);
});

test('notifications adapter routes list, markRead, and markAllRead through shared client', async () => {
  const { calls, result, client } = createRecordingClient();
  const api = createProfessionalApi(client);
  const options = { signal: 'caller-owned-signal' };

  assert.equal(await api.notifications.list({ page: 1, size: 15 }, options), result);
  assert.equal(await api.notifications.markRead('NOTIF/1', options), result);
  assert.equal(await api.notifications.markAllRead(options), result);
  assert.deepEqual(calls, [
    { method: 'getPage', args: ['notifications', { page: 1, size: 15 }, options] },
    { method: 'put', args: ['notifications/NOTIF%2F1/read', {}, options] },
    { method: 'put', args: ['notifications/read-all', {}, options] },
  ]);
});
