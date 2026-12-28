package com.skillora.support;

import com.skillora.audit.AuditEntry;
import com.skillora.audit.AuditService;
import com.skillora.files.FilePurpose;
import com.skillora.files.FileService;
import com.skillora.identity.security.CurrentAccount;
import com.skillora.identity.security.Roles;
import com.skillora.platform.web.ApiException;
import com.skillora.platform.web.PageResponse;
import com.skillora.professional.ScheduleEventRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SupportService {

    private static final Set<String> REPLYABLE_STATUSES = Set.of(
            "OPEN", "ASSIGNED", "IN_PROGRESS", "WAITING_FOR_USER", "REOPENED");
    private static final Set<String> FEEDBACK_STATUSES = Set.of("RESOLVED", "CLOSED");

    public record TicketCategoryView(String id, String name) {}

    public record SupportMessageView(String id, int sequence, String sender, String body, Instant createdAt,
                                     List<String> fileIds) {}

    public record SupportReferralView(String id, String ticketId, String caseType, String state,
                                      Instant createdAt, Instant updatedAt) {}

    public record SupportFeedbackView(int rating, String comment, Instant submittedAt) {}

    public record SupportTicketView(String id, String subject, String category, String categoryId,
                                    String description, String status, String bookingId, Instant createdAt,
                                    Instant updatedAt, long version, List<SupportMessageView> messages,
                                    List<SupportReferralView> referrals, SupportFeedbackView feedback) {}

    public record ConversationView(String ticketId, String status, int lastMessageSequence,
                                   String readThroughMessageId) {}

    public record HelpCategoryView(String id, String name) {}

    public record HelpArticleView(String id, String title, String category, String categoryId, String summary,
                                  List<String> body, String content, int revision, long version,
                                  Boolean userHelpful) {}

    public record CreateTicketCommand(String subject, String description, String categoryId, String bookingId,
                                      List<String> fileIds) {}

    private final TicketCategoryRepository categories;
    private final SupportTicketRepository tickets;
    private final SupportTicketEventRepository events;
    private final SupportMessageRepository messages;
    private final SupportReadMarkerRepository readMarkers;
    private final SupportReferralRepository referrals;
    private final SupportFeedbackRepository feedbacks;
    private final HelpArticleCategoryRepository helpCategories;
    private final HelpArticleRepository helpArticles;
    private final HelpArticleFeedbackRepository helpFeedbacks;
    private final ScheduleEventRepository bookings;
    private final FileService files;
    private final AuditService audit;
    private final Clock clock;

    public SupportService(TicketCategoryRepository categories, SupportTicketRepository tickets,
                          SupportTicketEventRepository events, SupportMessageRepository messages,
                          SupportReadMarkerRepository readMarkers, SupportReferralRepository referrals,
                          SupportFeedbackRepository feedbacks, HelpArticleCategoryRepository helpCategories,
                          HelpArticleRepository helpArticles, HelpArticleFeedbackRepository helpFeedbacks,
                          ScheduleEventRepository bookings, FileService files, AuditService audit, Clock clock) {
        this.categories = categories;
        this.tickets = tickets;
        this.events = events;
        this.messages = messages;
        this.readMarkers = readMarkers;
        this.referrals = referrals;
        this.feedbacks = feedbacks;
        this.helpCategories = helpCategories;
        this.helpArticles = helpArticles;
        this.helpFeedbacks = helpFeedbacks;
        this.bookings = bookings;
        this.files = files;
        this.audit = audit;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<TicketCategoryView> listTicketCategories() {
        return categories.findByActiveTrueOrderByNameAsc().stream()
                .map(c -> new TicketCategoryView(c.getId(), c.getName()))
                .toList();
    }

    @Transactional
    public SupportTicketView createTicket(CurrentAccount current, CreateTicketCommand cmd) {
        String subject = trim(cmd.subject());
        String description = trim(cmd.description());
        String rawCat = trim(cmd.categoryId());
        String bookingId = emptyToNull(cmd.bookingId());

        Map<String, String> errors = new LinkedHashMap<>();
        if (subject.length() < 3 || subject.length() > 100) {
            errors.put("subject", "Enter a subject between 3 and 100 characters.");
        }
        if (description.length() < 10 || description.length() > 1000) {
            errors.put("description", "Describe the issue between 10 and 1,000 characters.");
        }
        TicketCategory cat = rawCat.isEmpty() ? null
                : categories.findById(rawCat).or(() -> categories.findByNameIgnoreCase(rawCat)).orElse(null);
        if (cat == null) {
            errors.put("categoryId", "Choose a valid support category.");
        }
        if (!errors.isEmpty()) throw ApiException.validation(errors);

        if (bookingId != null && !bookings.existsByIdAndProfessionalAccountIdAndKind(bookingId, current.id(), "BOOKING")) {
            throw ApiException.notFound();
        }

        List<UUID> fileUuids = parseFileIds(cmd.fileIds());
        var now = clock.instant();
        SupportTicket ticket = tickets.save(new SupportTicket(
                current.id(), subject, description, cat.getId(), cat.getName(), bookingId, now));
        if (!fileUuids.isEmpty()) {
            files.attach(fileUuids, SupportTicketFileAccessPolicy.PARENT_TYPE, ticket.getId(), current,
                    Set.of(FilePurpose.SUPPORT_ATTACHMENT));
        }
        events.save(new SupportTicketEvent(ticket.getId(), "CREATED", current.id(), null, "OPEN", null, now));
        String fileCsv = fileUuids.isEmpty() ? null
                : fileUuids.stream().map(UUID::toString).collect(Collectors.joining(","));
        messages.save(new SupportMessage(ticket.getId(), 1, current.id(), "professional", description, fileCsv, now));
        audit.record(AuditEntry.of("SUPPORT_TICKET_CREATED").target("support_ticket", ticket.getId())
                .details("category=" + cat.getId()));
        return toTicketView(ticket);
    }

    @Transactional(readOnly = true)
    public PageResponse<SupportTicketView> listTickets(CurrentAccount current, String scope, Pageable pageable) {
        if (scope == null || scope.isBlank()) {
            throw ApiException.validation("scope", "Support ticket queries require an explicit scope.");
        }
        if (!"own".equalsIgnoreCase(scope.trim())) {
            if (!current.hasRole(Roles.CUSTOMER_SUPPORT_OFFICER) && !current.hasRole(Roles.ADMINISTRATOR)) {
                throw ApiException.forbidden("FORBIDDEN", "You may only view your own support tickets.");
            }
            return PageResponse.of(tickets.findAll(pageable), this::toTicketView);
        }
        return PageResponse.of(tickets.findByRequesterAccountId(current.id(), pageable), this::toTicketView);
    }

    @Transactional(readOnly = true)
    public SupportTicketView getTicket(CurrentAccount current, String id) {
        return toTicketView(requireOwn(current, id));
    }

    @Transactional(readOnly = true)
    public ConversationView getConversation(CurrentAccount current, String id) {
        SupportTicket ticket = requireOwn(current, id);
        int lastSeq = messages.findTopByTicketIdOrderBySequenceNoDesc(ticket.getId())
                .map(SupportMessage::getSequenceNo).orElse(0);
        String readThrough = readMarkers.findById(new SupportReadMarker.Key(ticket.getId(), current.id()))
                .map(m -> m.getThroughMessageId().toString()).orElse(null);
        return new ConversationView(ticket.getId().toString(), ticket.getStatus(), lastSeq, readThrough);
    }

    @Transactional(readOnly = true)
    public PageResponse<SupportMessageView> listMessages(CurrentAccount current, String id, Pageable pageable) {
        SupportTicket ticket = requireOwn(current, id);
        return PageResponse.of(messages.findByTicketId(ticket.getId(), pageable), SupportService::toMessageView);
    }

    @Transactional
    public SupportMessageView sendMessage(CurrentAccount current, String id, String rawBody, List<String> fileIds) {
        SupportTicket ticket = requireOwn(current, id);
        if (!REPLYABLE_STATUSES.contains(ticket.getStatus())) {
            throw ApiException.conflict("TICKET_NOT_ACCEPTING_REPLIES", "This ticket is not accepting replies.");
        }
        String body = trim(rawBody);
        List<UUID> fileUuids = parseFileIds(fileIds);
        if (body.isEmpty() && fileUuids.isEmpty()) {
            throw ApiException.validation("body", "Enter a reply message or attach a file.");
        }
        if (body.length() > 1000) {
            throw ApiException.validation("body", "Keep the reply to 1,000 characters or fewer.");
        }
        if (!fileUuids.isEmpty()) {
            files.attach(fileUuids, SupportTicketFileAccessPolicy.PARENT_TYPE, ticket.getId(), current,
                    Set.of(FilePurpose.SUPPORT_ATTACHMENT));
        }

        int nextSeq = messages.findTopByTicketIdOrderBySequenceNoDesc(ticket.getId())
                .map(m -> m.getSequenceNo() + 1).orElse(1);
        var now = clock.instant();
        String fileCsv = fileUuids.isEmpty() ? null
                : fileUuids.stream().map(UUID::toString).collect(Collectors.joining(","));
        SupportMessage msg = messages.save(new SupportMessage(
                ticket.getId(), nextSeq, current.id(), "professional", body.isEmpty() ? null : body, fileCsv, now));
        if ("WAITING_FOR_USER".equals(ticket.getStatus())) {
            ticket.setStatus("IN_PROGRESS");
            events.save(new SupportTicketEvent(ticket.getId(), "STATUS_CHANGED", current.id(),
                    "WAITING_FOR_USER", "IN_PROGRESS", "Requester replied", now));
        }
        ticket.touch(now);
        tickets.save(ticket);
        return toMessageView(msg);
    }

    @Transactional
    public void markRead(CurrentAccount current, String id, String throughMessageId) {
        SupportTicket ticket = requireOwn(current, id);
        UUID msgId;
        try {
            msgId = UUID.fromString(throughMessageId);
        } catch (IllegalArgumentException | NullPointerException ex) {
            throw ApiException.validation("throughMessageId", "Provide a valid message ID.");
        }
        var now = clock.instant();
        var key = new SupportReadMarker.Key(ticket.getId(), current.id());
        SupportReadMarker marker = readMarkers.findById(key)
                .orElseGet(() -> new SupportReadMarker(ticket.getId(), current.id(), msgId, now));
        marker.setThroughMessageId(msgId);
        marker.setReadAt(now);
        readMarkers.save(marker);
    }

    @Transactional(readOnly = true)
    public PageResponse<SupportReferralView> listReferrals(CurrentAccount current, String id, Pageable pageable) {
        SupportTicket ticket = requireOwn(current, id);
        return PageResponse.of(referrals.findByTicketId(ticket.getId(), pageable), SupportService::toReferralView);
    }

    @Transactional
    public SupportFeedbackView submitFeedback(CurrentAccount current, String id, Integer rating, String rawComment) {
        SupportTicket ticket = requireOwn(current, id);
        if (!FEEDBACK_STATUSES.contains(ticket.getStatus())) {
            throw ApiException.conflict("TICKET_NOT_RESOLVED",
                    "Feedback is available after a ticket is resolved or closed.");
        }
        if (feedbacks.existsByTicketId(ticket.getId())) {
            throw ApiException.conflict("FEEDBACK_ALREADY_SUBMITTED",
                    "Feedback has already been submitted for this ticket.");
        }
        if (rating == null || rating < 1 || rating > 5) {
            throw ApiException.validation("rating", "Choose a rating from 1 to 5.");
        }
        String comment = trim(rawComment);
        if (comment.length() > 500) {
            throw ApiException.validation("comment", "Keep the optional comment to 500 characters or fewer.");
        }
        SupportFeedback saved = feedbacks.save(new SupportFeedback(ticket.getId(), rating, comment, clock.instant()));
        return new SupportFeedbackView(saved.getRating(), saved.getComment(), saved.getSubmittedAt());
    }

    // ---- Help Centre ----

    @Transactional(readOnly = true)
    public List<HelpCategoryView> listHelpCategories() {
        return helpCategories.findAll().stream()
                .map(c -> new HelpCategoryView(c.getId(), c.getName()))
                .toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<HelpArticleView> listHelpArticles(String query, Pageable pageable, CurrentAccount viewer) {
        String q = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        List<HelpArticleView> matching = helpArticles.findByStatusOrderByTitleAsc("PUBLISHED").stream()
                .filter(a -> q.isEmpty()
                        || a.getTitle().toLowerCase(Locale.ROOT).contains(q)
                        || a.getSummary().toLowerCase(Locale.ROOT).contains(q)
                        || a.getCategoryName().toLowerCase(Locale.ROOT).contains(q)
                        || a.getContent().toLowerCase(Locale.ROOT).contains(q))
                .map(a -> toArticleView(a, viewer))
                .toList();
        int from = Math.min((int) pageable.getOffset(), matching.size());
        int to = Math.min(from + pageable.getPageSize(), matching.size());
        return new PageResponse<>(matching.subList(from, to), pageable.getPageNumber(), pageable.getPageSize(),
                matching.size());
    }

    @Transactional(readOnly = true)
    public HelpArticleView getHelpArticle(String articleId, CurrentAccount viewer) {
        HelpArticle a = helpArticles.findById(articleId)
                .filter(art -> "PUBLISHED".equals(art.getStatus()))
                .orElseThrow(ApiException::notFound);
        return toArticleView(a, viewer);
    }

    @Transactional
    public Map<String, Object> submitHelpArticleFeedback(CurrentAccount current, String articleId, Boolean helpful) {
        HelpArticle a = helpArticles.findById(articleId)
                .filter(art -> "PUBLISHED".equals(art.getStatus()))
                .orElseThrow(ApiException::notFound);
        if (helpful == null) {
            throw ApiException.validation("helpful", "Specify whether this article was helpful.");
        }
        var key = new HelpArticleFeedback.Key(a.getId(), current.id());
        var now = clock.instant();
        HelpArticleFeedback fb = helpFeedbacks.findById(key)
                .orElseGet(() -> new HelpArticleFeedback(a.getId(), current.id(), helpful, now));
        fb.setHelpful(helpful);
        fb.setUpdatedAt(now);
        helpFeedbacks.save(fb);
        return Map.of("articleId", a.getId(), "helpful", helpful);
    }

    private SupportTicket requireOwn(CurrentAccount current, String id) {
        UUID uuid;
        try {
            uuid = UUID.fromString(id);
        } catch (IllegalArgumentException ex) {
            throw ApiException.notFound();
        }
        return tickets.findByIdAndRequesterAccountId(uuid, current.id()).orElseThrow(ApiException::notFound);
    }

    private SupportTicketView toTicketView(SupportTicket t) {
        List<SupportMessageView> msgs = messages.findByTicketIdOrderBySequenceNoAsc(t.getId()).stream()
                .map(SupportService::toMessageView).toList();
        List<SupportReferralView> refs = referrals.findByTicketIdOrderByCreatedAtAsc(t.getId()).stream()
                .map(SupportService::toReferralView).toList();
        SupportFeedbackView fb = feedbacks.findByTicketId(t.getId())
                .map(f -> new SupportFeedbackView(f.getRating(), f.getComment(), f.getSubmittedAt()))
                .orElse(null);
        return new SupportTicketView(t.getId().toString(), t.getSubject(), t.getCategoryName(), t.getCategoryId(),
                t.getDescription(), t.getStatus(), t.getBookingId(), t.getCreatedAt(), t.getUpdatedAt(),
                t.getVersion(), msgs, refs, fb);
    }

    private HelpArticleView toArticleView(HelpArticle a, CurrentAccount viewer) {
        List<String> paragraphs = Arrays.stream(a.getContent().split("\\R{2,}|\\R"))
                .map(String::trim).filter(s -> !s.isEmpty()).toList();
        Boolean userHelpful = viewer == null ? null
                : helpFeedbacks.findById(new HelpArticleFeedback.Key(a.getId(), viewer.id()))
                .map(HelpArticleFeedback::isHelpful).orElse(null);
        return new HelpArticleView(a.getId(), a.getTitle(), a.getCategoryName(), a.getCategoryId(),
                a.getSummary(), paragraphs, a.getContent(), a.getRevision(), a.getVersion(), userHelpful);
    }

    private static SupportMessageView toMessageView(SupportMessage m) {
        List<String> fids = m.getFileIds() == null || m.getFileIds().isBlank()
                ? List.of() : Arrays.asList(m.getFileIds().split(","));
        return new SupportMessageView(m.getId().toString(), m.getSequenceNo(), m.getSenderRole(),
                m.getBody() == null ? "" : m.getBody(), m.getCreatedAt(), fids);
    }

    private static SupportReferralView toReferralView(SupportReferral r) {
        return new SupportReferralView(r.getId().toString(), r.getTicketId().toString(), r.getCaseType(),
                r.getState(), r.getCreatedAt(), r.getUpdatedAt());
    }

    private static List<UUID> parseFileIds(List<String> raw) {
        if (raw == null || raw.isEmpty()) return List.of();
        return raw.stream().filter(s -> s != null && !s.isBlank()).map(s -> {
            try {
                return UUID.fromString(s.trim());
            } catch (IllegalArgumentException ex) {
                throw ApiException.validation("fileIds", "Invalid attachment file ID.");
            }
        }).toList();
    }

    private static String trim(String v) { return v == null ? "" : v.trim(); }
    private static String emptyToNull(String v) { return v == null || v.trim().isEmpty() ? null : v.trim(); }
}
