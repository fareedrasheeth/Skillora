export const sampleCompletedJobs = [
  { id: 'JOB-901', title: 'AC service', customer: 'Anjali Fernando', day: 14, month: 'Dec', amount: 4500, rating: 5 },
  { id: 'JOB-900', title: 'AC repair', customer: 'Kavindi Silva', day: 14, month: 'Dec', amount: 5800, rating: 5 },
  { id: 'JOB-899', title: 'Fan repair', customer: 'Rizwan Haleem', day: 12, month: 'Dec', amount: 2400, rating: 4 },
  { id: 'JOB-898', title: 'Inverter inspection', customer: 'Maya Perera', day: 11, month: 'Dec', amount: 6200, rating: 5 },
  { id: 'JOB-897', title: 'AC service', customer: 'Sajith Silva', day: 10, month: 'Dec', amount: 3000, rating: 5 },
  { id: 'JOB-896', title: 'Leak repair', customer: 'Nadeesha Fernando', day: 9, month: 'Dec', amount: 4750, rating: 5 },
  { id: 'JOB-895', title: 'Fan installation', customer: 'Fathima Nizar', day: 8, month: 'Dec', amount: 5200, rating: 5 },
  { id: 'JOB-894', title: 'AC repair', customer: 'Tharindu Jayasuriya', day: 7, month: 'Dec', amount: 3900, rating: 5 },
  { id: 'JOB-893', title: 'AC service', customer: 'Iresha Perera', day: 6, month: 'Dec', amount: 6100, rating: 5 },
  { id: 'JOB-892', title: 'Drain hose replacement', customer: 'Nuwan de Silva', day: 5, month: 'Dec', amount: 4800, rating: 5 },
  { id: 'JOB-891', title: 'Inverter inspection', customer: 'Amaya Fernando', day: 4, month: 'Dec', amount: 5300, rating: 5 },
  { id: 'JOB-890', title: 'Fan repair', customer: 'Kamal Perera', day: 3, month: 'Dec', amount: 3500, rating: 4 },
  { id: 'JOB-889', title: 'AC service', customer: 'Shenali Silva', day: 2, month: 'Dec', amount: 4700, rating: 5 },
  { id: 'JOB-888', title: 'Leak repair', customer: 'Dinuka Fernando', day: 1, month: 'Dec', amount: 2800, rating: 5 },
  { id: 'JOB-887', title: 'AC repair', customer: 'Pradeep Nimal', day: 14, month: 'Dec', amount: 4200, rating: 5 },
  { id: 'JOB-886', title: 'Fan repair', customer: 'Sewwandi Perera', day: 13, month: 'Dec', amount: 6500, rating: 5 },
  { id: 'JOB-885', title: 'AC service', customer: 'Isuru Silva', day: 12, month: 'Dec', amount: 5600, rating: 5 },
  { id: 'JOB-884', title: 'Inverter repair', customer: 'Dilani Fernando', day: 11, month: 'Dec', amount: 5250, rating: 5 },
];

export function isValidCustomerRating(rating) {
  return Number.isInteger(rating) && rating >= 1 && rating <= 5;
}

export function calculateEarningsSummary(completedJobs) {
  const total = completedJobs.reduce((sum, job) => sum + job.amount, 0);
  const ratedJobs = completedJobs.filter((job) => isValidCustomerRating(job.rating));
  const ratingTotal = ratedJobs.reduce((sum, job) => sum + job.rating, 0);

  return {
    total,
    jobCount: completedJobs.length,
    averageRating: ratedJobs.length
      ? Math.round((ratingTotal / ratedJobs.length) * 10) / 10
      : null,
    ratingCount: ratedJobs.length,
  };
}

export function getRecentDailyEarnings(completedJobs, dayCount = 12) {
  if (!Number.isInteger(dayCount) || dayCount < 1) {
    throw new RangeError('The day count must be a positive integer.');
  }

  const decemberJobs = completedJobs.filter((job) => (
    job.month === 'Dec'
    && Number.isInteger(job.day)
    && job.day >= 1
    && job.day <= 31
  ));
  if (decemberJobs.length === 0) {
    return [];
  }

  const latestDay = decemberJobs.reduce(
    (latest, job) => Math.max(latest, job.day),
    0,
  );
  const byDay = new Map();
  for (const job of decemberJobs) {
    byDay.set(job.day, (byDay.get(job.day) || 0) + job.amount);
  }

  return Array.from({ length: dayCount }, (_, index) => {
    const day = latestDay - dayCount + index + 1;
    return {
      day,
      amount: byDay.get(day) || 0,
    };
  });
}
