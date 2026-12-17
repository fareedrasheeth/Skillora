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

const MONTH_SHORT_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function normalizeCompletedJob(item = {}) {
  let day = Number.isInteger(item.day) ? item.day : null;
  let month = typeof item.month === 'string' && item.month.trim() ? item.month.trim() : '';

  if ((day === null || !month) && typeof item.completedAt === 'string') {
    const parsed = new Date(item.completedAt);
    if (!Number.isNaN(parsed.getTime())) {
      day = parsed.getUTCDate();
      month = MONTH_SHORT_NAMES[parsed.getUTCMonth()] || 'Dec';
    }
  }

  const rawAmount = Number(item.amount ?? item.earnings ?? item.total ?? 0);
  const amount = Number.isSafeInteger(rawAmount) && rawAmount >= 0
    ? rawAmount
    : Math.max(0, Math.round(Number.isFinite(rawAmount) ? rawAmount : 0));

  return {
    id: String(item.id || ''),
    title: String(item.title || 'Completed job'),
    customer: String(item.customer || item.customerName || 'Customer').trim(),
    day: day || 1,
    month: month || 'Dec',
    amount,
    rating: isValidCustomerRating(item.rating) ? item.rating : null,
    completedAt: item.completedAt || null,
    bookingId: item.bookingId || null,
    workOrderId: item.workOrderId || null,
  };
}

export function normalizeHistoryPageResponse(response = {}) {
  const rawItems = Array.isArray(response)
    ? response
    : Array.isArray(response?.items)
      ? response.items
      : [];
  const jobs = rawItems
    .filter((item) => item && typeof item.id === 'string' && item.id.trim())
    .map(normalizeCompletedJob);

  const page = Number.isInteger(response?.page) ? response.page : 0;
  const size = Number.isInteger(response?.size) ? response.size : jobs.length;
  const totalItems = Number.isInteger(response?.totalItems) ? response.totalItems : jobs.length;

  return {
    jobs,
    page,
    size,
    totalItems,
    hasMore: (page + 1) * Math.max(size, 1) < totalItems,
  };
}

export function normalizeEarningsSummaryResponse(response, jobs = []) {
  const computedSummary = calculateEarningsSummary(jobs);
  const computedDaily = getRecentDailyEarnings(jobs);
  if (!response || typeof response !== 'object') {
    return {
      summary: computedSummary,
      dailyEarnings: computedDaily,
    };
  }

  const summary = {
    total: Number.isSafeInteger(response.total) && response.total >= 0
      ? response.total
      : computedSummary.total,
    jobCount: Number.isInteger(response.jobCount) && response.jobCount >= 0
      ? response.jobCount
      : computedSummary.jobCount,
    averageRating: typeof response.averageRating === 'number'
      ? Math.round(response.averageRating * 10) / 10
      : computedSummary.averageRating,
    ratingCount: Number.isInteger(response.ratingCount) && response.ratingCount >= 0
      ? response.ratingCount
      : computedSummary.ratingCount,
  };

  const dailyEarnings = Array.isArray(response.dailyEarnings)
    ? response.dailyEarnings
        .filter((entry) => entry && Number.isInteger(entry.day) && entry.day >= 1 && entry.day <= 31)
        .map((entry) => ({
          day: entry.day,
          amount: Number.isSafeInteger(entry.amount) && entry.amount >= 0 ? entry.amount : 0,
        }))
    : computedDaily;

  return {
    summary,
    dailyEarnings,
  };
}

export function createHistoryApi(apiClient) {
  const requiredMethods = ['get', 'getPage'];
  if (!apiClient || typeof apiClient !== 'object'
    || requiredMethods.some((method) => typeof apiClient[method] !== 'function')) {
    throw new TypeError('A shared API client with get and getPage methods is required.');
  }

  return {
    listCompletedJobs(query = { page: 0, size: 20 }, options) {
      return apiClient.getPage(
        'professionals/me/completed-jobs',
        { page: query?.page ?? 0, size: query?.size ?? 20, ...(query || {}) },
        options,
      );
    },
    getEarningsSummary(query, options) {
      return apiClient.get('professionals/me/earnings', {
        ...(query ? { query } : {}),
        ...options,
      });
    },
  };
}
