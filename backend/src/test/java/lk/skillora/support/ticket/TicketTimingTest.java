package lk.skillora.support.ticket;

import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

import static lk.skillora.support.ticket.TicketStatus.*;
import static org.assertj.core.api.Assertions.assertThat;

class TicketTimingTest {
    private static final Instant START = Instant.parse("2026-12-01T00:00:00Z");
    private static final TicketTargets.Target TARGET = new TicketTargets.Target(Duration.ofHours(1), Duration.ofHours(8));

    private TicketTiming.Change at(int minute, TicketStatus status) {
        return new TicketTiming.Change(START.plusSeconds(minute * 60L), status);
    }

    private TicketTiming calculate(int minutes, Integer reply, TicketTiming.Change... changes) {
        return TicketTiming.calculate(START, START.plusSeconds(minutes * 60L),
                reply == null ? null : START.plusSeconds(reply * 60L), List.of(changes), TARGET, 20);
    }

    @Test
    void pausesOnlyResolutionAndPreservesFirstCycleWhenReopened() {
        var timing = calculate(720, 40, at(10, ASSIGNED), at(20, IN_PROGRESS),
                at(40, WAITING_FOR_USER), at(100, IN_PROGRESS), at(150, REFERRED_TO_ADMIN),
                at(270, IN_PROGRESS), at(300, RESOLVED), at(320, CLOSED), at(600, REOPENED), at(660, IN_PROGRESS));
        assertThat(timing.firstResponseSeconds()).isEqualTo(2400);
        assertThat(timing.queueWaitSeconds()).isEqualTo(600);
        assertThat(timing.firstResolutionSeconds()).isEqualTo(7200);
        assertThat(timing.resolutionCycle()).isEqualTo(2);
        assertThat(timing.resolutionElapsedSeconds()).isEqualTo(7200);
        assertThat(timing.resolutionDueAt()).isEqualTo(START.plus(Duration.ofHours(18)));
        assertThat(timing.firstResponseDueAt()).isNull();
        assertThat(timing.overdue()).isFalse();
    }

    @Test
    void runningClocksCrossUpcomingAndOverdueBoundaries() {
        assertThat(calculate(47, null).upcoming()).isFalse();
        assertThat(calculate(48, null).upcoming()).isTrue();
        assertThat(calculate(60, null).overdue()).isTrue();
        var paused = calculate(600, 20, at(30, WAITING_FOR_USER));
        assertThat(paused.resolutionPaused()).isTrue();
        assertThat(paused.resolutionDueAt()).isNull();
        assertThat(paused.overdue()).isFalse();
        assertThat(paused.resolutionElapsedSeconds()).isEqualTo(1800);
        var resumed = calculate(610, 20, at(30, WAITING_FOR_USER), at(600, IN_PROGRESS));
        assertThat(resumed.resolutionDueAt()).isEqualTo(START.plusSeconds(1050 * 60L));
    }

    @Test
    void completedTicketsStopClocksEvenWhenThereWasNoOfficerReply() {
        var done = calculate(900, null, at(20, ASSIGNED), at(30, RESOLVED), at(40, CLOSED));
        assertThat(done.overdue()).isFalse();
        assertThat(done.firstResponseSeconds()).isNull();
        assertThat(done.firstResponseDueAt()).isNull();
        assertThat(done.resolutionDueAt()).isNull();
        assertThat(done.firstResolutionSeconds()).isEqualTo(1800);
    }

    @Test
    void activePriorityChangesRecalculateAgainstTheOriginalStart() {
        var low = new TicketTargets.Target(Duration.ofHours(24), Duration.ofHours(72));
        var now = START.plusSeconds(7200);
        assertThat(TicketTiming.calculate(START, now, null, List.of(), low, 20).overdue()).isFalse();
        assertThat(TicketTiming.calculate(START, now, null, List.of(), TARGET, 20).overdue()).isTrue();
    }
}
