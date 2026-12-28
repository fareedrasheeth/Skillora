package com.skillora.professional;

import com.skillora.audit.AuditEntry;
import com.skillora.audit.AuditService;
import com.skillora.identity.security.CurrentAccount;
import com.skillora.notifications.NotificationCommand;
import com.skillora.notifications.NotificationService;
import com.skillora.platform.web.ApiException;
import java.time.Clock;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ScheduleService {

    public record SaveAvailabilityCommand(List<String> days, String start, String end, Boolean repeatWeekly,
                                          Long expectedVersion) {}

    public record RescheduleCommand(String day, String date, String start, String end, Long expectedVersion) {}

    private static final String DEFAULT_DAYS = "mon,tue,wed,thu,fri";
    private static final String DEFAULT_START = "09:00";
    private static final String DEFAULT_END = "17:00";

    private final ProfessionalAvailabilityRepository availabilityRepo;
    private final ScheduleEventRepository eventRepo;
    private final WorkOrderRepository workOrderRepo;
    private final QuotationRepository quoteRepo;
    private final NotificationService notifications;
    private final AuditService audit;
    private final Clock clock;

    public ScheduleService(ProfessionalAvailabilityRepository availabilityRepo, ScheduleEventRepository eventRepo,
                           WorkOrderRepository workOrderRepo, QuotationRepository quoteRepo,
                           NotificationService notifications, AuditService audit, Clock clock) {
        this.availabilityRepo = availabilityRepo;
        this.eventRepo = eventRepo;
        this.workOrderRepo = workOrderRepo;
        this.quoteRepo = quoteRepo;
        this.notifications = notifications;
        this.audit = audit;
        this.clock = clock;
    }

    @Transactional
    public ProfessionalDtos.AvailabilityView getAvailability(CurrentAccount current) {
        return toAvailabilityView(getOrCreateAvailability(current.id()));
    }

    @Transactional
    public ProfessionalDtos.AvailabilityView saveAvailability(CurrentAccount current, SaveAvailabilityCommand cmd) {
        // Ensure row exists before locking
        getOrCreateAvailability(current.id());
        ProfessionalAvailability avail = availabilityRepo.findByAccountIdForUpdate(current.id())
                .orElseThrow(ApiException::notFound);

        if (cmd.expectedVersion() != null && avail.getVersion() != cmd.expectedVersion()) {
            throw ApiException.conflict("STALE_VERSION", "Availability was updated elsewhere. Reload and try again.");
        }

        Set<String> days = ScheduleConflictChecker.normalizeDays(cmd.days());
        String start = cmd.start() == null ? "" : cmd.start().trim();
        String end = cmd.end() == null ? "" : cmd.end().trim();
        ScheduleConflictChecker.validateAvailability(days, start, end);

        int startMin = ScheduleConflictChecker.parseMinutes(start);
        int endMin = ScheduleConflictChecker.parseMinutes(end);
        List<ScheduleEvent> events = eventRepo
                .findByProfessionalAccountIdOrderByDayOfWeekAscStartMinutesAscIdAsc(current.id());
        List<ScheduleConflictChecker.ActiveEvent> conflicts = ScheduleConflictChecker.findAvailabilityConflicts(
                days, startMin, endMin, toActiveEvents(events));
        if (!conflicts.isEmpty()) {
            Set<String> conflictIds = conflicts.stream().map(ScheduleConflictChecker.ActiveEvent::id)
                    .collect(java.util.stream.Collectors.toSet());
            List<ProfessionalDtos.ScheduleEventView> conflictViews = events.stream()
                    .filter(e -> conflictIds.contains(e.getId()))
                    .map(ScheduleService::toEventView)
                    .toList();
            throw ApiException.conflict("AVAILABILITY_CONFLICT",
                    "Existing active bookings fall outside the new working hours.",
                    Map.of("conflicts", conflictViews));
        }

        avail.setDaysCsv(ScheduleConflictChecker.toDaysCsv(days));
        avail.setStartTime(start);
        avail.setEndTime(end);
        if (cmd.repeatWeekly() != null) avail.setRepeatWeekly(cmd.repeatWeekly());
        avail.touch(clock.instant());
        availabilityRepo.saveAndFlush(avail);
        audit.record(AuditEntry.of("AVAILABILITY_UPDATED").target("availability", current.id())
                .details("window=" + start + "-" + end));
        return toAvailabilityView(avail);
    }

    @Transactional
    public ProfessionalDtos.ScheduleResponse listSchedule(CurrentAccount current) {
        ProfessionalAvailability avail = getOrCreateAvailability(current.id());
        List<ProfessionalDtos.ScheduleEventView> events = eventRepo
                .findByProfessionalAccountIdOrderByDayOfWeekAscStartMinutesAscIdAsc(current.id()).stream()
                .map(ScheduleService::toEventView)
                .toList();
        return new ProfessionalDtos.ScheduleResponse(toAvailabilityView(avail), events);
    }

    @Transactional(readOnly = true)
    public ProfessionalDtos.ScheduleEventView getBooking(CurrentAccount current, String bookingId) {
        ScheduleEvent ev = requireOwnBooking(current, bookingId);
        return toEventView(ev);
    }

    @Transactional
    public ProfessionalDtos.ScheduleEventView confirmBooking(CurrentAccount current, String bookingId,
                                                             Long expectedVersion) {
        // Pessimistic lock serialises concurrent confirmations/reschedules for the same professional
        getOrCreateAvailability(current.id());
        ProfessionalAvailability avail = availabilityRepo.findByAccountIdForUpdate(current.id())
                .orElseThrow(ApiException::notFound);

        ScheduleEvent booking = requireOwnBooking(current, bookingId);
        checkVersion(booking, expectedVersion);
        if (!"REQUESTED".equalsIgnoreCase(booking.getStatus())) {
            throw ApiException.conflict("INVALID_BOOKING_STATE", "Only requested bookings can be confirmed.");
        }

        Set<String> days = ScheduleConflictChecker.parseDaysCsv(avail.getDaysCsv());
        int availStart = ScheduleConflictChecker.parseMinutes(avail.getStartTime());
        int availEnd = ScheduleConflictChecker.parseMinutes(avail.getEndTime());
        if (!ScheduleConflictChecker.isWithinAvailability(booking.getDayOfWeek(), booking.getStartMinutes(),
                booking.getEndMinutes(), days, availStart, availEnd)) {
            throw ApiException.conflict("OUTSIDE_AVAILABILITY",
                    "This booking is outside your saved availability. Update your hours before confirming.");
        }

        List<ScheduleEvent> events = eventRepo
                .findByProfessionalAccountIdOrderByDayOfWeekAscStartMinutesAscIdAsc(current.id());
        var proposed = new ScheduleConflictChecker.Slot(booking.getDayOfWeek(), booking.getEventDate(),
                booking.getStartMinutes(), booking.getEndMinutes());
        if (ScheduleConflictChecker.hasBlockingOverlap(proposed, toActiveEvents(events), booking.getId())) {
            throw ApiException.conflict("SCHEDULE_CONFLICT",
                    "This visit conflicts with another booking or blocked time.");
        }

        var now = clock.instant();
        booking.setStatus("CONFIRMED");
        booking.touch(now);

        if (booking.getWorkOrderId() == null) {
            long agreedTotal = 0L;
            String warranty = "Not specified";
            if (booking.getQuoteId() != null) {
                Quotation q = quoteRepo.findById(booking.getQuoteId()).orElse(null);
                if (q != null) {
                    agreedTotal = q.getTotalAmount();
                    warranty = q.getWarranty();
                }
            }
            WorkOrder wo = new WorkOrder(
                    booking.getId(),
                    current.id(),
                    booking.getId(),
                    booking.getQuoteId(),
                    booking.getId(),
                    booking.getTitle(),
                    "SCHEDULED",
                    booking.getCustomerName() == null ? "Customer" : booking.getCustomerName(),
                    booking.getLocation() == null ? "Location unavailable" : booking.getLocation(),
                    booking.getLocation() == null ? "" : booking.getLocation(),
                    booking.getDayOfWeek() + " " + booking.getEventDate(),
                    booking.getStartTime() + "-" + booking.getEndTime(),
                    booking.getDetail() == null ? booking.getTitle() : booking.getDetail(),
                    agreedTotal,
                    warranty,
                    now);
            workOrderRepo.save(wo);
            booking.setWorkOrderId(wo.getId());
        }
        eventRepo.saveAndFlush(booking);

        notifications.notify(NotificationCommand.inApp(
                current.id(),
                "booking-confirmed-" + booking.getId(),
                "BOOKING_CONFIRMED",
                "Booking confirmed",
                booking.getId() + " · " + booking.getTitle(),
                "work_order_message",
                booking.getWorkOrderId()));
        audit.record(AuditEntry.of("BOOKING_CONFIRMED").target("booking", booking.getId()));
        return toEventView(booking);
    }

    @Transactional
    public ProfessionalDtos.ScheduleEventView declineBooking(CurrentAccount current, String bookingId,
                                                             String reason, Long expectedVersion) {
        ScheduleEvent booking = requireOwnBooking(current, bookingId);
        checkVersion(booking, expectedVersion);
        if (!"REQUESTED".equalsIgnoreCase(booking.getStatus())) {
            throw ApiException.conflict("INVALID_BOOKING_STATE", "Only requested bookings can be declined.");
        }
        booking.setStatus("DECLINED");
        booking.setReason(emptyToNull(reason));
        booking.touch(clock.instant());
        eventRepo.saveAndFlush(booking);
        audit.record(AuditEntry.of("BOOKING_DECLINED").target("booking", booking.getId()).reason(reason));
        return toEventView(booking);
    }

    @Transactional
    public ProfessionalDtos.ScheduleEventView rescheduleBooking(CurrentAccount current, String bookingId,
                                                                RescheduleCommand cmd) {
        getOrCreateAvailability(current.id());
        ProfessionalAvailability avail = availabilityRepo.findByAccountIdForUpdate(current.id())
                .orElseThrow(ApiException::notFound);

        ScheduleEvent booking = requireOwnBooking(current, bookingId);
        checkVersion(booking, cmd.expectedVersion());
        if (!"REQUESTED".equalsIgnoreCase(booking.getStatus()) && !"CONFIRMED".equalsIgnoreCase(booking.getStatus())) {
            throw ApiException.conflict("INVALID_BOOKING_STATE", "This booking cannot be rescheduled.");
        }

        String day = (cmd.day() == null || cmd.day().isBlank() ? booking.getDayOfWeek() : cmd.day().trim())
                .toLowerCase(Locale.ROOT);
        String date = cmd.date() == null || cmd.date().isBlank() ? booking.getEventDate() : cmd.date().trim();
        int startMin = ScheduleConflictChecker.parseMinutes(cmd.start());
        int endMin = ScheduleConflictChecker.parseMinutes(cmd.end());
        if (startMin < 0 || endMin < 0 || endMin <= startMin) {
            throw ApiException.validation("start", "Provide valid start and end times in 24-hour format.");
        }

        Set<String> days = ScheduleConflictChecker.parseDaysCsv(avail.getDaysCsv());
        int availStart = ScheduleConflictChecker.parseMinutes(avail.getStartTime());
        int availEnd = ScheduleConflictChecker.parseMinutes(avail.getEndTime());
        if (!ScheduleConflictChecker.isWithinAvailability(day, startMin, endMin, days, availStart, availEnd)) {
            throw ApiException.conflict("OUTSIDE_AVAILABILITY", "The selected slot is outside your working hours.");
        }

        List<ScheduleEvent> events = eventRepo
                .findByProfessionalAccountIdOrderByDayOfWeekAscStartMinutesAscIdAsc(current.id());
        var proposed = new ScheduleConflictChecker.Slot(day, date, startMin, endMin);
        if (ScheduleConflictChecker.hasOverlap(proposed, toActiveEvents(events), booking.getId())) {
            throw ApiException.conflict("SCHEDULE_CONFLICT", "That time is no longer available. Choose another slot.");
        }

        var now = clock.instant();
        booking.setDayOfWeek(day);
        booking.setEventDate(date);
        booking.setStartTime(cmd.start().trim());
        booking.setEndTime(cmd.end().trim());
        booking.setStartMinutes(startMin);
        booking.setEndMinutes(endMin);
        booking.setDurationMinutes(endMin - startMin);
        booking.touch(now);
        eventRepo.saveAndFlush(booking);

        if (booking.getWorkOrderId() != null) {
            workOrderRepo.findByIdAndProfessionalAccountId(booking.getWorkOrderId(), current.id()).ifPresent(wo -> {
                wo.setServiceDate(day + " " + date);
                wo.setTimeRange(cmd.start().trim() + "-" + cmd.end().trim());
                wo.touch(now);
                workOrderRepo.save(wo);
            });
        }
        audit.record(AuditEntry.of("BOOKING_RESCHEDULED").target("booking", booking.getId())
                .details("slot=" + day + " " + cmd.start() + "-" + cmd.end()));
        return toEventView(booking);
    }

    @Transactional
    public ProfessionalDtos.ScheduleEventView cancelBooking(CurrentAccount current, String bookingId,
                                                            String reason, Long expectedVersion) {
        ScheduleEvent booking = requireOwnBooking(current, bookingId);
        checkVersion(booking, expectedVersion);
        if (!"REQUESTED".equalsIgnoreCase(booking.getStatus()) && !"CONFIRMED".equalsIgnoreCase(booking.getStatus())) {
            throw ApiException.conflict("INVALID_BOOKING_STATE", "This booking cannot be cancelled.");
        }
        booking.setStatus("CANCELLED");
        booking.setReason(emptyToNull(reason));
        booking.touch(clock.instant());
        eventRepo.saveAndFlush(booking);
        audit.record(AuditEntry.of("BOOKING_CANCELLED").target("booking", booking.getId()).reason(reason));
        return toEventView(booking);
    }

    @Transactional
    public ProfessionalAvailability getOrCreateAvailability(UUID accountId) {
        return availabilityRepo.findById(accountId).orElseGet(() -> availabilityRepo.saveAndFlush(
                new ProfessionalAvailability(accountId, DEFAULT_DAYS, DEFAULT_START, DEFAULT_END, true, clock.instant())));
    }

    private ScheduleEvent requireOwnBooking(CurrentAccount current, String bookingId) {
        ScheduleEvent ev = eventRepo.findByIdAndProfessionalAccountId(bookingId, current.id())
                .orElseThrow(ApiException::notFound);
        if (!"BOOKING".equalsIgnoreCase(ev.getKind())) {
            throw ApiException.notFound();
        }
        return ev;
    }

    private static void checkVersion(ScheduleEvent ev, Long expected) {
        if (expected != null && ev.getVersion() != expected) {
            throw ApiException.conflict("STALE_VERSION", "This booking was updated elsewhere. Reload and try again.");
        }
    }

    private static List<ScheduleConflictChecker.ActiveEvent> toActiveEvents(List<ScheduleEvent> events) {
        List<ScheduleConflictChecker.ActiveEvent> result = new ArrayList<>(events.size());
        for (ScheduleEvent e : events) {
            result.add(new ScheduleConflictChecker.ActiveEvent(
                    e.getId(), e.getKind(), e.getStatus(), e.getDayOfWeek(), e.getEventDate(),
                    e.getStartMinutes(), e.getEndMinutes()));
        }
        return result;
    }

    public static ProfessionalDtos.AvailabilityView toAvailabilityView(ProfessionalAvailability a) {
        return new ProfessionalDtos.AvailabilityView(
                new ArrayList<>(ScheduleConflictChecker.parseDaysCsv(a.getDaysCsv())),
                a.getStartTime(),
                a.getEndTime(),
                a.isRepeatWeekly(),
                a.getVersion());
    }

    public static ProfessionalDtos.ScheduleEventView toEventView(ScheduleEvent e) {
        return new ProfessionalDtos.ScheduleEventView(
                e.getId(),
                e.getKind().toLowerCase(Locale.ROOT),
                e.getDayOfWeek(),
                e.getEventDate(),
                e.getStartTime(),
                e.getEndTime(),
                e.getDurationMinutes(),
                e.getTitle(),
                e.getCustomerName(),
                e.getLocation(),
                e.getDetail(),
                e.getStatus() == null ? null : e.getStatus().toLowerCase(Locale.ROOT),
                e.getQuoteId() == null ? null : e.getQuoteId().toString(),
                e.getWorkOrderId(),
                e.getReason(),
                e.getVersion());
    }

    private static String emptyToNull(String v) {
        return v == null || v.trim().isEmpty() ? null : v.trim();
    }
}
