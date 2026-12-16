import React, {
  createContext,
  useCallback,
  useMemo,
  useState,
} from 'react';
import {
  SEEDED_QUOTATIONS,
  createCustomerBookingsApi,
  createSlotConflictError,
  findVisitDay,
  formatTimeRange,
  hasBookingSlotConflict,
} from '../../shared/src/customerBookings';
import {
  REVIEW_POINTS_REWARD,
  createCustomerReviewsApi,
} from '../../shared/src/customerReviews';
import { ApiError } from '../../shared/src/apiClient';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';

export const CustomerBookingsContext = createContext(null);

const INITIAL_BOOKINGS = [
  {
    id: 'BK-1842',
    workOrderId: 'WO-904',
    requestId: 'SR-710',
    proposalId: 'qt-nimal-01',
    providerId: 'pro-01-nimal',
    providerName: 'Nimal Perera',
    categorySlug: 'ac-repair',
    categoryName: 'AC repair',
    dayId: '2026-12-16',
    dateLabel: 'Wed 16 Dec',
    dateHeaderLabel: 'Wednesday, 16 December',
    startTime: '10:00',
    timeRangeLabel: '10:00–11:30',
    addressLine: '18 Temple Road',
    area: 'Nugegoda',
    totalLkr: 4500,
    labourLkr: 3000,
    partsLkr: 1500,
    warrantyDays: 30,
    status: 'Booked',
    workStatus: 'ON_THE_WAY',
    conversationId: 'conv-bk-1842',
    reviewed: false,
    receiptCode: 'RCP-1842',
  },
  {
    id: 'BK-1790',
    workOrderId: 'WO-851',
    requestId: 'SR-688',
    proposalId: 'qt-kasun-past',
    providerId: 'pro-04-kasun',
    providerName: 'Kasun Jayawardena',
    categorySlug: 'plumbing',
    categoryName: 'Plumbing',
    dayId: '2026-12-10',
    dateLabel: 'Thu 10 Dec',
    dateHeaderLabel: 'Thursday, 10 December',
    startTime: '09:00',
    timeRangeLabel: '09:00–10:30',
    addressLine: '18 Temple Road',
    area: 'Nugegoda',
    totalLkr: 3200,
    labourLkr: 2200,
    partsLkr: 1000,
    warrantyDays: 30,
    status: 'Completed',
    workStatus: 'COMPLETED',
    conversationId: 'conv-bk-1790',
    reviewed: false,
    receiptCode: 'RCP-1790',
  },
];

