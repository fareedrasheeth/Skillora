package com.skillora;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.skillora.career.RecommendationMatcher;
import com.skillora.career.RecommendationMatcher.SkillRef;
import com.skillora.career.RecommendationMatcher.TrainingCandidate;
import com.skillora.career.RecommendationMatcher.VacancyCandidate;
import com.skillora.platform.web.ApiException;
import com.skillora.professional.QuoteCalculator;
import com.skillora.professional.ScheduleConflictChecker;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;

class ProfessionalDomainUnitTest {

    @Test
    void quoteCalculatorValidatesLinesTotalAndWarranty() {
        long total = QuoteCalculator.validateAndTotal(List.of(
                new QuoteCalculator.QuoteLine("Inspection and labour", 3000),
                new QuoteCalculator.QuoteLine("Drain hose and fittings", 1500)),
                "30 days", 4500L);
        assertThat(total).isEqualTo(4500L);

        assertThatThrownBy(() -> QuoteCalculator.validateAndTotal(
                List.of(new QuoteCalculator.QuoteLine("Labour", 3000)), "30 days", 9999L))
                .isInstanceOfSatisfying(ApiException.class, ex ->
                        assertThat(ex.getFieldErrors().get("total")).contains("does not match"));

        assertThatThrownBy(() -> QuoteCalculator.validateAndTotal(List.of(), "30 days", null))
                .isInstanceOf(ApiException.class);

        assertThatThrownBy(() -> QuoteCalculator.validateAndTotal(
                List.of(new QuoteCalculator.QuoteLine("Labour", 0)), "", null))
                .isInstanceOf(ApiException.class);
    }

    @Test
    void scheduleConflictCheckerEnforcesBoundsAndOverlaps() {
        assertThat(ScheduleConflictChecker.parseMinutes("09:30")).isEqualTo(570);
        assertThat(ScheduleConflictChecker.parseMinutes("24:00")).isEqualTo(-1);

        var events = List.of(
                new ScheduleConflictChecker.ActiveEvent("B1", "BOOKING", "CONFIRMED", "wed", "16", 600, 690),
                new ScheduleConflictChecker.ActiveEvent("B2", "BOOKING", "CANCELLED", "wed", "16", 720, 780),
                new ScheduleConflictChecker.ActiveEvent("BL1", "BLOCKED", null, "wed", "16", 480, 540));

        assertThat(ScheduleConflictChecker.hasOverlap(
                new ScheduleConflictChecker.Slot("wed", "16", 660, 720), events, null)).isTrue();
        assertThat(ScheduleConflictChecker.hasOverlap(
                new ScheduleConflictChecker.Slot("wed", "16", 720, 780), events, null)).isFalse();
        assertThat(ScheduleConflictChecker.hasOverlap(
                new ScheduleConflictChecker.Slot("wed", "16", 600, 690), events, "B1")).isFalse();
        assertThat(ScheduleConflictChecker.hasOverlap(
                new ScheduleConflictChecker.Slot("wed", "16", 510, 570), events, null)).isTrue();

        var conflicts = ScheduleConflictChecker.findAvailabilityConflicts(
                Set.of("mon", "tue"), 540, 1020, events);
        assertThat(conflicts).extracting(ScheduleConflictChecker.ActiveEvent::id).containsExactly("B1");
    }

    @Test
    void recommendationMatcherAppliesRequiredWinsDedupAndDeterministicRanking() {
        var req = List.of(new SkillRef("ac_servicing", "AC servicing"),
                new SkillRef("electrical_diagnostics", "Electrical diagnostics"));
        var pref = List.of(new SkillRef("ac_servicing", "AC servicing"), // duplicate of required -> required wins
                new SkillRef("customer_communication", "Customer communication"));

        var cmp = RecommendationMatcher.compareSkills(Set.of("ac_servicing"), req, pref, true);
        assertThat(cmp.isAvailable()).isTrue();
        assertThat(cmp.required().matched()).extracting(SkillRef::id).containsExactly("ac_servicing");
        assertThat(cmp.required().missing()).extracting(SkillRef::id).containsExactly("electrical_diagnostics");
        assertThat(cmp.preferred().matched()).isEmpty();
        assertThat(cmp.preferred().missing()).extracting(SkillRef::id).containsExactly("customer_communication");

        assertThat(RecommendationMatcher.compareSkills(Set.of("ac_servicing"), req, pref, false).dataStatus())
                .isEqualTo("INSUFFICIENT_DATA");
        assertThat(RecommendationMatcher.compareSkills(Set.of(), req, pref, true).dataStatus())
                .isEqualTo("INSUFFICIENT_DATA");

        var matches = RecommendationMatcher.rankVacancyMatches(
                Set.of("ac_servicing", "leak_testing"),
                List.of(
                        new VacancyCandidate("V-UNVERIFIED", true, false, true, "MEETS", true, req, List.of()),
                        new VacancyCandidate("V-UNKNOWN", true, true, true, "UNKNOWN", true, req, List.of()),
                        new VacancyCandidate("V-B", true, true, true, "MEETS", true,
                                List.of(new SkillRef("ac_servicing", "AC servicing")), List.of()),
                        new VacancyCandidate("V-A", true, true, true, "MEETS", true,
                                List.of(new SkillRef("ac_servicing", "AC servicing")), List.of()),
                        new VacancyCandidate("V-BEST", true, true, true, "MEETS", true,
                                List.of(new SkillRef("ac_servicing", "AC servicing"),
                                        new SkillRef("leak_testing", "Leak testing")), List.of())));
        assertThat(matches).extracting(RecommendationMatcher.RankedMatch::vacancyId)
                .containsExactly("V-BEST", "V-A", "V-B");

        var trainings = RecommendationMatcher.rankTrainingResources(List.of(
                new TrainingCandidate("TR-PREF", "Comm", "P", "https://example.com/1", "English", "Free", "2026", true, true,
                        List.of("customer_communication")),
                new TrainingCandidate("TR-INACTIVE", "Old", "P", "https://example.com/2", "English", "Free", "2026", false, true,
                        List.of("electrical_diagnostics")),
                new TrainingCandidate("TR-PAID", "Paid Elec", "P", "https://example.com/3", "English", "Paid", "2026", true, true,
                        List.of("electrical_diagnostics")),
                new TrainingCandidate("TR-FREE", "Free Elec", "P", "https://example.com/4", "English", "Free", "2026", true, true,
                        List.of("electrical_diagnostics"))),
                cmp);
        assertThat(trainings).extracting(t -> t.resource().id())
                .containsExactly("TR-FREE", "TR-PAID", "TR-PREF");
    }
}
