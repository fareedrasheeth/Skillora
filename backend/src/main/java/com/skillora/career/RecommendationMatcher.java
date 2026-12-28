package com.skillora.career;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Deterministic rules for vacancy matching (feature 7), skill-gap analysis (feature 10),
 * and training resource recommendations (feature 11).
 * Matches Docs/design/Recommendation Implementation Plan.md without any probabilistic confidence scores.
 */
public final class RecommendationMatcher {

    public record SkillRef(String id, String name) {}

    public record SkillGroupResult(List<SkillRef> matched, List<SkillRef> missing) {}

    public record SkillComparison(String dataStatus, SkillGroupResult required, SkillGroupResult preferred) {
        public static SkillComparison insufficientData() {
            return new SkillComparison("INSUFFICIENT_DATA", null, null);
        }

        public boolean isAvailable() {
            return "AVAILABLE".equals(dataStatus);
        }

        public int matchedRequiredCount() { return required == null ? 0 : required.matched().size(); }
        public int matchedPreferredCount() { return preferred == null ? 0 : preferred.matched().size(); }
    }

    public record VacancyCandidate(String id, boolean published, boolean companyVerified, boolean companyActive,
                                   String mandatoryQualificationStatus, boolean skillsSpecified,
                                   List<SkillRef> requiredSkills, List<SkillRef> preferredSkills) {}

    public record RankedMatch(String vacancyId, SkillComparison comparison, List<String> eligibilityReasons) {}

    public record TrainingCandidate(String id, String title, String provider, String url, String language,
                                    String costCategory, String lastReviewedDate, boolean active, boolean reviewed,
                                    List<String> mappedSkillIds) {}

    public record RankedTraining(TrainingCandidate resource, boolean coversRequiredGap, int coveredGapCount,
                                 List<String> coveredSkillIds, String reason) {}

    private RecommendationMatcher() {}

    /**
     * Compares recorded canonical skills against a vacancy's required and preferred skills.
     * Required wins when a skill appears in both groups. Missing or unspecified data returns INSUFFICIENT_DATA.
     */
    public static SkillComparison compareSkills(Set<String> recordedSkillIds, List<SkillRef> requiredSkills,
                                                List<SkillRef> preferredSkills, boolean skillsSpecified) {
        if (!skillsSpecified || recordedSkillIds == null || recordedSkillIds.isEmpty()) {
            return SkillComparison.insufficientData();
        }
        Map<String, SkillRef> required = uniqueById(requiredSkills);
        Map<String, SkillRef> preferred = new LinkedHashMap<>();
        for (SkillRef s : uniqueById(preferredSkills).values()) {
            if (!required.containsKey(s.id())) {
                preferred.put(s.id(), s);
            }
        }
        if (required.isEmpty() && preferred.isEmpty()) {
            return SkillComparison.insufficientData();
        }

        return new SkillComparison("AVAILABLE",
                partition(required.values(), recordedSkillIds),
                partition(preferred.values(), recordedSkillIds));
    }

    /** Filters ineligible vacancies before ranking; sorts by matched required DESC, matched preferred DESC, id ASC. */
    public static List<RankedMatch> rankVacancyMatches(Set<String> recordedSkillIds, List<VacancyCandidate> candidates) {
        List<RankedMatch> ranked = new ArrayList<>();
        for (VacancyCandidate v : candidates) {
            if (!v.published() || !v.companyVerified() || !v.companyActive()) continue;
            if (!"MEETS".equals(v.mandatoryQualificationStatus())) continue;
            SkillComparison cmp = compareSkills(recordedSkillIds, v.requiredSkills(), v.preferredSkills(),
                    v.skillsSpecified());
            if (!cmp.isAvailable()) continue;
            if (cmp.matchedRequiredCount() + cmp.matchedPreferredCount() == 0) continue;

            List<String> reasons = new ArrayList<>();
            if (cmp.matchedRequiredCount() > 0) {
                reasons.add("Matches " + cmp.matchedRequiredCount() + " required skill(s).");
            }
            if (cmp.matchedPreferredCount() > 0) {
                reasons.add("Matches " + cmp.matchedPreferredCount() + " preferred skill(s).");
            }
            ranked.add(new RankedMatch(v.id(), cmp, reasons));
        }
        ranked.sort(Comparator
                .comparing((RankedMatch m) -> m.comparison().matchedRequiredCount(), Comparator.reverseOrder())
                .thenComparing(m -> m.comparison().matchedPreferredCount(), Comparator.reverseOrder())
                .thenComparing(RankedMatch::vacancyId));
        return ranked;
    }