export function CustomerBookingsProvider({ children }) {
  const { api, activeAddress, setCustomer } = useCustomerAuth();
  const bookingsApi = useMemo(() => createCustomerBookingsApi(api), [api]);
  const reviewsApi = useMemo(() => createCustomerReviewsApi(api), [api]);

  const [quotations] = useState(SEEDED_QUOTATIONS);
  const [bookings, setBookings] = useState(INITIAL_BOOKINGS);
  const [reviewsByWorkOrder, setReviewsByWorkOrder] = useState({});
  const [pendingSlot, setPendingSlot] = useState({
    dayId: '2026-12-16',
    startTime: '10:00',
  });

  const getQuotationsForRequest = useCallback(
    (requestId) => {
      const matched = quotations.filter((q) => q.requestId === requestId);
      return matched.length > 0 ? matched : quotations;
    },
    [quotations]
  );

  const getQuotationById = useCallback(
    (proposalId) =>
      quotations.find((q) => q.id === proposalId) || quotations[0] || null,
    [quotations]
  );

  const getBookingById = useCallback(
    (bookingId) =>
      bookings.find(
        (b) => b.id === bookingId || b.workOrderId === bookingId
      ) ||
      bookings[0] ||
      null,
    [bookings]
  );

  const confirmBookingFromQuotation = useCallback(
    async ({
      proposal,
      dayId,
      startTime,
      addressLine,
      area,
      discountLkr = 0,
      voucherCode = null,
      redemptionId = null,
    }) => {
      const day = findVisitDay(dayId);
      const timeRange = formatTimeRange(startTime);
      const cleanAddress =
        addressLine ||
        activeAddress?.streetAndArea?.split(',')[0]?.trim() ||
        '18 Temple Road';
      const cleanArea = area || activeAddress?.area || 'Nugegoda';
      const finalTotal = Math.max(0, (proposal.totalLkr || 0) - discountLkr);

      const newBooking = {
        id: `BK-${Math.floor(1843 + Math.random() * 140)}`,
        workOrderId: `WO-${Math.floor(905 + Math.random() * 90)}`,
        requestId: proposal.requestId || 'SR-710',
        proposalId: proposal.id,
        providerId: proposal.providerId,
        providerName: proposal.providerName,
        categorySlug: proposal.categorySlug || 'ac-repair',
        categoryName: proposal.categoryName || 'AC repair',
        dayId: day.id,
        dateLabel: day.fullLabel,
        dateHeaderLabel: day.headerLabel,
        startTime,
        timeRangeLabel: timeRange,
        addressLine: cleanAddress,
        area: cleanArea,
        totalLkr: finalTotal,
        discountLkr,
        voucherCode,
        labourLkr: proposal.labourLkr,
        partsLkr: proposal.partsLkr,
        warrantyDays: proposal.warrantyDays || 30,
        status: 'Booked',
        workStatus: 'BOOKED',
        conversationId: `conv-${Date.now()}`,
        reviewed: false,
        receiptCode: `RCP-${Math.floor(1843 + Math.random() * 140)}`,
      };

      try {
        const res = await bookingsApi.createBooking({
          proposalId: proposal.id,
          dayId: day.id,
          startTime,
          address: `${cleanAddress}, ${cleanArea}`,
          ...(redemptionId ? { redemptionId } : {}),
          ...(voucherCode ? { voucherCode } : {}),
        });
        const merged = { ...newBooking, ...(res || {}) };
        setBookings((prev) => [merged, ...prev]);
        return merged;
      } catch (err) {
        if (err?.status === 0) {
          if (
            hasBookingSlotConflict(bookings, {
              providerId: proposal.providerId,
              dayId: day.id,
              startTime,
            })
          ) {
            throw createSlotConflictError(`${day.fullLabel} · 13:00`);
          }
          setBookings((prev) => [newBooking, ...prev]);
          return newBooking;
        }
        throw err;
      }
    },
    [bookingsApi, bookings, activeAddress]
  );

  const rescheduleBooking = useCallback(
    async (bookingId, { dayId, startTime }) => {
      const target = bookings.find((b) => b.id === bookingId);
      const day = findVisitDay(dayId);
      const timeRange = formatTimeRange(startTime);

      try {
        await bookingsApi.rescheduleBooking(bookingId, { dayId, startTime });
      } catch (err) {
        if (err?.status === 0) {
          if (
            target &&
            hasBookingSlotConflict(bookings, {
              providerId: target.providerId,
              dayId: day.id,
              startTime,
              excludeBookingId: bookingId,
            })
          ) {
            throw createSlotConflictError(`${day.fullLabel} · 15:30`);
          }
        } else {
          throw err;
        }
      }

      setBookings((prev) =>
        prev.map((b) =>
          b.id === bookingId
            ? {
                ...b,
                dayId: day.id,
                dateLabel: day.fullLabel,
                dateHeaderLabel: day.headerLabel,
                startTime,
                timeRangeLabel: timeRange,
              }
            : b
        )
      );

      return { day, startTime, timeRange };
    },
    [bookingsApi, bookings]
  );

  const cancelBooking = useCallback(
    async (bookingId, reason = 'Cancelled by customer') => {
      try {
        await bookingsApi.cancelBooking(bookingId, { reason });
      } catch (err) {
        if (err?.status !== 0) {
          throw err;
        }
      }
      setBookings((prev) =>
        prev.map((b) =>
          b.id === bookingId ? { ...b, status: 'Cancelled' } : b
        )
      );
    },
    [bookingsApi]
  );

  const markBookingReviewed = useCallback((bookingOrWorkOrderId) => {
    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingOrWorkOrderId || b.workOrderId === bookingOrWorkOrderId
          ? { ...b, reviewed: true }
          : b
      )
    );
  }, []);

  const getReviewForWorkOrder = useCallback(
    (workOrderId) => reviewsByWorkOrder[workOrderId] || null,
    [reviewsByWorkOrder]
  );

  const submitWorkOrderReview = useCallback(
    async (workOrderId, { rating, comment = '' }) => {
      if (reviewsByWorkOrder[workOrderId]) {
        throw new ApiError({
          status: 409,
          code: 'REVIEW_EXISTS',
          message: 'You have already reviewed this service.',
        });
      }

      const reviewRecord = {
        id: `rev-${Date.now()}`,
        workOrderId,
        rating: Number(rating),
        comment: String(comment || '').trim(),
        pointsEarned: REVIEW_POINTS_REWARD,
        submittedAt: new Date().toISOString(),
      };

      try {
        const res = await reviewsApi.submitReview(workOrderId, {
          rating,
          comment,
        });
        const merged = { ...reviewRecord, ...(res || {}) };
        setReviewsByWorkOrder((prev) => ({ ...prev, [workOrderId]: merged }));
        markBookingReviewed(workOrderId);
        setCustomer((prev) =>
          prev
            ? {
                ...prev,
                loyaltyPoints:
                  (prev.loyaltyPoints ?? 0) + (merged.pointsEarned ?? REVIEW_POINTS_REWARD),
                monthlyEarnedPoints:
                  (prev.monthlyEarnedPoints ?? 0) + (merged.pointsEarned ?? REVIEW_POINTS_REWARD),
              }
            : prev
        );
        return merged;
      } catch (err) {
        if (err?.status === 0) {
          setReviewsByWorkOrder((prev) => ({
            ...prev,
            [workOrderId]: reviewRecord,
          }));
          markBookingReviewed(workOrderId);
          setCustomer((prev) =>
            prev
              ? {
                  ...prev,
                  loyaltyPoints: (prev.loyaltyPoints ?? 0) + REVIEW_POINTS_REWARD,
                  monthlyEarnedPoints:
                    (prev.monthlyEarnedPoints ?? 0) + REVIEW_POINTS_REWARD,
                }
              : prev
          );
          return reviewRecord;
        }
        throw err;
      }
    },
    [reviewsByWorkOrder, reviewsApi, markBookingReviewed, setCustomer]
  );

  const value = useMemo(
    () => ({
      quotations,
      bookings,
      reviewsByWorkOrder,
      pendingSlot,
      setPendingSlot,
      getQuotationsForRequest,
      getQuotationById,
      getBookingById,
      confirmBookingFromQuotation,
      rescheduleBooking,
      cancelBooking,
      markBookingReviewed,
      getReviewForWorkOrder,
      submitWorkOrderReview,
    }),
    [
      quotations,
      bookings,
      reviewsByWorkOrder,
      pendingSlot,
      getQuotationsForRequest,
      getQuotationById,
      getBookingById,
      confirmBookingFromQuotation,
      rescheduleBooking,
      cancelBooking,
      markBookingReviewed,
      getReviewForWorkOrder,
      submitWorkOrderReview,
    ]
  );

  return (
    <CustomerBookingsContext.Provider value={value}>
      {children}
    </CustomerBookingsContext.Provider>
  );
}
