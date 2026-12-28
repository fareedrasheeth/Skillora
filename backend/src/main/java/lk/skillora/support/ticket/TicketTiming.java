package lk.skillora.support.ticket;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

import static lk.skillora.support.ticket.TicketStatus.*;

/** Durations are completed measurements except for the elapsed time in the current resolution cycle. */
record TicketTiming(Long firstResponseSeconds, Long queueWaitSeconds, Long firstResolutionSeconds,
                    int resolutionCycle, long resolutionElapsedSeconds, boolean resolutionPaused,
                    Instant firstResponseDueAt, Instant resolutionDueAt, boolean upcoming, boolean overdue) {
    record Change(Instant at, TicketStatus status) {}

    static TicketTiming calculate(Instant created, Instant now, Instant firstReply, List<Change> changes,
                                  TicketTargets.Target target, int upcomingPercent) {
        Instant start = created;
        Instant pause = null;
        Duration excluded = Duration.ZERO;
        Duration completed = null;
        Long firstResolution = null;
        Long wait = null;
        int cycle = 1;
        for (Change change : changes) {
            Instant at = change.at();
            if (at.isAfter(now)) break;
            if (change.status() == ASSIGNED && wait == null) wait = seconds(created, at);
            if (change.status() == REOPENED) {
                start = at;
                pause = null;
                excluded = Duration.ZERO;
                completed = null;
                cycle++;
            }
            if (change.status() == WAITING_FOR_USER || change.status() == REFERRED_TO_ADMIN) {
                if (pause == null) pause = at;
            } else if (pause != null) {
                excluded = excluded.plus(Duration.between(pause, at));
                pause = null;
            }
            if ((change.status() == RESOLVED || change.status() == CLOSED) && completed == null) {
                completed = Duration.between(start, at).minus(excluded);
                if (firstResolution == null) firstResolution = completed.toSeconds();
            }
        }

        Duration elapsed = completed != null ? completed : Duration.between(start, pause == null ? now : pause).minus(excluded);
        Long response = firstReply == null || firstReply.isAfter(now) ? null : seconds(created, firstReply);
        Instant responseDue = response == null && firstResolution == null ? created.plus(target.response()) : null;
        Instant resolutionDue = pause == null && completed == null ? start.plus(excluded).plus(target.resolution()) : null;
        boolean overdue = missed(responseDue, now) || missed(resolutionDue, now);
        boolean upcoming = !overdue && (near(responseDue, now, target.response(), upcomingPercent)
                || near(resolutionDue, now, target.resolution(), upcomingPercent));
        return new TicketTiming(response, wait, firstResolution, cycle, Math.max(0, elapsed.toSeconds()),
                pause != null, responseDue, resolutionDue, upcoming, overdue);
    }

    private static long seconds(Instant start, Instant end) {
        return Math.max(0, Duration.between(start, end).toSeconds());
    }

    private static boolean near(Instant due, Instant now, Duration allowance, int percent) {
        return due != null && !now.isBefore(due.minus(allowance.multipliedBy(percent).dividedBy(100)));
    }

    static boolean missed(Instant due, Instant now) {
        return due != null && !now.isBefore(due);
    }
}
