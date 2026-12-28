package com.skillora.professional;

import com.skillora.audit.AuditEntry;
import com.skillora.audit.AuditService;
import com.skillora.identity.security.CurrentAccount;
import com.skillora.platform.web.ApiException;
import com.skillora.platform.web.PageResponse;
import java.time.Clock;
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
public class QuoteService {

    public record QuoteItemInput(String description, long amount) {}

    public record SubmitQuoteCommand(List<QuoteItemInput> items, Long total, String warranty, Long expectedVersion) {}

    private static final Set<String> REVISABLE_STATUSES = Set.of("SENT", "REVISED", "DECLINED");
    private static final Set<String> WITHDRAWABLE_STATUSES = Set.of("SENT", "REVISED");

    private final ServiceRequestRepository requests;
    private final QuotationRepository quotes;
    private final ProfessionalProfileRepository profiles;
    private final AuditService audit;
    private final Clock clock;

    public QuoteService(ServiceRequestRepository requests, QuotationRepository quotes,
                        ProfessionalProfileRepository profiles, AuditService audit, Clock clock) {
        this.requests = requests;
        this.quotes = quotes;
        this.profiles = profiles;
        this.audit = audit;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProfessionalDtos.ServiceRequestView> listRequests(CurrentAccount current, String filter,
                                                                          Pageable pageable) {
        String categoryId = categoryId(current.id());
        Map<String, Quotation> myQuotes = quotes.findByProfessionalAccountId(current.id()).stream()
                .collect(Collectors.toMap(Quotation::getServiceRequestId, q -> q));
        if (filter == null || filter.isBlank() || "all".equalsIgnoreCase(filter)) {
            var page = requests.findVisibleForProfessional(current.id(), categoryId, pageable);
            return PageResponse.of(page, sr -> toRequestView(sr, myQuotes.get(sr.getId())));
        }
        String f = filter.trim().toLowerCase(Locale.ROOT);
        List<ProfessionalDtos.ServiceRequestView> all = requests.findAllVisibleForProfessional(current.id(), categoryId).stream()
                .filter(sr -> {
                    boolean hasQuote = myQuotes.containsKey(sr.getId());
                    if ("quoted".equals(f)) return hasQuote;
                    if ("open".equals(f)) return !hasQuote;
                    return true;
                })
                .map(sr -> toRequestView(sr, myQuotes.get(sr.getId())))
                .toList();
        int from = Math.min((int) pageable.getOffset(), all.size());
        int to = Math.min(from + pageable.getPageSize(), all.size());
        return new PageResponse<>(all.subList(from, to), pageable.getPageNumber(), pageable.getPageSize(), all.size());
    }

    @Transactional(readOnly = true)
    public List<ProfessionalDtos.ServiceRequestView> listAllVisibleRequests(CurrentAccount current) {
        String categoryId = categoryId(current.id());
        Map<String, Quotation> myQuotes = quotes.findByProfessionalAccountId(current.id()).stream()
                .collect(Collectors.toMap(Quotation::getServiceRequestId, q -> q));
        return requests.findAllVisibleForProfessional(current.id(), categoryId).stream()
                .map(sr -> toRequestView(sr, myQuotes.get(sr.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public ProfessionalDtos.ServiceRequestView getRequest(CurrentAccount current, String requestId) {
        ServiceRequest sr = requireVisibleRequest(current, requestId);
        Quotation q = quotes.findByServiceRequestIdAndProfessionalAccountId(sr.getId(), current.id()).orElse(null);
        return toRequestView(sr, q);
    }

    @Transactional
    public ProfessionalDtos.QuoteView submitQuote(CurrentAccount current, String requestId, SubmitQuoteCommand cmd) {
        ServiceRequest sr = requireVisibleRequest(current, requestId);
        if (quotes.countByServiceRequestIdAndProfessionalAccountId(sr.getId(), current.id()) > 0) {
            throw ApiException.conflict("QUOTE_ALREADY_EXISTS", "A quotation has already been submitted for this request.");
        }
        List<QuoteCalculator.QuoteLine> lines = toLines(cmd.items());
        long total = QuoteCalculator.validateAndTotal(lines, cmd.warranty(), cmd.total());

        var now = clock.instant();
        Quotation q = new Quotation(sr.getId(), current.id(), cmd.warranty().trim(), total, now);
        for (int i = 0; i < lines.size(); i++) {
            q.getItems().add(new QuotationItem(q, lines.get(i).description().trim(), lines.get(i).amount(), i));
        }
        quotes.saveAndFlush(q);
        audit.record(AuditEntry.of("QUOTE_SUBMITTED").target("quotation", q.getId())
                .details("requestId=" + sr.getId() + ",total=" + total));
        return toQuoteView(q);
    }

    @Transactional(readOnly = true)
    public ProfessionalDtos.QuoteView getQuote(CurrentAccount current, String quoteId) {
        return toQuoteView(requireOwnQuote(current, quoteId));
    }

    @Transactional
    public ProfessionalDtos.QuoteView reviseQuote(CurrentAccount current, String quoteId, SubmitQuoteCommand cmd) {
        Quotation q = requireOwnQuote(current, quoteId);
        if (cmd.expectedVersion() != null && q.getVersion() != cmd.expectedVersion()) {
            throw ApiException.conflict("STALE_VERSION", "This quote was modified elsewhere. Reload and try again.");
        }
        if (!REVISABLE_STATUSES.contains(q.getStatus())) {
            throw ApiException.conflict("QUOTE_NOT_REVISABLE", "This quote can no longer be revised.");
        }
        List<QuoteCalculator.QuoteLine> lines = toLines(cmd.items());
        long total = QuoteCalculator.validateAndTotal(lines, cmd.warranty(), cmd.total());

        q.getItems().clear();
        quotes.flush();
        for (int i = 0; i < lines.size(); i++) {
            q.getItems().add(new QuotationItem(q, lines.get(i).description().trim(), lines.get(i).amount(), i));
        }
        q.setWarranty(cmd.warranty().trim());
        q.setTotalAmount(total);
        q.setStatus("REVISED");
        q.touch(clock.instant());
        quotes.saveAndFlush(q);
        audit.record(AuditEntry.of("QUOTE_REVISED").target("quotation", q.getId()).details("total=" + total));
        return toQuoteView(q);
    }

    @Transactional
    public ProfessionalDtos.QuoteView withdrawQuote(CurrentAccount current, String quoteId, Long expectedVersion) {
        Quotation q = requireOwnQuote(current, quoteId);
        if (expectedVersion != null && q.getVersion() != expectedVersion) {
            throw ApiException.conflict("STALE_VERSION", "This quote was modified elsewhere. Reload and try again.");
        }
        if (!WITHDRAWABLE_STATUSES.contains(q.getStatus())) {
            throw ApiException.conflict("QUOTE_NOT_WITHDRAWABLE", "This quote cannot be withdrawn.");
        }
        q.setStatus("WITHDRAWN");
        q.touch(clock.instant());
        quotes.saveAndFlush(q);
        audit.record(AuditEntry.of("QUOTE_WITHDRAWN").target("quotation", q.getId()));
        return toQuoteView(q);
    }

    private ServiceRequest requireVisibleRequest(CurrentAccount current, String requestId) {
        ServiceRequest sr = requests.findById(requestId).orElseThrow(ApiException::notFound);
        String catId = categoryId(current.id());
        boolean assigned = current.id().equals(sr.getProfessionalAccountId());
        boolean openInCategory = sr.getProfessionalAccountId() == null
                && catId != null && catId.equals(sr.getServiceCategoryId());
        if (!assigned && !openInCategory) {
            throw ApiException.notFound();
        }
        return sr;
    }

    private Quotation requireOwnQuote(CurrentAccount current, String quoteId) {
        UUID id;
        try {
            id = UUID.fromString(quoteId);
        } catch (IllegalArgumentException ex) {
            throw ApiException.notFound();
        }
        return quotes.findByIdAndProfessionalAccountId(id, current.id()).orElseThrow(ApiException::notFound);
    }

    private String categoryId(UUID accountId) {
        return profiles.findById(accountId).map(ProfessionalProfile::getServiceCategoryId).orElse(null);
    }

    private static List<QuoteCalculator.QuoteLine> toLines(List<QuoteItemInput> items) {
        if (items == null) return List.of();
        return items.stream()
                .map(i -> i == null ? null : new QuoteCalculator.QuoteLine(i.description(), i.amount()))
                .toList();
    }

    public static ProfessionalDtos.QuoteView toQuoteView(Quotation q) {
        if (q == null) return null;
        return new ProfessionalDtos.QuoteView(
                q.getId().toString(),
                q.getServiceRequestId(),
                q.getBookingId(),
                q.getStatus().toLowerCase(Locale.ROOT),
                q.getItems().stream()
                        .map(i -> new ProfessionalDtos.QuoteItemView(i.getId().toString(), i.getDescription(), i.getAmount()))
                        .toList(),
                q.getWarranty(),
                q.getTotalAmount(),
                q.getVersion(),
                q.getCreatedAt(),
                q.getUpdatedAt());
    }

    private static ProfessionalDtos.ServiceRequestView toRequestView(ServiceRequest sr, Quotation quote) {
        return new ProfessionalDtos.ServiceRequestView(
                sr.getId(),
                sr.getCustomerName(),
                sr.getLocation(),
                sr.getDistanceKm(),
                sr.getPreferredDate(),
                sr.getPreferredTime(),
                sr.getTitle(),
                sr.getDescription(),
                sr.getUrgency(),
                sr.getAttachmentName(),
                sr.getAttachmentFileId() == null ? null : sr.getAttachmentFileId().toString(),
                sr.getStatus(),
                toQuoteView(quote),
                quote == null ? null : quote.getBookingId(),
                sr.getVersion());
    }
}
