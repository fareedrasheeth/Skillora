/**
 * Canonical Expo Router paths for the Customer Mobile App (Section 2.2)
 */

export const CUSTOMER_AUTH_ROUTES = Object.freeze({
  welcome: '/customer/auth/welcome',
  signIn: '/customer/auth/sign-in',
  register: '/customer/auth/register',
  checkEmail: '/customer/auth/check-email',
  resetPassword: '/customer/auth/reset-password',
  appealSuspension: '/customer/auth/appeal-suspension',
});

export const CUSTOMER_TAB_ROUTES = Object.freeze({
  home: '/customer/(tabs)/home',
  explore: '/customer/(tabs)/explore',
  bookings: '/customer/(tabs)/bookings',
  inbox: '/customer/(tabs)/inbox',
  you: '/customer/(tabs)/you',
});

export const CUSTOMER_FEATURE_ROUTES = Object.freeze({
  categoryResults: (categorySlug = 'all') => `/customer/results/${categorySlug}`,
  professionalProfile: (providerId) => `/customer/professionals/${providerId}`,
  requestService: '/customer/requests/new',
  requestSent: (requestId) => `/customer/requests/${requestId}/sent`,
  compareQuotes: (requestId) => `/customer/requests/${requestId}/quotes`,
  confirmBooking: (proposalId) => `/customer/bookings/confirm/${proposalId}`,
  visitConfirmed: (bookingId) => `/customer/bookings/${bookingId}/confirmed`,
  visitDetails: (bookingId) => `/customer/bookings/${bookingId}`,
  checkWork: (workOrderId) => `/customer/work-orders/${workOrderId}/check`,
  warrantyRequest: (workOrderId) => `/customer/work-orders/${workOrderId}/warranty`,
  reportIssue: (workOrderId) => `/customer/work-orders/${workOrderId}/dispute`,
  caseReceived: (caseId) => `/customer/cases/${caseId}`,
  planProject: '/customer/projects/new',
  projectProposals: (projectId) => `/customer/projects/${projectId}/proposals`,
  rewards: '/customer/rewards',
  serviceChat: (conversationId) => `/customer/chat/${conversationId}`,
  notifications: '/customer/notifications',
  helpCentre: '/customer/support/help',
  helpArticle: (articleId) => `/customer/support/help/${articleId}`,
  contactSupport: '/customer/support/contact',
  supportThread: (ticketId) => `/customer/support/tickets/${ticketId}`,
  supportFeedback: (ticketId) => `/customer/support/tickets/${ticketId}/feedback`,
});
