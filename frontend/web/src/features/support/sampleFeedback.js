// Days refer to the December 2026 reporting period in Colombo.
const comments = [
  { ticketId: 'SK-2382', day: 14, category: 'Account', rating: 5, comment: 'Clear and quick instructions.' },
  { ticketId: 'SK-2377', day: 14, category: 'Files', rating: 2, comment: 'Photo upload still fails.' },
  { ticketId: 'SK-2370', day: 13, category: 'Bookings', rating: 5, comment: 'Thanks for checking my booking.' },
  { ticketId: 'SK-2367', day: 12, category: 'Warranty', rating: 5, comment: 'Kept me updated throughout.' },
  { ticketId: 'SK-2360', day: 11, category: 'Quotes', rating: 4, comment: 'Helped me find the quote.' },
  { ticketId: 'SK-2358', day: 11, category: 'Files', rating: 4, comment: 'The smaller upload worked.' },
  { ticketId: 'SK-2357', day: 10, category: 'Files', rating: 3, comment: 'I needed a second call to upload my receipt.' },
  { ticketId: 'SK-2355', day: 9, category: 'Files', rating: 2, comment: 'My certificate upload keeps timing out.' },
  { ticketId: 'SK-2353', day: 8, category: 'Files', rating: 5, comment: 'The upload guide was helpful.' },
  { ticketId: 'SK-2352', day: 8, category: 'Files', rating: 5, comment: 'I could upload my invoice after your reply.' },
  { ticketId: 'SK-2348', day: 7, category: 'Files', rating: 1, comment: 'Still unable to upload evidence.' },
  { ticketId: 'SK-2345', day: 7, category: 'Bookings', rating: 5, comment: 'My new time was confirmed quickly.' },
  { ticketId: 'SK-2343', day: 6, category: 'Files', rating: 2, comment: 'The upload link expired again.' },
  { ticketId: 'SK-2340', day: 5, category: 'Verification', rating: 2, comment: 'I still need to know which document to replace.' },
  { ticketId: 'SK-2337', day: 5, category: 'Files', rating: 3, comment: 'The upload limit was unclear.' },
  { ticketId: 'SK-2335', day: 4, category: 'Files', rating: 4, comment: 'It helped to know the accepted upload formats.' },
  { ticketId: 'SK-2332', day: 3, category: 'Quotes', rating: 2, comment: 'The reply did not explain the extra charge.' },
  { ticketId: 'SK-2328', day: 2, category: 'Files', rating: 5, comment: 'My photo uploaded successfully.' },
  { ticketId: 'SK-2324', day: 2, category: 'Warranty', rating: 4, comment: 'Clear explanation of the next step.' },
  { ticketId: 'SK-2320', day: 1, category: 'Files', rating: 5, comment: 'Thanks for walking me through the upload.' },
];

// Include ratings without comments in the same totals and paginated list.
function ratingsOnly(firstId, firstDay, lastDay, counts) {
  const categories = ['Account', 'Bookings', 'Warranty', 'Quotes', 'Verification'];
  const ratings = Object.entries(counts).flatMap(([rating, count]) => Array(count).fill(Number(rating)));
  return ratings.map((rating, index) => ({
    ticketId: `SK-${firstId - index}`,
    day: firstDay + index % (lastDay - firstDay + 1),
    category: categories[index % categories.length],
    rating,
  }));
}

export const sampleFeedback = [
  ...comments,
  ...ratingsOnly(2199, 8, 11, { 4: 9, 5: 77 }),
  ...ratingsOnly(2099, 1, 7, { 3: 3, 4: 10, 5: 63 }),
].sort((a, b) => b.day - a.day);

export function feedbackSummary(firstDay) {
  const responses = sampleFeedback.filter((item) => item.day >= firstDay);
  const total = responses.reduce((sum, item) => sum + item.rating, 0);
  return { ratings: responses.length, satisfaction: Number((total / responses.length).toFixed(1)) };
}
