package lk.skillora.support.ticket;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/support")
class TicketIntakeController {

    private static final int MAX_KEY_LENGTH = 255;
    private final TicketIntakeService intake;

    TicketIntakeController(TicketIntakeService intake) {
        this.intake = intake;
    }

    @GetMapping("/ticket-categories")
    List<TicketIntakeService.Category> categories(@AuthenticationPrincipal Jwt jwt) {
        TicketRequester requester = TicketRequester.from(jwt);
        if (!requester.canSubmit() && !requester.roles().contains("CUSTOMER_SUPPORT_OFFICER")) {
            throw TicketIntakeException.forbidden();
        }
        return intake.activeCategories();
    }

    @PostMapping("/tickets")
    @ResponseStatus(HttpStatus.CREATED)
    CreatedTicket create(@AuthenticationPrincipal Jwt jwt,
                         @RequestHeader(value = "Idempotency-Key", required = false) String key,
                         @Valid @RequestBody TicketCreate request) {
        if (key == null || key.isBlank() || key.length() > MAX_KEY_LENGTH) {
            throw TicketIntakeException.invalid("Idempotency-Key", "Supply a valid idempotency key.");
        }
        return intake.create(TicketRequester.from(jwt), key, request);
    }

    record ErrorResponse(String code, String message, Map<String, String> fieldErrors, UUID requestId) {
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
        error.getBindingResult().getFieldErrors().forEach(field ->
                fields.putIfAbsent(field.getField(), field.getDefaultMessage()));
        return new ErrorResponse("VALIDATION_ERROR", "Check the ticket fields.", fields, UUID.randomUUID());
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    ErrorResponse malformedRequest() {
        return new ErrorResponse("INVALID_REQUEST", "Check the request body and identifiers.",
                Map.of(), UUID.randomUUID());
    }
}
