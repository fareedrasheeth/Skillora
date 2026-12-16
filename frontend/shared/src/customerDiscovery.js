/**
 * Skillora Module 2 — Service Categories, Provider Search & REC-06 / REC-12 (@skillora/shared)
 * Requirements: FR-14, REC-06, REC-12, AT-24, AT-25
 */

import { withRecommendationFallback } from './apiClient.js';

export const REC06_MAX_RESULTS = 10;

export const SERVICE_CATEGORIES = Object.freeze([
  {
    id: 'cat-ac-repair',
    slug: 'ac-repair',
    name: 'AC repair',
    exploreTitle: 'Cooling & ventilation',
    iconName: 'AirVent',
    tone: 'accent',
    popular: true,
  },
  {
    id: 'cat-plumbing',
    slug: 'plumbing',
    name: 'Plumbing',
    exploreTitle: 'Plumbing',
    iconName: 'Droplets',
    tone: 'sky',
    popular: true,
  },
  {
    id: 'cat-electrical',
    slug: 'electrical',
    name: 'Electrical',
    exploreTitle: 'Electrical work',
    iconName: 'Zap',
    tone: 'honey',
    popular: true,
  },
  {
    id: 'cat-painting',
    slug: 'painting',
    name: 'Painting',
    exploreTitle: 'Painting & decorating',
    iconName: 'PaintRoller',
    tone: 'peach',
    popular: true,
  },
  {
    id: 'cat-carpentry',
    slug: 'carpentry',
    name: 'Carpentry',
    exploreTitle: 'Carpentry & repairs',
    iconName: 'Hammer',
    tone: 'peach',
    popular: false,
  },
  {
    id: 'cat-cleaning',
    slug: 'cleaning',
    name: 'Cleaning',
    exploreTitle: 'Home cleaning',
    iconName: 'Sparkles',
    tone: 'mint',
    popular: false,
  },
]);

