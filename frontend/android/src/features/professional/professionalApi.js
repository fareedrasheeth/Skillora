import { createProfessionalAuthApi } from './auth.js';
import { createCategoriesApi } from './categories.js';
import { createHistoryApi } from './completedJobs.js';
import { createNotificationsApi } from './notifications.js';
import { createPortfolioApi } from './portfolio.js';
import { createProfessionalProfileApi } from './profile.js';
import { createQuotesApi } from './quotes.js';
import { createScheduleApi } from './schedule.js';
import { createServiceRequestsApi } from './serviceRequests.js';
import { createVerificationApi } from './verification.js';
import { createWorkOrdersApi } from './workOrders.js';

function requireResourceId(id, resourceName) {
  if (typeof id !== 'string' || !id.trim()) {
    throw new TypeError(`A ${resourceName} ID is required.`);
  }
  return encodeURIComponent(id);
}

function requirePageQuery(query, resourceName) {
  if (!query || typeof query !== 'object' || Array.isArray(query)) {
    throw new TypeError(`${resourceName} page query must be an object.`);
  }
  if (query.page === undefined || query.page === null
    || query.size === undefined || query.size === null) {
    throw new TypeError(`${resourceName} page query requires page and size.`);
  }
  return query;
}

function requireTicketQuery(query) {
  const pageQuery = requirePageQuery(query, 'Support ticket');
  if (typeof pageQuery.scope !== 'string' || !pageQuery.scope.trim()) {
    throw new TypeError('Support ticket queries require an explicit scope.');
  }
  return pageQuery;
}

export function createProfessionalApi(apiClient) {
  const requiredMethods = ['get', 'getPage', 'post', 'put'];
  if (!apiClient || typeof apiClient !== 'object'
    || requiredMethods.some((method) => typeof apiClient[method] !== 'function')) {
    throw new TypeError('A shared API client with get, getPage, post, and put methods is required.');
  }

  return {
    auth: createProfessionalAuthApi(apiClient),
    profile: createProfessionalProfileApi(apiClient),
    categories: createCategoriesApi(apiClient),
    portfolio: createPortfolioApi(apiClient),
    verification: createVerificationApi(apiClient),
    requests: createServiceRequestsApi(apiClient),
    quotes: createQuotesApi(apiClient),
    schedule: createScheduleApi(apiClient),
    workOrders: createWorkOrdersApi(apiClient),
    history: createHistoryApi(apiClient),
    notifications: createNotificationsApi(apiClient),
    career: {
      listVacancies(query, options) {
        return apiClient.getPage(
          'vacancies',
          requirePageQuery(query, 'Vacancy'),
          options,
        );
      },
      getVacancy(vacancyId, options) {
        const id = requireResourceId(vacancyId, 'vacancy');
        return apiClient.get(`vacancies/${id}`, options);
      },
      listVacancyMatches(query, options) {
        return apiClient.getPage(
          'vacancy-matches',
          requirePageQuery(query, 'Vacancy match'),
          options,
        );
      },
      getVacancySkillGaps(vacancyId, options) {
        const id = requireResourceId(vacancyId, 'vacancy');
        return apiClient.get(`vacancies/${id}/skill-gaps`, options);
      },
      listTrainingRecommendations(vacancyId, query, options) {
        const id = requireResourceId(vacancyId, 'vacancy');
        return apiClient.getPage(
          `vacancies/${id}/training-recommendations`,
          requirePageQuery(query, 'Training recommendation'),
          options,
        );
      },
      listTrainingCatalogue(query, options) {
        return apiClient.getPage(
          'training-resources',
          requirePageQuery(query, 'Training catalogue'),
          options,
        );
      },
      listApplications(query, options) {
        return apiClient.getPage(
          'professionals/me/applications',
          requirePageQuery(query, 'Vacancy application'),
          options,
        );
      },
      applyToVacancy(vacancyId, body, options) {
        const id = requireResourceId(vacancyId, 'vacancy');
        return apiClient.post(
          `vacancies/${id}/applications`,
          body,
          {
            idempotent: true,
            idempotencyOperation: 'vacancy-apply',
            ...options,
          },
        );
      },
    },
    support: {
      listTicketCategories(options) {
        return apiClient.get('support/ticket-categories', options);
      },
      createTicket(body, options) {
        return apiClient.post('support/tickets', body, options);
      },
      listTickets(query, options) {
        return apiClient.getPage(
          'support/tickets',
          requireTicketQuery(query),
          options,
        );
      },
      getTicket(ticketId, options) {
        const id = requireResourceId(ticketId, 'ticket');
        return apiClient.get(`support/tickets/${id}`, options);
      },
      getConversation(ticketId, options) {
        const id = requireResourceId(ticketId, 'ticket');
        return apiClient.get(`support/tickets/${id}/conversation`, options);
      },
      listMessages(ticketId, query, options) {
        const id = requireResourceId(ticketId, 'ticket');
        return apiClient.getPage(
          `support/tickets/${id}/messages`,
          requirePageQuery(query, 'Support message'),
          options,
        );
      },
      sendMessage(ticketId, body, options) {
        const id = requireResourceId(ticketId, 'ticket');
        return apiClient.post(`support/tickets/${id}/messages`, body, options);
      },
      markConversationRead(ticketId, body, options) {
        const id = requireResourceId(ticketId, 'ticket');
        return apiClient.put(`support/tickets/${id}/conversation/read`, body, options);
      },
      listReferrals(ticketId, query, options) {
        const id = requireResourceId(ticketId, 'ticket');
        return apiClient.getPage(
          `support/tickets/${id}/referrals`,
          requirePageQuery(query, 'Support referral'),
          options,
        );
      },
      submitTicketFeedback(ticketId, body, options) {
        const id = requireResourceId(ticketId, 'ticket');
        return apiClient.post(`support/tickets/${id}/feedback`, body, options);
      },
      listHelpArticles(query, options) {
        return apiClient.getPage(
          'help/articles',
          requirePageQuery(query, 'Help article'),
          options,
        );
      },
      getHelpArticle(articleId, options) {
        const id = requireResourceId(articleId, 'help article');
        return apiClient.get(`help/articles/${id}`, options);
      },
      listHelpArticleCategories(options) {
        return apiClient.get('help/article-categories', options);
      },
      submitHelpArticleFeedback(articleId, body, options) {
        const id = requireResourceId(articleId, 'help article');
        return apiClient.put(`help/articles/${id}/feedback`, body, options);
      },
    },
  };
}
