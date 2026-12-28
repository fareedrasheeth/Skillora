package com.skillora.professional;

import java.time.Instant;
import java.util.List;
import java.util.Set;

/** DTO records aligned with frontend/android/src/features/professional/*.js normalizers. */
public final class ProfessionalDtos {

    private ProfessionalDtos() {}

    public record CategoryView(String id, String slug, String name, String description) {}

    public record CanonicalSkillView(String id, String name, String categoryId, List<String> aliases) {}

    public record FileRef(String id, String name, Long size) {}

    public record PortfolioSampleView(String id, String title, String description, String evidenceReference,
                                      String evidenceFileId, FileRef evidenceFile) {}

    public record PortfolioView(String serviceCategory, String serviceCategoryId, List<String> skills,
                                List<String> skillIds, List<PortfolioSampleView> portfolioSamples) {}

    public record VerificationView(String id, String legalName, FileRef identityDocument, FileRef tradeCertificate,
                                   String identityFileId, String tradeCertificateFileId, String status,
                                   String reviewNotes, Instant submittedAt, Instant reviewedAt, long version) {}

    public record ProfileView(String id, String email, String fullName, String phone, String trade,
                              String location, String experience, String serviceCategory, String serviceCategoryId,
                              List<String> skills, List<String> skillIds, List<PortfolioSampleView> portfolioSamples,
                              VerificationView verification, Set<String> roles, String status, boolean verified,
                              long version) {}

    public record QuoteItemView(String id, String description, long amount) {}

    public record QuoteView(String id, String requestId, String bookingId, String status, List<QuoteItemView> items,
                            String warranty, long total, long version, Instant createdAt, Instant updatedAt) {}

    public record ServiceRequestView(String id, String customer, String location, Double distanceKm,
                                     String preferredDate, String preferredTime, String title, String description,
                                     String urgency, String attachment, String attachmentFileId, String status,
                                     QuoteView quote, String bookingId, long version) {}

    public record AvailabilityView(List<String> days, String start, String end, boolean repeatWeekly, long version) {}

    public record ScheduleEventView(String id, String kind, String day, String date, String start, String end,
                                    int durationMinutes, String title, String customer, String location,
                                    String detail, String status, String quoteId, String workOrderId,
                                    String reason, long version) {}

    public record ScheduleResponse(AvailabilityView availability, List<ScheduleEventView> events) {}

    public record DashboardView(ProfileView profile, List<ScheduleEventView> scheduleEvents,
                                List<ServiceRequestView> serviceRequests, long openRequestCount,
                                ScheduleEventView nextBooking, boolean profileComplete) {}

    public record WorkOrderMessageView(String id, String sender, String body, Instant createdAt, List<String> fileIds) {}

    public record CompletionSubmissionView(String summary, String partsUsed, FileRef evidence, String evidenceFileId,
                                           long agreedTotal, Instant submittedAt, int revision,
                                           String correctionRequest) {}

    public record AcceptedQuoteView(long total, String warranty, List<QuoteItemView> items) {}

    public record WorkOrderView(String id, String bookingId, String quoteId, String conversationId, String title,
                                String status, String customer, String location, String address, String serviceDate,
                                String time, String summary, AcceptedQuoteView acceptedQuote,
                                List<WorkOrderMessageView> messages, CompletionSubmissionView completionSubmission,
                                long version) {}

    public record CompletedJobView(String id, String title, String customer, int day, String month, long amount,
                                   Integer rating, Instant completedAt, String bookingId, String workOrderId) {}

    public record DailyEarning(int day, long amount) {}

    public record EarningsSummaryView(long total, int jobCount, Double averageRating, int ratingCount,
                                      List<DailyEarning> dailyEarnings) {}
}
