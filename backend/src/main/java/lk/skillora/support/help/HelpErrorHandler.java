package lk.skillora.support.help;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.Map;
import java.util.UUID;

@RestControllerAdvice(basePackageClasses = HelpErrorHandler.class)
class HelpErrorHandler {
    record ErrorResponse(String code, String message, Map<String, String> fieldErrors, UUID requestId) {
    }

    @ExceptionHandler(HelpException.class)
    ResponseEntity<ErrorResponse> helpError(HelpException error) {
        return ResponseEntity.status(error.status).body(new ErrorResponse(
                error.code, error.getMessage(), error.fields, UUID.randomUUID()));
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    ErrorResponse invalidParameter(MethodArgumentTypeMismatchException error) {
        return new ErrorResponse("VALIDATION_ERROR", "Invalid parameter.",
                Map.of(error.getName(), "Invalid value."), UUID.randomUUID());
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    ErrorResponse malformedRequest() {
        return new ErrorResponse("INVALID_REQUEST", "Check the request body.", Map.of(), UUID.randomUUID());
    }
}
