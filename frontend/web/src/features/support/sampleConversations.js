const conversations = {
  'SK-2412': {
    pendingReview: true,
    name: 'Nadia Hassan', role: 'Professional', subject: 'Verification pending',
    summary: 'VR-902 · Qualification review', time: '09:08',
    message: 'My qualification was resubmitted yesterday. What happens next? The reference is VR-902.',
    referralDefaults: { type: 'Verification', reference: 'VR-902' },
    records: [{ title: 'Verification VR-902', detail: 'Under review' }],
  },
  'SK-2411': {
    name: 'Kandy Electrical', role: 'Company', subject: 'Update company profile',
    summary: 'Company contact details', time: '09:03',
    message: 'Where can we update the phone number on our company profile?',
    records: [{ title: 'Company profile', detail: 'Kandy Electrical' }],
  },
  'SK-2409': {
    name: 'Malini Fernando', role: 'Customer', subject: 'Visit time changed',
    summary: 'Booking BK-2024', time: '08:51',
    message: 'I received two different arrival times for my booking. Which one is confirmed?',
    records: [{ title: 'Booking BK-2024', detail: 'Plumbing visit' }],
  },
  'SK-2379': {
    pendingReview: true,
    name: 'Harini Silva', role: 'Professional', subject: 'Certificate review',
    summary: 'VR-691 · Review status', time: '08:10',
    message: 'How do I check the progress of my certificate review?',
    referralDefaults: { type: 'Verification', reference: 'VR-691' },
    records: [{ title: 'Verification VR-691', detail: 'Under review' }],
  },
  'SK-2371': {
    name: 'Ashan Perera', role: 'Professional', subject: 'Edit service areas',
    summary: 'Professional profile', time: '07:58',
    message: 'I have moved to a new area. How can I change the locations I cover?',
    records: [{ title: 'Professional profile', detail: 'Service areas' }],
  },
  'SK-2361': {
    name: 'Imran Ali', role: 'Customer', subject: 'Reschedule a visit',
    summary: 'Booking BK-1831', time: '07:12',
    message: 'Can I request a different date for my booking?',
    records: [{ title: 'Booking BK-1831', detail: 'Electrical inspection' }],
  },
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
  'SK-2398': {
    name: 'Ravi Silva', role: 'Customer', subject: 'Warranty rework',
    summary: 'CA-317 · Tap repair', time: '09:22', claimed: '09:27',
    message: 'The kitchen tap is dripping again. Is the repair still covered?',
    records: [{ title: 'Case CA-317', detail: 'Under review' }],
  },
  'SK-2378': {
    name: 'Ayesha Ali', role: 'Professional', subject: 'Suspension appeal',
    summary: 'AP-115 · Appeal update', time: '03:01', claimed: '03:08',
    message: 'Could you let me know if the team needs anything else for my appeal?',
    records: [{ title: 'Appeal AP-115', detail: 'Additional information requested' }],
  },
  'SK-2362': {
    name: 'Tharindu Perera', role: 'Customer', subject: 'Disputed charge',
    summary: 'BK-1870 · Invoice query', time: '15:14', claimed: '15:20',
    message: 'My invoice includes an extra visit. Can you check the amount against my booking?',
    records: [{ title: 'Booking BK-1870', detail: 'Invoice query' }],
  },
  'SK-2307': {
    name: 'Sara Nazeer', role: 'Professional', subject: 'Verification delay',
    summary: 'VR-650 · Certificate review', time: '08:15', claimed: '08:22',
    message: 'Has my trade certificate been reviewed yet?',
    records: [{ title: 'Verification VR-650', detail: 'Review complete' }],
  },
  'SK-2260': {
    name: 'Lanka Electrical', role: 'Company', subject: 'Suspicious activity',
    summary: 'CA-292 · Account activity', time: '11:12', claimed: '11:15',
    message: 'We noticed a change to our company profile that nobody on our team recognises.',
    records: [{ title: 'Case CA-292', detail: 'Under review' }],
  },
};

export function getAssignedTickets(tickets) {
  return tickets
    .filter((ticket) => ticket.assignment === 'You')
    .map((ticket) => ({ ...ticket, ...conversations[ticket.id] }));
}