export const SEEDED_PROFESSIONALS = Object.freeze([
  {
    id: 'pro-01-nimal',
    name: 'Nimal Perera',
    role: 'AC technician',
    verifiedTitle: 'Verified AC technician',
    categoryId: 'cat-ac-repair',
    categorySlug: 'ac-repair',
    tradeName: 'AC repair',
    areas: ['Nugegoda', 'Maharagama', 'Colombo 03'],
    primaryArea: 'Nugegoda',
    active: true,
    verified: true,
    averageRating: 4.9,
    reviewCount: 128,
    experienceYears: 6,
    distanceKm: 1.2,
    startingPriceLkr: 4500,
    availableToday: true,
    availableDates: ['2026-12-15', '2026-12-16', '2026-12-17'],
    avatarTone: 'mint',
    bio: 'I service split and inverter units. I’ll check the fault and agree any extra parts with you first.',
    credentials: [
      {
        id: 'cred-nimal-1',
        title: 'AC service certificate',
        field: 'Refrigeration & AC',
        qualification: 'NVQ Level 4',
        issuer: 'Verified by Skillora',
      },
    ],
    sampleQuote: {
      labourLkr: 3000,
      partsLkr: 1500,
      totalLkr: 4500,
      warrantyDays: 30,
      availableLabel: 'Wed 16 Dec',
    },
    featuredReview: {
      quote: 'On time and very thorough.',
      author: 'Kavindi',
      dateLabel: '11 Dec',
    },
  },
  {
    id: 'pro-02-sahan',
    name: 'Sahan Dias',
    role: 'AC & refrigeration specialist',
    verifiedTitle: 'Verified AC technician',
    categoryId: 'cat-ac-repair',
    categorySlug: 'ac-repair',
    tradeName: 'AC repair',
    areas: ['Nugegoda', 'Dehiwala', 'Colombo 03'],
    primaryArea: 'Nugegoda',
    active: true,
    verified: true,
    averageRating: 4.8,
    reviewCount: 96,
    experienceYears: 5,
    distanceKm: 2.4,
    startingPriceLkr: 4000,
    availableToday: true,
    availableDates: ['2026-12-15', '2026-12-17'],
    avatarTone: 'peach',
    bio: 'Specialist in inverter diagnostics, gas refilling and annual preventive servicing for homes.',
    credentials: [
      {
        id: 'cred-sahan-1',
        title: 'Refrigeration trade certificate',
        field: 'Refrigeration & AC',
        qualification: 'NVQ Level 4',
        issuer: 'Verified by Skillora',
      },
    ],
    sampleQuote: {
      labourLkr: 3500,
      partsLkr: 1750,
      totalLkr: 5250,
      warrantyDays: 14,
      availableLabel: 'Thu 17 Dec',
    },
    featuredReview: {
      quote: 'Explained the compressor issue clearly and left no mess.',
      author: 'Ruwani',
      dateLabel: '09 Dec',
    },
  },
  {
    id: 'pro-03-irfan',
    name: 'Irfan Khan',
    role: 'HVAC technician',
    verifiedTitle: 'Verified HVAC technician',
    categoryId: 'cat-ac-repair',
    categorySlug: 'ac-repair',
    tradeName: 'AC repair',
    areas: ['Nugegoda', 'Kotte', 'Rajagiriya'],
    primaryArea: 'Nugegoda',
    active: true,
    verified: true,
    averageRating: 4.7,
    reviewCount: 72,
    experienceYears: 4,
    distanceKm: 3.1,
    startingPriceLkr: 4250,
    availableToday: false,
    availableDates: ['2026-12-16', '2026-12-18'],
    avatarTone: 'sky',
    bio: 'Residential and small-office air conditioning repairs, drainage clearing and coil cleaning.',
    credentials: [
      {
        id: 'cred-irfan-1',
        title: 'HVAC maintenance certificate',
        field: 'Refrigeration & AC',
        qualification: 'NVQ Level 3',
        issuer: 'Verified by Skillora',
      },
    ],
    sampleQuote: {
      labourLkr: 2800,
      partsLkr: 1450,
      totalLkr: 4250,
      warrantyDays: 21,
      availableLabel: 'Wed 16 Dec',
    },
    featuredReview: {
      quote: 'Fixed a stubborn water leak on the indoor unit in one visit.',
      author: 'Dinesh',
      dateLabel: '04 Dec',
    },
  },
  {
    id: 'pro-04-kasun',
    name: 'Kasun Jayawardena',
    role: 'Master plumber',
    verifiedTitle: 'Verified plumber',
    categoryId: 'cat-plumbing',
    categorySlug: 'plumbing',
    tradeName: 'Plumbing',
    areas: ['Nugegoda', 'Colombo 03', 'Dehiwala'],
    primaryArea: 'Nugegoda',
    active: true,
    verified: true,
    averageRating: 4.9,
    reviewCount: 84,
    experienceYears: 8,
    distanceKm: 1.8,
    startingPriceLkr: 3200,
    availableToday: true,
    availableDates: ['2026-12-15', '2026-12-16'],
    avatarTone: 'sky',
    bio: 'Concealed pipe leak detection, pressure pumps, bathroom fittings and hot-water lines.',
    credentials: [
      {
        id: 'cred-kasun-1',
        title: 'Plumbing & sanitary trade license',
        field: 'Domestic Plumbing',
        qualification: 'NVQ Level 4',
        issuer: 'Verified by Skillora',
      },
    ],
    sampleQuote: {
      labourLkr: 2200,
      partsLkr: 1000,
      totalLkr: 3200,
      warrantyDays: 30,
      availableLabel: 'Today',
    },
    featuredReview: {
      quote: 'Found the hidden bathroom leak without breaking extra tiles.',
      author: 'Tharindu',
      dateLabel: '12 Dec',
    },
  },
  {
    id: 'pro-05-malith',
    name: 'Malith Silva',
    role: 'Licensed electrician',
    verifiedTitle: 'Verified electrician',
    categoryId: 'cat-electrical',
    categorySlug: 'electrical',
    tradeName: 'Electrical',
    areas: ['Nugegoda', 'Colombo 03', 'Maharagama'],
    primaryArea: 'Colombo 03',
    active: true,
    verified: true,
    averageRating: 4.8,
    reviewCount: 61,
    experienceYears: 7,
    distanceKm: 2.0,
    startingPriceLkr: 3500,
    availableToday: true,
    availableDates: ['2026-12-15', '2026-12-17'],
    avatarTone: 'mint',
    bio: 'Distribution boards, trip-switch troubleshooting, ceiling fans, surge protection and rewiring.',
    credentials: [
      {
        id: 'cred-malith-1',
        title: 'Electrical installation license',
        field: 'Electrical Wiring',
        qualification: 'NVQ Level 4',
        issuer: 'Verified by Skillora',
      },
    ],
    sampleQuote: {
      labourLkr: 2500,
      partsLkr: 1000,
      totalLkr: 3500,
      warrantyDays: 30,
      availableLabel: 'Today',
    },
    featuredReview: {
      quote: 'Safe, neat DB board repair and tested every circuit.',
      author: 'Nadeesha',
      dateLabel: '10 Dec',
    },
  },
  {
    id: 'pro-06-chaminda',
    name: 'Chaminda Bandara',
    role: 'Interior & exterior painter',
    verifiedTitle: 'Verified painter',
    categoryId: 'cat-painting',
    categorySlug: 'painting',
    tradeName: 'Painting',
    areas: ['Nugegoda', 'Colombo 03'],
    primaryArea: 'Nugegoda',
    active: true,
    verified: true,
    averageRating: 4.7,
    reviewCount: 45,
    experienceYears: 9,
    distanceKm: 2.9,
    startingPriceLkr: 5000,
    availableToday: false,
    availableDates: ['2026-12-17', '2026-12-18'],
    avatarTone: 'peach',
    bio: 'Damp-proof wall preparation, interior repainting and clean masking for occupied homes.',
    credentials: [
      {
        id: 'cred-chaminda-1',
        title: 'Surface finishing certificate',
        field: 'Architectural Coating',
        qualification: 'Verified Trade Craft',
        issuer: 'Verified by Skillora',
      },
    ],
    sampleQuote: {
      labourLkr: 4000,
      partsLkr: 1000,
      totalLkr: 5000,
      warrantyDays: 30,
      availableLabel: 'Thu 17 Dec',
    },
    featuredReview: {
      quote: 'Clean edges and covered all furniture carefully.',
      author: 'Shehan',
      dateLabel: '07 Dec',
    },
  },
  {
    id: 'pro-07-dilshan',
    name: 'Dilshan Peris',
    role: 'Carpenter & joiner',
    verifiedTitle: 'Verified carpenter',
    categoryId: 'cat-carpentry',
    categorySlug: 'carpentry',
    tradeName: 'Carpentry',
    areas: ['Nugegoda', 'Maharagama'],
    primaryArea: 'Nugegoda',
    active: true,
    verified: true,
    averageRating: null,
    reviewCount: 0,
    experienceYears: 3,
    distanceKm: 2.6,
    startingPriceLkr: 3800,
    availableToday: true,
    availableDates: ['2026-12-15', '2026-12-16'],
    avatarTone: 'accent',
    bio: 'Door locks, hinge alignment, pantry cupboard repairs and custom timber shelving.',
    credentials: [
      {
        id: 'cred-dilshan-1',
        title: 'Carpentry & joinery certificate',
        field: 'Woodwork & Joinery',
        qualification: 'NVQ Level 3',
        issuer: 'Verified by Skillora',
      },
    ],
    sampleQuote: {
      labourLkr: 3000,
      partsLkr: 800,
      totalLkr: 3800,
      warrantyDays: 14,
      availableLabel: 'Today',
    },
    featuredReview: null,
  },
]);

