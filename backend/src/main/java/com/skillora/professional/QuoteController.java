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
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class QuoteController {

    public record QuoteItemRequest(String description, long amount) {}

    public record QuoteRequest(List<QuoteItemRequest> items, Long total, String warranty, Long expectedVersion) {}

    public record WithdrawRequest(Long expectedVersion) {}

    private final QuoteService quotes;
    private final IdempotencyService idempotency;

    public QuoteController(QuoteService quotes, IdempotencyService idempotency) {
        this.quotes = quotes;
        this.idempotency = idempotency;
    }

    @GetMapping("/professionals/me/service-requests")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public PageResponse<ProfessionalDtos.ServiceRequestView> listRequests(
            CurrentAccount current,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            @RequestParam(required = false) String filter) {
        var pageable = PageParams.of(page, size, Sort.by(Sort.Order.desc("createdAt"), Sort.Order.asc("id")));
        return quotes.listRequests(current, filter, pageable);
    }

    @GetMapping("/service-requests/{id}")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ProfessionalDtos.ServiceRequestView getRequest(CurrentAccount current, @PathVariable String id) {
        return quotes.getRequest(current, id);
    }

    @PostMapping("/service-requests/{id}/quotes")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ResponseEntity<ProfessionalDtos.QuoteView> submitQuote(
            CurrentAccount current,
            @PathVariable String id,
            @RequestBody QuoteRequest req,
            @RequestHeader(value = "Idempotency-Key", required = false) String key) {
        var cmd = toCommand(req);
        ProfessionalDtos.QuoteView view = idempotency.execute(
                current.id().toString(),
                "quote-submit",
                key,
                idempotency.fingerprint(id, req.items(), req.total(), req.warranty()),
                ProfessionalDtos.QuoteView.class,
                () -> quotes.submitQuote(current, id, cmd));
        return ResponseEntity.status(HttpStatus.CREATED).body(view);
    }

    @GetMapping("/quotes/{id}")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ProfessionalDtos.QuoteView getQuote(CurrentAccount current, @PathVariable String id) {
        return quotes.getQuote(current, id);
    }

    @PutMapping("/quotes/{id}")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ProfessionalDtos.QuoteView reviseQuote(CurrentAccount current, @PathVariable String id,
                                                  @RequestBody QuoteRequest req) {
        return quotes.reviseQuote(current, id, toCommand(req));
    }

    @PostMapping("/quotes/{id}/withdraw")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ProfessionalDtos.QuoteView withdrawQuote(CurrentAccount current, @PathVariable String id,
                                                    @RequestBody(required = false) WithdrawRequest req) {
        return quotes.withdrawQuote(current, id, req == null ? null : req.expectedVersion());
    }

    private static QuoteService.SubmitQuoteCommand toCommand(QuoteRequest req) {
        List<QuoteService.QuoteItemInput> items = req.items() == null ? List.of()
                : req.items().stream()
                .map(i -> i == null ? null : new QuoteService.QuoteItemInput(i.description(), i.amount()))
                .toList();
        return new QuoteService.SubmitQuoteCommand(items, req.total(), req.warranty(), req.expectedVersion());
    }
}
