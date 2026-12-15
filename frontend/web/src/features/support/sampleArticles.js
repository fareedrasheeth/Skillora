export const articleCategories = ['Accounts', 'Bookings', 'Quotations', 'Rewards', 'Hiring', 'Uploads'];

function daysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.getTime();
}

export const sampleArticles = [
  {
    id: 'verification', title: 'How verification works', category: 'Accounts',
    editor: 'Sam', updated: daysAgo(0), status: 'Published', revision: 3,
    summary: 'Upload current documents and check the progress of your review.',
    body: 'Open your profile and choose Verification. Select the document you want to submit and upload a clear copy.\n\nAfter you submit it, return to Verification to check the status. If a correction is requested, open the review note before replacing the document.',
    feedback: { helpful: 42, total: 47 },
  },
  {
    id: 'booking', title: 'Change a booking', category: 'Bookings',
    editor: 'Arun', updated: daysAgo(1), status: 'Published', revision: 2,
    summary: 'Request another time for a scheduled visit.',
    body: 'Open Bookings and select the upcoming visit. Choose Reschedule, pick an available time and submit your request. Check the booking for confirmation of the new time.',
    feedback: { helpful: 28, total: 31 },
  },
  {
    id: 'quotes', title: 'Compare two quotes', category: 'Quotations',
    editor: 'Maya', updated: daysAgo(2), status: 'Draft', revision: 1,
    summary: 'Check what each quote includes before accepting an offer.',
    body: 'Open the quotes for your request. Compare labour, materials, travel and the estimated completion time. Ask the professional about any costs that are unclear.',
  },
  {
    id: 'password', title: 'Reset your password', category: 'Accounts',
    editor: 'Sam', updated: daysAgo(3), status: 'Published', revision: 4,
    summary: 'Recover access from the sign-in screen.',
    body: 'Select Forgot password on the sign-in screen. Enter the email address associated with your account and follow the instructions in the reset email.',
    feedback: { helpful: 61, total: 65 },
  },
  {
    id: 'reward', title: 'Redeem a reward', category: 'Rewards',
    editor: 'Arun', updated: daysAgo(4), status: 'Published', revision: 2,
    summary: 'Use available points in your loyalty wallet.',
    body: 'Open your rewards wallet and choose an available reward. Review the points required and any restrictions before confirming redemption.',
  },
  {
    id: 'hiring', title: 'Apply for an opportunity', category: 'Hiring',
    editor: 'Maya', updated: daysAgo(5), status: 'Published', revision: 1,
    summary: 'Send an application and track its progress.',
    body: 'Open the vacancy and review the required skills. Check your professional profile before selecting Apply. You can follow the application in My applications.',
  },
];
