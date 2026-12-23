package lk.skillora.support.ticket;

import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/support")
class TicketController {

    private static final int MAX_KEY_LENGTH = 255;
    private final TicketIntakeService intake;
    private final TicketQueryService queries;
    private final TicketAssignmentService assignments;
    private final TicketTriageService triage;
    private final TicketLifecycleService lifecycle;
    private final TicketMessageService messages;
    private final TicketAttachmentService attachments;
    private final TicketNotificationService notifications;
    private final TicketOversightService oversight;
    private final TicketFeedbackService feedback;

    TicketController(TicketIntakeService intake, TicketQueryService queries,
                     TicketAssignmentService assignments, TicketTriageService triage,
                     TicketLifecycleService lifecycle, TicketMessageService messages, TicketAttachmentService attachments,
                     TicketNotificationService notifications, TicketOversightService oversight,
                     TicketFeedbackService feedback) {
        this.intake = intake;
        this.queries = queries;
        this.assignments = assignments;
        this.triage = triage;
        this.lifecycle = lifecycle;
        this.messages = messages;
        this.attachments = attachments;
        this.notifications = notifications;
        this.oversight = oversight;
        this.feedback = feedback;
    }

    @PostMapping("/tickets/{id}/feedback")
    @ResponseStatus(HttpStatus.CREATED)
    TicketFeedbackService.Receipt rate(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                                       @RequestBody SupportFeedbackCreate request) {
        return feedback.submit(TicketRequester.from(jwt), id, request);
    }

    @GetMapping("/notifications")
    TicketQueryService.TicketPage<TicketNotificationService.Item> notifications(
            @AuthenticationPrincipal Jwt jwt, @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return notifications.list(TicketRequester.from(jwt), page, size);
    }

    @GetMapping("/notifications/{id}")
    TicketNotificationService.Item notification(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        return notifications.get(TicketRequester.from(jwt), id);
    }

    @PutMapping("/notifications/{id}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void readNotification(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id) {
        notifications.markRead(TicketRequester.from(jwt), id);
    }

    private static TicketOversightService.Request oversightRequest(HttpHeaders headers) {
        return new TicketOversightService.Request(headers.getFirst("X-Oversight-Purpose"),
                headers.getFirst("X-Oversight-Reason"));
    }

    private static boolean requestsOversight(HttpHeaders headers) {
        return headers.containsHeader("X-Oversight-Purpose") || headers.containsHeader("X-Oversight-Reason");
    }

    @GetMapping("/tickets")
    TicketQueryService.TicketPage<?> list(@AuthenticationPrincipal Jwt jwt, @Valid @ModelAttribute TicketQuery query,
                                          @RequestHeader HttpHeaders headers) {
        TicketRequester actor = TicketRequester.from(jwt);
        return query.scope().equals("oversight") || requestsOversight(headers)
                ? oversight.list(actor, query, oversightRequest(headers)) : queries.list(actor, query);
    }

    @GetMapping("/tickets/{id}")
    TicketDetail detail(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id, @RequestHeader HttpHeaders headers) {
        TicketRequester actor = TicketRequester.from(jwt);
        return requestsOversight(headers) ? oversight.detail(actor, id, oversightRequest(headers))
                : queries.detail(actor, id);
    }