export function findCategoryBySlugOrName(input) {
  if (!input) {
    return null;
  }
  const needle = String(input).trim().toLowerCase();
  if (!needle || needle === 'all') {
    return null;
  }
  return (
    SERVICE_CATEGORIES.find(
      (cat) =>
        cat.slug.toLowerCase() === needle ||
        cat.id.toLowerCase() === needle ||
        cat.name.toLowerCase() === needle ||
        cat.exploreTitle.toLowerCase() === needle
    ) || null
  );
}

export function formatLkr(amount) {
  return `LKR ${Number(amount || 0).toLocaleString('en-US')}`;
}

/**
 * Deterministic REC-06 comparator & eligibility filter:
 * - Active & verified providers only
 * - Matches category (when specified) and area (when specified)
 * - Optional confirmed availability ('today' or specific ISO date)
 * - Rated providers sorted by averageRating DESC, reviewCount DESC, id ASC
 * - Unrated providers placed after rated providers, sorted by reviewCount DESC, id ASC
 * - Capped at 10 results (REC-06)
 */
export function rankProvidersRec06(
  providers = [],
  {
    categoryId,
    categorySlug,
    area,
    when = 'anytime', // 'anytime' | 'today' | 'date'
    selectedDate,
    query = '',
    limit = REC06_MAX_RESULTS,
  } = {}
) {
  const resolvedCategory =
    findCategoryBySlugOrName(categoryId || categorySlug) || null;
  const cleanArea = String(area || '').trim().toLowerCase();
  const cleanQuery = String(query || '').trim().toLowerCase();

  const eligible = providers.filter((pro) => {
    if (!pro || !pro.active || !pro.verified) {
      return false;
    }

    if (resolvedCategory && pro.categoryId !== resolvedCategory.id) {
      return false;
    }

    if (cleanArea) {
      const areaMatch = (pro.areas || [pro.primaryArea])
        .filter(Boolean)
        .some((a) => a.toLowerCase().includes(cleanArea) || cleanArea.includes(a.toLowerCase()));
      if (!areaMatch) {
        return false;
      }
    }

    if (when === 'today' && !pro.availableToday) {
      return false;
    }

    if (when === 'date' && selectedDate) {
      const hasDate = (pro.availableDates || []).includes(selectedDate);
      if (!hasDate) {
        return false;
      }
    }

    if (cleanQuery) {
      const haystack = [
        pro.name,
        pro.role,
        pro.tradeName,
        pro.primaryArea,
        ...(pro.areas || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(cleanQuery)) {
        return false;
      }
    }

    return true;
  });

  const sorted = [...eligible].sort((a, b) => {
    const aRated = typeof a.averageRating === 'number' && (a.reviewCount ?? 0) > 0;
    const bRated = typeof b.averageRating === 'number' && (b.reviewCount ?? 0) > 0;

    if (aRated !== bRated) {
      return aRated ? -1 : 1;
    }

    if (aRated && bRated && b.averageRating !== a.averageRating) {
      return b.averageRating - a.averageRating;
    }

    const reviewDiff = (b.reviewCount ?? 0) - (a.reviewCount ?? 0);
    if (reviewDiff !== 0) {
      return reviewDiff;
    }

    return String(a.id).localeCompare(String(b.id));
  });

  return typeof limit === 'number' && limit > 0 ? sorted.slice(0, limit) : sorted;
}

export function createCustomerDiscoveryApi(apiClient) {
  return {
    listCategories: () => apiClient.get('/service-categories'),

    getRecommendations: ({ categoryId, areaId, startsAt, endsAt }) =>
      withRecommendationFallback(() =>
        apiClient.get('/professionals/recommendations', {
          query: {
            categoryId,
            areaId,
            ...(startsAt && endsAt ? { startsAt, endsAt } : {}),
          },
        })
      ),

    searchProfessionals: ({ categoryId, area, q, page = 0, size = 20 } = {}) =>
      apiClient.get('/professionals', {
        query: { categoryId, area, q, page, size },
      }),

    getProfessionalById: (providerId) =>
      apiClient.get(`/professionals/${providerId}`),
  };
}
