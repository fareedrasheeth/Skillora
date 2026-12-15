import { feedbackSummary } from './sampleFeedback.js';

// Completed reporting periods from the design preview, separate from the current queue.
const dailyTickets = [14, 18, 21, 16, 26, 31, 21, 15, 24, 28, 20, 31, 22, 25];

export const sampleReports = {
  14: {
    dates: '1–14 December 2026',
    firstDay: 1,
    daily: dailyTickets,
    categories: { 'Booking changes': 137, Verification: 81, 'Account access': 63, Other: 31 },
    statuses: {
      Open: 12, Assigned: 18, 'In progress': 21, Waiting: 8,
      Referred: 9, Resolved: 120, Closed: 120, Reopened: 4,
    },
    overdue: 7, urgentOverdue: 3,
    priorities: { Urgent: 19, High: 62, Medium: 149, Low: 82 },
    referrals: 26, signInIssues: 38, previousRating: 4.5,
    ...feedbackSummary(1),
    firstReply: { minutes: 26, count: 281 },
    queueWait: { minutes: 8, count: 300 },
    resolution: { minutes: 252, count: 240 },
  },
  7: {
    dates: '8–14 December 2026',
    firstDay: 8,
    daily: dailyTickets.slice(7),
    categories: { 'Booking changes': 76, Verification: 41, 'Account access': 30, Other: 18 },
    statuses: {
      Open: 7, Assigned: 10, 'In progress': 11, Waiting: 5,
      Referred: 5, Resolved: 66, Closed: 59, Reopened: 2,
    },
    overdue: 4, urgentOverdue: 2,
    priorities: { Urgent: 10, High: 35, Medium: 79, Low: 41 },
    referrals: 14, signInIssues: 16, previousRating: 4.6,
    ...feedbackSummary(8),
    firstReply: { minutes: 23, count: 148 },
    queueWait: { minutes: 7, count: 158 },
    resolution: { minutes: 238, count: 125 },
  },
};

export const recentActivity = [
  { time: '16:42', event: 'Booking change resolved' },
  { time: '16:15', event: 'Verification question referred to Administration' },
  { time: '15:53', event: 'Account access ticket reopened' },
];
