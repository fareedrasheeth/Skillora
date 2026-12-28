package com.skillora.professional;

import com.skillora.identity.security.CurrentAccount;
import com.skillora.platform.idempotency.IdempotencyService;
import com.skillora.platform.web.PageParams;
import com.skillora.platform.web.PageResponse;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class WorkOrderController {

    public record StartWorkRequest(Long expectedVersion) {}

    public record SendMessageRequest(String body, List<String> fileIds) {}

    public record CompletionRequest(String summary, String partsUsed, String evidenceFileId, Long agreedTotal,
                                    Long expectedVersion) {}

    private final WorkOrderService workOrders;
    private final IdempotencyService idempotency;

    public WorkOrderController(WorkOrderService workOrders, IdempotencyService idempotency) {
        this.workOrders = workOrders;
        this.idempotency = idempotency;
    }

    @GetMapping("/professionals/me/work-orders")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public PageResponse<ProfessionalDtos.WorkOrderView> listWorkOrders(
            CurrentAccount current,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        var pageable = PageParams.of(page, size, Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id")));
        return workOrders.listWorkOrders(current, pageable);
    }

    @GetMapping("/work-orders/{id}")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ProfessionalDtos.WorkOrderView getWorkOrder(CurrentAccount current, @PathVariable String id) {
        return workOrders.getWorkOrder(current, id);
    }

    @PostMapping("/work-orders/{id}/start")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ProfessionalDtos.WorkOrderView startWork(
            CurrentAccount current,
            @PathVariable String id,
            @RequestBody(required = false) StartWorkRequest req,
            @RequestHeader(value = "Idempotency-Key", required = false) String key) {
        Long expected = req == null ? null : req.expectedVersion();
        return idempotency.execute(
                current.id().toString(),
                "work-order-start",
                key,
                idempotency.fingerprint(id, expected),
                ProfessionalDtos.WorkOrderView.class,
                () -> workOrders.startWork(current, id, expected));
    }

    @GetMapping("/conversations/{conversationId}/messages")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public PageResponse<ProfessionalDtos.WorkOrderMessageView> listMessages(
            CurrentAccount current,
            @PathVariable String conversationId,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        var pageable = PageParams.of(page, size, Sort.by(Sort.Order.asc("createdAt"), Sort.Order.asc("id")));
        return workOrders.listMessages(current, conversationId, pageable);
    }

    @PostMapping("/conversations/{conversationId}/messages")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ResponseEntity<ProfessionalDtos.WorkOrderMessageView> sendMessage(
            CurrentAccount current,
            @PathVariable String conversationId,
            @RequestBody SendMessageRequest req,
            @RequestHeader(value = "Idempotency-Key", required = false) String key) {
        var view = idempotency.execute(
                current.id().toString(),
                "service-chat-send",
                key,
                idempotency.fingerprint(conversationId, req.body(), req.fileIds()),
                ProfessionalDtos.WorkOrderMessageView.class,
                () -> workOrders.sendMessage(current, conversationId,
                        new WorkOrderService.SendMessageCommand(req.body(), req.fileIds())));
        return ResponseEntity.status(HttpStatus.CREATED).body(view);
    }

    @PostMapping("/work-orders/{id}/completion")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ProfessionalDtos.WorkOrderView submitCompletion(
            CurrentAccount current,
            @PathVariable String id,
            @RequestBody CompletionRequest req,
            @RequestHeader(value = "Idempotency-Key", required = false) String key) {
        return idempotency.execute(
                current.id().toString(),
                "work-order-completion",
                key,
                idempotency.fingerprint(id, req.summary(), req.partsUsed(), req.evidenceFileId(),
                        req.agreedTotal(), req.expectedVersion()),
                ProfessionalDtos.WorkOrderView.class,
                () -> workOrders.submitCompletion(current, id, new WorkOrderService.CompletionCommand(
                        req.summary(), req.partsUsed(), req.evidenceFileId(), req.agreedTotal(),
                        req.expectedVersion())));
    }

    @GetMapping("/professionals/me/completed-jobs")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public PageResponse<ProfessionalDtos.CompletedJobView> listCompletedJobs(
            CurrentAccount current,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        var pageable = PageParams.of(page, size, Sort.by(Sort.Order.desc("completedAt"), Sort.Order.desc("id")));
        return workOrders.listCompletedJobs(current, pageable);
    }

    @GetMapping("/professionals/me/earnings")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ProfessionalDtos.EarningsSummaryView earnings(CurrentAccount current) {
        return workOrders.getEarningsSummary(current);
    }
}
