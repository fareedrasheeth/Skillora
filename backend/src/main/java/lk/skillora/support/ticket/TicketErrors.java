package lk.skillora.support.ticket;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@RestControllerAdvice(basePackageClasses = TicketController.class)
class TicketErrors {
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
