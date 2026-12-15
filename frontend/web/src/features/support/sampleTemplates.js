import { sampleTickets } from './sampleTickets';

export const templateCategories = [...new Set(sampleTickets.map((ticket) => ticket.category))].sort();

const day = 24 * 60 * 60 * 1000;
const today = Date.now();

export const sampleTemplates = [
  {
    id: 'booking-reference', title: 'Request a booking reference', category: 'Bookings',
    editor: 'Sam', updated: today, status: 'Active',
    body: 'Could you share your booking reference so I can look into this for you?',
  },
  {
    id: 'referral', title: 'Acknowledge a referral', category: 'Dispute',
    editor: 'Arun', updated: today - day, status: 'Active',
    body: 'I’ve referred your case to our administration team. I’ll update you here when they respond.',
  },
  {
    id: 'evidence', title: 'Request clearer evidence', category: 'Verification',
    editor: 'Maya', updated: today - 2 * day, status: 'Inactive',
    body: 'Could you upload a clearer copy through your verification page? Please make sure all four corners are visible.',
  },
  {
    id: 'delay', title: 'Explain a delay', category: 'Scheduling',
    editor: 'Sam', updated: today - 3 * day, status: 'Active',
    body: 'I’m sorry for the delay. I’m checking the updated arrival time and will let you know as soon as it’s confirmed.',
  },
  {
    id: 'resolution', title: 'Confirm a resolution', category: 'Warranty',
    editor: 'Arun', updated: today - 4 * day, status: 'Active',
    body: 'Has the repair resolved the issue? If you still need help, please let me know what’s happening.',
  },
  {
    id: 'sign-in', title: 'Sign-in instructions', category: 'Profile access',
    editor: 'Maya', updated: today - 5 * day, status: 'Active',
    body: 'On the sign-in screen, choose Forgot password and enter your account email. Follow the link in your email to reset your password.',
  },
];
