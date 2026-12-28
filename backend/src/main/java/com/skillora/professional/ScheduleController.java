package com.skillora.professional;

import com.skillora.identity.security.CurrentAccount;
import com.skillora.platform.idempotency.IdempotencyService;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ScheduleController {

    public record AvailabilityRequest(List<String> days, String start, String end, Boolean repeatWeekly,
                                      Long expectedVersion) {}

    public record BookingActionRequest(String reason, Long expectedVersion) {}

    public record RescheduleRequest(String day, String date, String start, String end, Long expectedVersion) {}

    private final ScheduleService schedule;
    private final IdempotencyService idempotency;

    public ScheduleController(ScheduleService schedule, IdempotencyService idempotency) {
        this.schedule = schedule;
        this.idempotency = idempotency;
    }

    @GetMapping("/professionals/me/availability")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ProfessionalDtos.AvailabilityView getAvailability(CurrentAccount current) {
        return schedule.getAvailability(current);
    }

    @PutMapping("/professionals/me/availability")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ProfessionalDtos.AvailabilityView saveAvailability(CurrentAccount current,
                                                              @RequestBody AvailabilityRequest req) {
        return schedule.saveAvailability(current, new ScheduleService.SaveAvailabilityCommand(
                req.days(), req.start(), req.end(), req.repeatWeekly(), req.expectedVersion()));
    }

    @GetMapping("/professionals/me/schedule")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ProfessionalDtos.ScheduleResponse getSchedule(CurrentAccount current) {
        return schedule.listSchedule(current);
    }

    @GetMapping("/bookings/{id}")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ProfessionalDtos.ScheduleEventView getBooking(CurrentAccount current, @PathVariable String id) {
        return schedule.getBooking(current, id);
    }

    @PostMapping("/bookings/{id}/confirm")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ProfessionalDtos.ScheduleEventView confirmBooking(
            CurrentAccount current,
            @PathVariable String id,
            @RequestBody(required = false) BookingActionRequest req,
            @RequestHeader(value = "Idempotency-Key", required = false) String key) {
        Long expected = req == null ? null : req.expectedVersion();
        return idempotency.execute(
                current.id().toString(),
                "booking-confirm",
                key,
                idempotency.fingerprint(id, expected),
                ProfessionalDtos.ScheduleEventView.class,
                () -> schedule.confirmBooking(current, id, expected));
    }

    @PostMapping("/bookings/{id}/decline")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ProfessionalDtos.ScheduleEventView declineBooking(
            CurrentAccount current,
            @PathVariable String id,
            @RequestBody(required = false) BookingActionRequest req,
            @RequestHeader(value = "Idempotency-Key", required = false) String key) {
        String reason = req == null ? null : req.reason();
        Long expected = req == null ? null : req.expectedVersion();
        return idempotency.execute(
                current.id().toString(),
                "booking-decline",
                key,
                idempotency.fingerprint(id, reason, expected),
                ProfessionalDtos.ScheduleEventView.class,
                () -> schedule.declineBooking(current, id, reason, expected));
    }

    @PostMapping("/bookings/{id}/reschedule")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ProfessionalDtos.ScheduleEventView rescheduleBooking(
            CurrentAccount current,
            @PathVariable String id,
            @RequestBody RescheduleRequest req,
            @RequestHeader(value = "Idempotency-Key", required = false) String key) {
        return idempotency.execute(
                current.id().toString(),
                "booking-reschedule",
                key,
                idempotency.fingerprint(id, req.day(), req.date(), req.start(), req.end(), req.expectedVersion()),
                ProfessionalDtos.ScheduleEventView.class,
                () -> schedule.rescheduleBooking(current, id, new ScheduleService.RescheduleCommand(
                        req.day(), req.date(), req.start(), req.end(), req.expectedVersion())));
    }

    @PostMapping("/bookings/{id}/cancel")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ProfessionalDtos.ScheduleEventView cancelBooking(
            CurrentAccount current,
            @PathVariable String id,
            @RequestBody(required = false) BookingActionRequest req,
            @RequestHeader(value = "Idempotency-Key", required = false) String key) {
        String reason = req == null ? null : req.reason();
        Long expected = req == null ? null : req.expectedVersion();
        return idempotency.execute(
                current.id().toString(),
                "booking-cancel",
                key,
                idempotency.fingerprint(id, reason, expected),
                ProfessionalDtos.ScheduleEventView.class,
                () -> schedule.cancelBooking(current, id, reason, expected));
    }
}