    /**
     * Ranks active, reviewed training resources covering at least one known skill gap.
     * Order: coversRequiredGap DESC, free English DESC, coveredGapCount DESC, id ASC.
     */
    public static List<RankedTraining> rankTrainingResources(List<TrainingCandidate> resources,
                                                             SkillComparison comparison) {
        if (comparison == null || !comparison.isAvailable()) {
            return List.of();
        }
        Map<String, String> gapNames = new LinkedHashMap<>();
        Set<String> requiredGaps = new LinkedHashSet<>();
        for (SkillRef s : comparison.required().missing()) {
            requiredGaps.add(s.id());
            gapNames.put(s.id(), s.name());
        }
        Set<String> allGaps = new LinkedHashSet<>(requiredGaps);
        for (SkillRef s : comparison.preferred().missing()) {
            allGaps.add(s.id());
            gapNames.putIfAbsent(s.id(), s.name());
        }
        if (allGaps.isEmpty()) {
            return List.of();
        }

        List<RankedTraining> ranked = new ArrayList<>();
        for (TrainingCandidate r : resources) {
            if (!r.active() || !r.reviewed() || r.mappedSkillIds() == null) continue;
            List<String> covered = r.mappedSkillIds().stream()
                    .filter(allGaps::contains)
                    .distinct()
                    .toList();
            if (covered.isEmpty()) continue;
            boolean coversRequired = covered.stream().anyMatch(requiredGaps::contains);
            String label = covered.stream().map(id -> gapNames.getOrDefault(id, id))
                    .collect(Collectors.joining(", "));
            String reason = (coversRequired ? "Supports the missing required skill(s): "
                    : "Supports the missing preferred skill(s): ") + label + ".";
            ranked.add(new RankedTraining(r, coversRequired, covered.size(), covered, reason));
        }

        ranked.sort(Comparator
                .comparing(RankedTraining::coversRequiredGap, Comparator.reverseOrder())
                .thenComparing((RankedTraining t) ->
                        "Free".equalsIgnoreCase(t.resource().costCategory())
                                && "English".equalsIgnoreCase(t.resource().language()),
                        Comparator.reverseOrder())
                .thenComparing(RankedTraining::coveredGapCount, Comparator.reverseOrder())
                .thenComparing(t -> t.resource().id()));
        return ranked;
    }

    private static Map<String, SkillRef> uniqueById(List<SkillRef> skills) {
        Map<String, SkillRef> out = new LinkedHashMap<>();
        if (skills == null) return out;
        for (SkillRef s : skills) {
            if (s != null && s.id() != null && !s.id().isBlank() && s.name() != null && !s.name().isBlank()) {
                out.putIfAbsent(s.id().trim(), new SkillRef(s.id().trim(), s.name().trim()));
            }
        }
        return out;
    }

    private static SkillGroupResult partition(Iterable<SkillRef> skills, Set<String> recorded) {
        List<SkillRef> matched = new ArrayList<>();
        List<SkillRef> missing = new ArrayList<>();
        for (SkillRef s : skills) {
            if (recorded.contains(s.id())) matched.add(s);
            else missing.add(s);
        }
        return new SkillGroupResult(matched, missing);
    }
}
