export const requesters = {
  customer: {
    name: 'Anjali Fernando', roleLabel: 'Customer',
    subject: 'Warranty follow-up', description: 'Any updates on case CA-318?',
  },
  professional: {
    name: 'Nimal Perera', roleLabel: 'Professional',
    subject: 'Verification pending', description: 'Could you check submission VR-708?',
  },
  company: {
    name: 'Serendib Services', roleLabel: 'Authorised rep', companyId: 'serendib',
    subject: 'Company profile access', description: 'Can I update our business profile?',
  },
};

export const ticketCategories = [
  { id: 'reference', name: 'Support with a reference' },
  { id: 'account', name: 'Account and profile' },
  { id: 'verification', name: 'Verification' },
  { id: 'bookings', name: 'Bookings and quotes' },
  { id: 'warranty', name: 'Warranty and rework' },
  { id: 'other', name: 'Other' },
];

const activeTickets = {
  customer: {
    id: 'SK-2408',
    reply: 'We’ve asked Administration to review your drain hose repair. We’ll update this ticket when we hear back.',
    referral: 'Your ticket stays open. Only the assigned team can review the original evidence.',
  },
  professional: {
    id: 'SK-2405',
    reply: 'Your certificate update is awaiting review. You can check its status under Verification.',
    referral: 'Your ticket stays open. Only the verification team can review your certificate.',
  },
  company: {
    id: 'SK-2391',
    reply: 'Open Business profile, then Edit company. We’ll tell you if we need any documents.',
    referral: 'Your ticket stays open while the review team checks your company access.',
  },
};

export function requesterMessage(text, attachment) {
  const time = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return { mine: true, text, attachment, time };
}

export function sampleTickets(role) {
  const active = activeTickets[role];
  const requester = requesters[role];
  return [
    {
      id: active.id, subject: requester.subject, status: 'In progress', unread: 1, officer: 'Sam',
      messages: [
        { mine: true, text: requester.description, time: '09:17', read: true },
        { text: active.reply, time: '09:36', referral: active.referral },
      ],
    },
    {
      id: 'SK-2172', subject: 'Changing my email', status: 'Resolved', unread: 0, officer: 'Sam',
      canReopen: true,
      messages: [
        { mine: true, text: 'Has my sign-in email been updated?', time: '08:12', read: true },
        { text: 'Your email change is complete. Use your new email the next time you sign in.', time: '08:26' },
      ],
    },
  ];
}

export const sampleTopics = [
  {
    id: 'verification', title: 'How verification works', category: 'Accounts and documents',
    answer: 'Open Verification in your profile and upload a clear copy of the requested document. Return there to check the review status or see any corrections requested.',
  },
  {
    id: 'security', title: 'Protect your account', category: 'Access and security',
    answer: 'Use a unique password and keep sign-in codes private. If you notice unfamiliar activity, reset your password and contact support.',
  },
  {
    id: 'bookings', title: 'Bookings and quotes', category: 'Service guides',
    answer: 'Compare the work, materials and total price in each quote. After booking, open the visit details to check the agreed time or request a change.',
  },
];
