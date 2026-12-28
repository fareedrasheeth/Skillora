package com.skillora.support;

import com.skillora.identity.security.CurrentAccount;
import com.skillora.platform.idempotency.IdempotencyService;
import com.skillora.platform.web.PageParams;
import com.skillora.platform.web.PageResponse;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/support")
public class SupportController {

    public record CreateTicketRequest(String subject, String description, String categoryId, String bookingId,
                                      List<String> fileIds) {}

    public record SendMessageRequest(String body, List<String> fileIds) {}

    public record MarkReadRequest(String throughMessageId) {}

    public record FeedbackRequest(Integer rating, String comment) {}

    private final SupportService support;
    private final IdempotencyService idempotency;

    public SupportController(SupportService support, IdempotencyService idempotency) {
        this.support = support;
        this.idempotency = idempotency;
    }

    @GetMapping("/ticket-categories")
    public Map<String, Object> ticketCategories() {
        return Map.of("items", support.listTicketCategories());
    }

    @PostMapping("/tickets")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ResponseEntity<SupportService.SupportTicketView> createTicket(
            CurrentAccount current,
            @RequestBody CreateTicketRequest req,
            @RequestHeader(value = "Idempotency-Key", required = false) String key) {
        var view = idempotency.execute(
                current.id().toString(),
                "support-ticket-create",
                key,
                idempotency.fingerprint(req.subject(), req.description(), req.categoryId(), req.bookingId(), req.fileIds()),
                SupportService.SupportTicketView.class,
                () -> support.createTicket(current, new SupportService.CreateTicketCommand(
                        req.subject(), req.description(), req.categoryId(), req.bookingId(), req.fileIds())));
        return ResponseEntity.status(HttpStatus.CREATED).body(view);
    }

    @GetMapping("/tickets")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public PageResponse<SupportService.SupportTicketView> listTickets(
            CurrentAccount current,
            @RequestParam(required = false) String scope,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        var pageable = PageParams.of(page, size, Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id")));
        return support.listTickets(current, scope, pageable);
    }

    @GetMapping("/tickets/{id}")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public SupportService.SupportTicketView getTicket(CurrentAccount current, @PathVariable String id) {
        return support.getTicket(current, id);
    }

    @GetMapping("/tickets/{id}/conversation")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public SupportService.ConversationView getConversation(CurrentAccount current, @PathVariable String id) {
        return support.getConversation(current, id);
    }

    @GetMapping("/tickets/{id}/messages")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public PageResponse<SupportService.SupportMessageView> listMessages(
            CurrentAccount current,
            @PathVariable String id,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        var pageable = PageParams.of(page, size, Sort.by(Sort.Order.asc("sequenceNo")));
        return support.listMessages(current, id, pageable);
    }

    @PostMapping("/tickets/{id}/messages")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ResponseEntity<SupportService.SupportMessageView> sendMessage(
            CurrentAccount current,
            @PathVariable String id,
            @RequestBody SendMessageRequest req,
            @RequestHeader(value = "Idempotency-Key", required = false) String key) {
        var view = idempotency.execute(
                current.id().toString(),
                "support-message-send",
                key,
                idempotency.fingerprint(id, req.body(), req.fileIds()),
                SupportService.SupportMessageView.class,
                () -> support.sendMessage(current, id, req.body(), req.fileIds()));
        return ResponseEntity.status(HttpStatus.CREATED).body(view);
    }

    @PutMapping("/tickets/{id}/conversation/read")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ResponseEntity<Void> markRead(CurrentAccount current, @PathVariable String id,
                                         @RequestBody MarkReadRequest req) {
        support.markRead(current, id, req.throughMessageId());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/tickets/{id}/referrals")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public PageResponse<SupportService.SupportReferralView> listReferrals(
            CurrentAccount current,
            @PathVariable String id,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        var pageable = PageParams.of(page, size, Sort.by(Sort.Order.asc("createdAt"), Sort.Order.asc("id")));
        return support.listReferrals(current, id, pageable);
    }

    @PostMapping("/tickets/{id}/feedback")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ResponseEntity<SupportService.SupportFeedbackView> submitFeedback(
            CurrentAccount current, @PathVariable String id, @RequestBody FeedbackRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(support.submitFeedback(current, id, req.rating(), req.comment()));
    }
}