    @PostMapping(value = "/attachments", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    TicketAttachmentService.Receipt uploadForIntake(@AuthenticationPrincipal Jwt jwt,
                                                    @RequestParam(required = false) UUID companyId,
                                                    @RequestParam(required = false) MultipartFile file) {
        return attachments.uploadForIntake(TicketRequester.from(jwt), companyId, file);
    }

    @PostMapping(value = "/tickets/{id}/attachments", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    TicketAttachmentService.Receipt uploadForMessage(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                                                     @RequestParam(required = false) MultipartFile file) {
        return attachments.uploadForMessage(TicketRequester.from(jwt), id, file);
    }

    @GetMapping("/tickets/{id}/attachments/{fileId}")
    ResponseEntity<byte[]> download(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id, @PathVariable UUID fileId,
                                    @RequestHeader HttpHeaders headers) {
        TicketRequester actor = TicketRequester.from(jwt);
        var file = requestsOversight(headers) ? oversight.download(actor, id, fileId, oversightRequest(headers))
                : attachments.download(actor, id, fileId);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename(file.fileName(), StandardCharsets.UTF_8).build().toString())
                .header("X-Content-Type-Options", "nosniff")
                .cacheControl(CacheControl.noStore())
                .body(file.content());
    }

    @GetMapping("/tickets/{id}/conversation")
    ConversationView conversation(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                                  @RequestHeader HttpHeaders headers) {
        TicketRequester actor = TicketRequester.from(jwt);
        return requestsOversight(headers) ? oversight.conversation(actor, id, oversightRequest(headers))
                : queries.conversation(actor, id);
    }

    @PutMapping("/tickets/{id}/conversation/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void markRead(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                  @Valid @RequestBody ReadMarker marker) {
        messages.markRead(TicketRequester.from(jwt), id, marker.throughMessageId());
    }

    @GetMapping("/tickets/{id}/messages")
    TicketQueryService.TicketPage<MessageView> history(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                                                       @RequestHeader HttpHeaders headers,
                                                       @RequestParam(defaultValue = "0") int page,
                                                       @RequestParam(defaultValue = "20") int size) {
        TicketRequester actor = TicketRequester.from(jwt);
        return requestsOversight(headers) ? oversight.history(actor, id, page, size, oversightRequest(headers))
                : queries.messageHistory(actor, id, page, size);
    }

    @PostMapping("/tickets/{id}/messages")
    @ResponseStatus(HttpStatus.CREATED)
    MessageView sendMessage(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                            @RequestHeader(value = "Idempotency-Key", required = false) String key,
                            @Valid @RequestBody SupportMessageCreate request) {
        checkKey(key);
        return messages.send(TicketRequester.from(jwt), id, key, request);
    }

    @PutMapping("/tickets/{id}/assignment")
    TicketUpdateResult assign(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                              @Valid @RequestBody AssignmentUpdate request) {
        return assignments.assign(TicketRequester.from(jwt), id, request);
    }

    @PatchMapping("/tickets/{id}")
    TicketUpdateResult triage(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                              @Valid @RequestBody TicketTriage request) {
        return triage.update(TicketRequester.from(jwt), id, request);
    }

    @PostMapping("/tickets/{id}/transitions")
    TicketDetail transition(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                            @Valid @RequestBody TicketTransition request) {
        return lifecycle.transition(TicketRequester.from(jwt), id, request);
    }

    @GetMapping("/ticket-categories")
    List<TicketIntakeService.Category> categories(@AuthenticationPrincipal Jwt jwt) {
        TicketRequester requester = TicketRequester.from(jwt);
        if (!requester.canSubmit() && !requester.isOfficer()) {
            throw TicketIntakeException.forbidden();
        }
        return intake.activeCategories();
    }

    @PostMapping("/tickets")
    @ResponseStatus(HttpStatus.CREATED)
    CreatedTicket create(@AuthenticationPrincipal Jwt jwt,
                         @RequestHeader(value = "Idempotency-Key", required = false) String key,
                         @Valid @RequestBody TicketCreate request) {
        checkKey(key);
        return intake.create(TicketRequester.from(jwt), key, request);
    }

    private static void checkKey(String key) {
        if (key == null || key.isBlank() || key.length() > MAX_KEY_LENGTH) {
            throw TicketIntakeException.invalid("Idempotency-Key", "Supply a valid idempotency key.");
        }
    }

    record ErrorResponse(String code, String message, Map<String, String> fieldErrors, UUID requestId) {
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    ErrorResponse invalidParameter(MethodArgumentTypeMismatchException error) {
        return new ErrorResponse("VALIDATION_ERROR", "Invalid ticket parameter.",
                Map.of(error.getName(), "Invalid value."), UUID.randomUUID());
    }

    @ExceptionHandler(TicketIntakeException.class)
    ResponseEntity<ErrorResponse> intakeError(TicketIntakeException error) {
        return ResponseEntity.status(error.status).body(new ErrorResponse(
                error.code, error.getMessage(), error.fields, UUID.randomUUID()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    ErrorResponse validationError(MethodArgumentNotValidException error) {
        Map<String, String> fields = new LinkedHashMap<>();
        error.getBindingResult().getFieldErrors().forEach(field -> {
            String message = field.isBindingFailure() ? "Invalid value." : field.getDefaultMessage();
            fields.putIfAbsent(field.getField(), message);
        });
        return new ErrorResponse("VALIDATION_ERROR", "Check the ticket fields.", fields, UUID.randomUUID());
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    ErrorResponse malformedRequest() {
        return new ErrorResponse("INVALID_REQUEST", "Check the request body and identifiers.",
                Map.of(), UUID.randomUUID());
    }
}
