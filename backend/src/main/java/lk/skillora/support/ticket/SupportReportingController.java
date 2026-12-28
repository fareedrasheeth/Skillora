package lk.skillora.support.ticket;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/support")
class SupportReportingController {
    private final SupportReportingService reports;

    SupportReportingController(SupportReportingService reports) {
        this.reports = reports;
    }

    @GetMapping("/reporting-categories")
    ResponseEntity<List<TicketIntakeService.Category>> categories(@AuthenticationPrincipal Jwt jwt) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(reports.categories(TicketRequester.from(jwt)));
    }

    @GetMapping({"/dashboard", "/analytics"})
    ResponseEntity<SupportMetrics> report(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) UUID categoryId,
            @RequestParam(required = false) TicketPriority priority) {
        var metrics = reports.report(TicketRequester.from(jwt), from, to, categoryId, priority);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(metrics);
    }
}
