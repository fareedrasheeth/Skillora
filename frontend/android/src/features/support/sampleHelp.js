const activeTickets = {
  customer: {
    id: 'SK-2408', subject: 'Warranty follow-up',
    reply: 'We’ve asked Administration to review your drain hose repair. We’ll update this ticket when we hear back.',
  },
  professional: {
    id: 'SK-2405', subject: 'Verification pending',
    reply: 'Your certificate update is awaiting review. You can check its status under Verification.',
  },
  company: {
    id: 'SK-2391', subject: 'Company profile access',
    reply: 'Open Business profile, then Edit company. We’ll tell you if we need any documents.',
  },
};

export function sampleTickets(role) {
  return [
    { ...activeTickets[role], status: 'In progress', unread: 1 },
    {
      id: 'SK-2172', subject: 'Changing my email', status: 'Resolved', unread: 0,
      reply: 'Your email change is complete. Use your new email the next time you sign in.',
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
