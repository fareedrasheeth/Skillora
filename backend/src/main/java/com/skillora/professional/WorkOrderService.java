package com.skillora.professional;

import com.skillora.audit.AuditEntry;
import com.skillora.audit.AuditService;
import com.skillora.files.FileAsset;
import com.skillora.files.FilePurpose;
import com.skillora.files.FileService;
import com.skillora.identity.security.CurrentAccount;
import com.skillora.platform.web.ApiException;
import com.skillora.platform.web.PageResponse;
import java.time.Clock;
import java.time.ZoneOffset;
import java.time.format.TextStyle;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WorkOrderService {

    public static final String PARENT_TYPE = "work_order";

    public record SendMessageCommand(String body, List<String> fileIds) {}

    public record CompletionCommand(String summary, String partsUsed, String evidenceFileId, Long agreedTotal,
                                    Long expectedVersion) {}

    private final WorkOrderRepository workOrders;
    private final QuotationRepository quotes;
    private final ServiceConversationMessageRepository messages;
    private final FileService files;
    private final AuditService audit;
    private final Clock clock;

    public WorkOrderService(WorkOrderRepository workOrders, QuotationRepository quotes,
                            ServiceConversationMessageRepository messages, FileService files,
                            AuditService audit, Clock clock) {
        this.workOrders = workOrders;
        this.quotes = quotes;
        this.messages = messages;
        this.files = files;
        this.audit = audit;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProfessionalDtos.WorkOrderView> listWorkOrders(CurrentAccount current, Pageable pageable) {
        return PageResponse.of(workOrders.findByProfessionalAccountId(current.id(), pageable), this::toView);
    }

    @Transactional(readOnly = true)
    public ProfessionalDtos.WorkOrderView getWorkOrder(CurrentAccount current, String id) {
        return toView(requireOwn(current, id));
    }

    @Transactional
    public ProfessionalDtos.WorkOrderView startWork(CurrentAccount current, String id, Long expectedVersion) {
        WorkOrder wo = requireOwn(current, id);
        checkVersion(wo, expectedVersion);
        if (!"SCHEDULED".equals(wo.getStatus())) {
            throw ApiException.conflict("INVALID_WORK_ORDER_STATE", "Only scheduled work orders can be started.");
        }
        wo.setStatus("IN_PROGRESS");
        wo.touch(clock.instant());
        workOrders.saveAndFlush(wo);
        audit.record(AuditEntry.of("WORK_ORDER_STARTED").target(PARENT_TYPE, wo.getId()));
        return toView(wo);
    }

    @Transactional(readOnly = true)
    public PageResponse<ProfessionalDtos.WorkOrderMessageView> listMessages(CurrentAccount current,
                                                                            String conversationId, Pageable pageable) {
        WorkOrder wo = requireOwnByConversation(current, conversationId);
        return PageResponse.of(messages.findByConversationId(wo.getConversationId(), pageable),
                WorkOrderService::toMessageView);
    }

    @Transactional
    public ProfessionalDtos.WorkOrderMessageView sendMessage(CurrentAccount current, String conversationId,
                                                             SendMessageCommand cmd) {
        WorkOrder wo = requireOwnByConversation(current, conversationId);
        String body = cmd.body() == null ? "" : cmd.body().trim();
        List<UUID> fileUuids = parseFileIds(cmd.fileIds());
        if (body.isEmpty() && fileUuids.isEmpty()) {
            throw ApiException.validation("body", "A message body or attachment is required.");
        }
        if (body.length() > 1000) {
            throw ApiException.validation("body", "Keep the message to 1,000 characters or fewer.");
        }
        if (!fileUuids.isEmpty()) {
            files.attach(fileUuids, PARENT_TYPE, wo.getId(), current, Set.of(FilePurpose.SERVICE_CHAT_ATTACHMENT));
        }
        String fileCsv = fileUuids.isEmpty() ? null
                : fileUuids.stream().map(UUID::toString).collect(Collectors.joining(","));
        ServiceConversationMessage saved = messages.save(new ServiceConversationMessage(
                wo.getConversationId(), wo.getId(), current.id(), "professional",
                body.isEmpty() ? null : body, fileCsv, clock.instant()));
        return toMessageView(saved);
    }

    @Transactional
    public ProfessionalDtos.WorkOrderView submitCompletion(CurrentAccount current, String id, CompletionCommand cmd) {
        WorkOrder wo = requireOwn(current, id);
        checkVersion(wo, cmd.expectedVersion());
        boolean correction = "CORRECTION_REQUESTED".equals(wo.getStatus());
        if (!"IN_PROGRESS".equals(wo.getStatus()) && !correction) {
            throw ApiException.conflict("INVALID_WORK_ORDER_STATE", "Only in-progress work can be submitted for review.");
        }
        String summary = cmd.summary() == null ? "" : cmd.summary().trim();
        String partsUsed = cmd.partsUsed() == null ? "" : cmd.partsUsed().trim();
        Map<String, String> errors = new LinkedHashMap<>();
        if (summary.length() < 10 || summary.length() > 500) {
            errors.put("summary", "Describe the work performed in 10 to 500 characters.");
        }
        if (partsUsed.length() > 500) {
            errors.put("partsUsed", "Keep the parts note to 500 characters or fewer.");
        }
        UUID evidenceId = null;
        if (cmd.evidenceFileId() == null || cmd.evidenceFileId().isBlank()) {
            errors.put("evidenceFileId", "An uploaded completion evidence file ID is required.");
        } else {
            try {
                evidenceId = UUID.fromString(cmd.evidenceFileId().trim());
            } catch (IllegalArgumentException ex) {
                errors.put("evidenceFileId", "Invalid completion evidence file ID.");
            }
        }
        if (!errors.isEmpty()) throw ApiException.validation(errors);

        files.attach(List.of(evidenceId), PARENT_TYPE, wo.getId(), current,
                Set.of(FilePurpose.WORK_COMPLETION_EVIDENCE));

        var now = clock.instant();
        int nextRev = wo.getCompletionRevision() == null ? 1 : wo.getCompletionRevision() + 1;
        wo.setCompletionSummary(summary);
        wo.setCompletionPartsUsed(partsUsed);
        wo.setCompletionEvidenceFileId(evidenceId);
        wo.setCompletionSubmittedAt(now);
        wo.setCompletionRevision(nextRev);
        wo.setCorrectionRequest(null);
        wo.setStatus("AWAITING_REVIEW");
        wo.touch(now);
        workOrders.saveAndFlush(wo);

        audit.record(AuditEntry.of("WORK_COMPLETION_SUBMITTED").target(PARENT_TYPE, wo.getId())
                .details("revision=" + nextRev));
        return toView(wo);
    }

    @Transactional(readOnly = true)
    public PageResponse<ProfessionalDtos.CompletedJobView> listCompletedJobs(CurrentAccount current, Pageable pageable) {
        return PageResponse.of(
                workOrders.findByProfessionalAccountIdAndStatus(current.id(), "COMPLETED", pageable),
                WorkOrderService::toCompletedJobView);
    }

    @Transactional(readOnly = true)
    public ProfessionalDtos.EarningsSummaryView getEarningsSummary(CurrentAccount current) {
        List<WorkOrder> completed = workOrders
                .findByProfessionalAccountIdAndStatusOrderByCompletedAtDescIdDesc(current.id(), "COMPLETED");
        long total = 0L;
        int ratedCount = 0;
        long ratingSum = 0L;
        Map<Integer, Long> byDay = new TreeMap<>();
        for (WorkOrder wo : completed) {
            total += wo.getAgreedTotal();
            if (wo.getCustomerRating() != null && wo.getCustomerRating() >= 1 && wo.getCustomerRating() <= 5) {
                ratedCount++;
                ratingSum += wo.getCustomerRating();
            }
            var ts = wo.getCompletedAt() != null ? wo.getCompletedAt() : wo.getUpdatedAt();
            int day = ts.atZone(ZoneOffset.UTC).getDayOfMonth();
            byDay.merge(day, wo.getAgreedTotal(), Long::sum);
        }
        Double averageRating = ratedCount == 0 ? null : Math.round((ratingSum * 10.0) / ratedCount) / 10.0;
        List<ProfessionalDtos.DailyEarning> daily = byDay.entrySet().stream()
                .map(e -> new ProfessionalDtos.DailyEarning(e.getKey(), e.getValue()))
                .toList();
        return new ProfessionalDtos.EarningsSummaryView(total, completed.size(), averageRating, ratedCount, daily);
    }

    private WorkOrder requireOwn(CurrentAccount current, String id) {
        return workOrders.findByIdAndProfessionalAccountId(id, current.id()).orElseThrow(ApiException::notFound);
    }

    private WorkOrder requireOwnByConversation(CurrentAccount current, String conversationId) {
        WorkOrder wo = workOrders.findByConversationId(conversationId).orElseThrow(ApiException::notFound);
        if (!current.id().equals(wo.getProfessionalAccountId())) {
            throw ApiException.notFound();
        }
        return wo;
    }

    private static void checkVersion(WorkOrder wo, Long expected) {
        if (expected != null && wo.getVersion() != expected) {
            throw ApiException.conflict("STALE_VERSION", "This work order was updated elsewhere. Reload and try again.");
        }
    }

    private ProfessionalDtos.WorkOrderView toView(WorkOrder wo) {
        List<ProfessionalDtos.QuoteItemView> quoteItems = List.of();
        if (wo.getQuoteId() != null) {
            Quotation q = quotes.findById(wo.getQuoteId()).orElse(null);
            if (q != null) {
                quoteItems = q.getItems().stream()
                        .map(i -> new ProfessionalDtos.QuoteItemView(i.getId().toString(), i.getDescription(), i.getAmount()))
                        .toList();
            }
        }
        ProfessionalDtos.CompletionSubmissionView completion = null;
        if (wo.getCompletionSubmittedAt() != null) {
            ProfessionalDtos.FileRef ref = null;
            if (wo.getCompletionEvidenceFileId() != null) {
                FileAsset asset = files.find(wo.getCompletionEvidenceFileId()).orElse(null);
                if (asset != null) {
                    ref = new ProfessionalDtos.FileRef(asset.getId().toString(), asset.getOriginalName(), asset.getSizeBytes());
                }
            }
            completion = new ProfessionalDtos.CompletionSubmissionView(
                    wo.getCompletionSummary() == null ? "" : wo.getCompletionSummary(),
                    wo.getCompletionPartsUsed() == null ? "" : wo.getCompletionPartsUsed(),
                    ref,
                    wo.getCompletionEvidenceFileId() == null ? null : wo.getCompletionEvidenceFileId().toString(),
                    wo.getAgreedTotal(),
                    wo.getCompletionSubmittedAt(),
                    wo.getCompletionRevision() == null ? 1 : wo.getCompletionRevision(),
                    wo.getCorrectionRequest());
        }
        List<ProfessionalDtos.WorkOrderMessageView> msgs = messages
                .findByConversationIdOrderByCreatedAtAscIdAsc(wo.getConversationId()).stream()
                .map(WorkOrderService::toMessageView)
                .toList();
        return new ProfessionalDtos.WorkOrderView(
                wo.getId(),
                wo.getBookingId(),
                wo.getQuoteId() == null ? null : wo.getQuoteId().toString(),
                wo.getConversationId(),
                wo.getTitle(),
                wo.getStatus(),
                wo.getCustomerName(),
                wo.getLocation(),
                wo.getAddress(),
                wo.getServiceDate(),
                wo.getTimeRange(),
                wo.getSummary(),
                new ProfessionalDtos.AcceptedQuoteView(wo.getAgreedTotal(), wo.getWarranty(), quoteItems),
                msgs,
                completion,
                wo.getVersion());
    }

    private static ProfessionalDtos.WorkOrderMessageView toMessageView(ServiceConversationMessage m) {
        List<String> fids = m.getFileIds() == null || m.getFileIds().isBlank()
                ? List.of()
                : Arrays.asList(m.getFileIds().split(","));
        return new ProfessionalDtos.WorkOrderMessageView(
                m.getId().toString(),
                m.getSenderRole(),
                m.getBody() == null ? "" : m.getBody(),
                m.getCreatedAt(),
                fids);
    }

    private static ProfessionalDtos.CompletedJobView toCompletedJobView(WorkOrder wo) {
        var ts = wo.getCompletedAt() != null ? wo.getCompletedAt() : wo.getUpdatedAt();
        var zdt = ts.atZone(ZoneOffset.UTC);
        return new ProfessionalDtos.CompletedJobView(
                wo.getId(),
                wo.getTitle(),
                wo.getCustomerName(),
                zdt.getDayOfMonth(),
                zdt.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH),
                wo.getAgreedTotal(),
                wo.getCustomerRating(),
                ts,
                wo.getBookingId(),
                wo.getId());
    }

    private static List<UUID> parseFileIds(List<String> raw) {
        if (raw == null || raw.isEmpty()) return List.of();
        return raw.stream().filter(s -> s != null && !s.isBlank()).map(s -> {
            try {
                return UUID.fromString(s.trim());
            } catch (IllegalArgumentException ex) {
                throw ApiException.validation("fileIds", "Invalid file ID.");
            }
        }).toList();
    }
}
