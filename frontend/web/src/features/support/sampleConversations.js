import { sampleTickets } from './sampleTickets';

const conversations = {
  'SK-2408': {
    pendingReview: true,
    name: 'Anjali Fernando', role: 'Customer', subject: 'Warranty follow-up',
    summary: 'CA-318 · Leaking drain hose', time: '09:17', claimed: '09:21',
    message: 'The drain hose is leaking again after the repair. Could you check case CA-318 for me?',
    attachment: 'drain-hose.jpg',
    caseAttachment: 'Service report.pdf',
    referralDefaults: {
      type: 'Warranty and rework',
      reason: 'Leak reported again after the repair',
      reference: 'CA-318',
    },
    reply: 'Thanks, Anjali. I’ll check the existing case and ask the review team for an update.',
    repliedAt: '09:36', firstReply: '19 min',
    records: [
      { title: 'Booking BK-1842', detail: 'AC repair' },
      { title: 'Case CA-318', detail: 'Under review' },
    ],
  },
  'SK-2405': {
    pendingReview: true,
    name: 'Nimal Perera', role: 'Professional', subject: 'Verification pending',
    summary: 'VR-708 · Certificate update', time: '09:02', claimed: '09:08',
    message: 'I replaced my certificate yesterday. Can you check if the new copy is with the review team?',
    referralDefaults: { type: 'Verification', reference: 'VR-708' },
    records: [{ title: 'Verification VR-708', detail: 'Awaiting review' }],
  },
  'SK-2391': {
    name: 'Serendib Services', role: 'Company', subject: 'Profile access',
    summary: 'Company representative', time: '08:48', claimed: '08:55',
    message: 'Our new representative cannot edit the company profile. How do we update their access?',
    records: [{ title: 'Company profile', detail: 'Serendib Services' }],
  },
  'SK-2373': {
    name: 'Kavindi Silva', role: 'Customer', subject: 'Booking cancellation',
    summary: 'Booking BK-1933', time: '08:34', claimed: '08:41',
    message: 'I cancelled my visit but it still appears in my upcoming bookings. Could you check it?',
    referralDefaults: { reference: 'BK-1933' },
    reply: 'I’ll check the cancellation with the booking team and update you here.',
    repliedAt: '08:50', firstReply: '16 min',
    records: [{ title: 'Booking BK-1933', detail: 'Cancellation requested' }],
  },
  'SK-2366': {
    name: 'Irfan Khan', role: 'Customer', subject: 'Unable to access profile',
    summary: 'Customer account', time: '07:40', claimed: '07:47',
    message: 'I changed my phone number and can no longer access my profile. What should I do next?',
    records: [{ title: 'Customer profile', detail: 'Account access' }],
  },
};

export const assignedTickets = sampleTickets
  .filter((ticket) => ticket.assignment === 'You')
  .map((ticket) => ({ ...ticket, ...conversations[ticket.id] }));
