package com.skillora.career;

import com.skillora.audit.AuditEntry;
import com.skillora.audit.AuditService;
import com.skillora.identity.security.CurrentAccount;
import com.skillora.platform.config.SkilloraProperties;
import com.skillora.platform.web.ApiException;
import com.skillora.platform.web.PageResponse;
import com.skillora.professional.PortfolioService;
import java.time.Clock;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CareerService {

    public record SkillRefView(String id, String name) {}

    public record SkillGroupView(List<SkillRefView> matched, List<SkillRefView> missing) {}

    public record SkillComparisonView(String dataStatus, SkillGroupView required, SkillGroupView preferred) {}

    public record VacancyView(String id, String title, String company, boolean verifiedCompany, String location,
                              String employmentType, String workplace, String summary, String qualification,
                              String experience, String closingDate, List<SkillRefView> requiredSkills,
                              List<SkillRefView> preferredSkills, String mandatoryQualificationStatus,
                              List<String> eligibilityReasons) {}

    public record VacancyMatchView(VacancyView vacancy, SkillComparisonView comparison,
                                   List<String> eligibilityReasons) {}

    public record TrainingResourceView(String id, String title, String provider, String url,
                                       List<String> mappedSkillIds, String language, String costCategory,
                                       String lastReviewedDate, boolean active, boolean reviewed, String reason) {}

    public record TrainingRecommendationsView(String dataStatus, List<TrainingResourceView> items,
                                              int page, int size, long totalItems) {}

    public record ApplicationView(String id, String vacancyId, String vacancyTitle, String professionalName,
                                  String motivation, String status, java.time.Instant createdAt) {}

    private final VacancyRepository vacancies;
    private final VacancySkillRepository vacancySkills;
    private final VacancyApplicationRepository applications;
    private final TrainingResourceRepository trainingResources;
    private final TrainingResourceSkillRepository trainingSkills;
    private final PortfolioService portfolioService;
    private final AuditService audit;
    private final SkilloraProperties props;
    private final Clock clock;

    public CareerService(VacancyRepository vacancies, VacancySkillRepository vacancySkills,
                         VacancyApplicationRepository applications, TrainingResourceRepository trainingResources,
                         TrainingResourceSkillRepository trainingSkills, PortfolioService portfolioService,
                         AuditService audit, SkilloraProperties props, Clock clock) {
        this.vacancies = vacancies;
        this.vacancySkills = vacancySkills;
        this.applications = applications;
        this.trainingResources = trainingResources;
        this.trainingSkills = trainingSkills;
        this.portfolioService = portfolioService;
        this.audit = audit;
        this.props = props;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<VacancyView> listVacancies(Pageable pageable) {
        return PageResponse.of(
                vacancies.findByStatusAndCompanyVerifiedTrueAndCompanyActiveTrue("PUBLISHED", pageable),
                v -> toVacancyView(v, List.of()));
    }

    @Transactional(readOnly = true)
    public VacancyView getVacancy(String id) {
        return toVacancyView(requireAccessibleVacancy(id), List.of());
    }

    @Transactional(readOnly = true)
    public PageResponse<ApplicationView> listApplications(CurrentAccount current, Pageable pageable) {
        Map<String, String> titles = vacancies.findAll().stream()
                .collect(Collectors.toMap(Vacancy::getId, Vacancy::getTitle));
        return PageResponse.of(applications.findByProfessionalAccountId(current.id(), pageable),
                a -> new ApplicationView(a.getId().toString(), a.getVacancyId(),
                        titles.getOrDefault(a.getVacancyId(), a.getVacancyId()),
                        a.getProfessionalName(), a.getMotivation(), a.getStatus(), a.getCreatedAt()));
    }

    @Transactional
    public ApplicationView apply(CurrentAccount current, String vacancyId, String rawMotivation) {
        Vacancy v = requireAccessibleVacancy(vacancyId);
        if (v.isMandatoryQualificationRequired()) {
            throw ApiException.badRequest("ELIGIBILITY_NOT_CONFIRMED",
                    "Eligibility is not confirmed for this vacancy.");
        }
        String motivation = rawMotivation == null ? "" : rawMotivation.trim();
        if (motivation.length() < 10) {
            throw ApiException.validation("motivation", "Add at least 10 characters about your experience.");
        }
        if (motivation.length() > 1000) {
            throw ApiException.validation("motivation", "Keep the experience summary to 1,000 characters or fewer.");
        }
        if (applications.existsByVacancyIdAndProfessionalAccountId(v.getId(), current.id())) {
            throw ApiException.conflict("ALREADY_APPLIED", "You have already applied to this vacancy.");
        }
        VacancyApplication saved = applications.saveAndFlush(new VacancyApplication(
                v.getId(), current.id(), current.fullName(), motivation, clock.instant()));
        audit.record(AuditEntry.of("VACANCY_APPLICATION_SUBMITTED").target("vacancy_application", saved.getId())
                .details("vacancyId=" + v.getId()));
        return new ApplicationView(saved.getId().toString(), saved.getVacancyId(), v.getTitle(),
                saved.getProfessionalName(), saved.getMotivation(), saved.getStatus(), saved.getCreatedAt());
    }

    @Transactional(readOnly = true)
    public PageResponse<TrainingResourceView> listTrainingCatalogue(Pageable pageable) {
        return PageResponse.of(trainingResources.findByActiveTrueAndReviewedTrue(pageable),
                r -> toTrainingView(r, mappedSkills(r.getId()), ""));
    }

    @Transactional(readOnly = true)
    public PageResponse<VacancyMatchView> listVacancyMatches(CurrentAccount current, Pageable pageable) {
        requireFlag(props.recommendations().vacancyMatchesEnabled());
        Set<String> recorded = new LinkedHashSet<>(portfolioService.getRecordedCanonicalSkillIds(current.id()));
        List<Vacancy> open = vacancies.findByStatusAndCompanyVerifiedTrueAndCompanyActiveTrueOrderByIdAsc("PUBLISHED");
        Map<String, Vacancy> byId = open.stream().collect(Collectors.toMap(Vacancy::getId, v -> v));

        List<RecommendationMatcher.VacancyCandidate> candidates = open.stream()
                .map(this::toCandidate)
                .toList();
        List<RecommendationMatcher.RankedMatch> ranked = RecommendationMatcher.rankVacancyMatches(recorded, candidates);

        int from = Math.min((int) pageable.getOffset(), ranked.size());
        int to = Math.min(from + pageable.getPageSize(), ranked.size());
        List<VacancyMatchView> items = ranked.subList(from, to).stream()
                .map(m -> new VacancyMatchView(
                        toVacancyView(byId.get(m.vacancyId()), m.eligibilityReasons()),
                        toComparisonView(m.comparison()),
                        m.eligibilityReasons()))
                .toList();
        return new PageResponse<>(items, pageable.getPageNumber(), pageable.getPageSize(), ranked.size());
    }

    @Transactional(readOnly = true)
    public SkillComparisonView getSkillGaps(CurrentAccount current, String vacancyId) {
        requireFlag(props.recommendations().skillGapsEnabled());
        Vacancy v = requireAccessibleVacancy(vacancyId);
        Set<String> recorded = new LinkedHashSet<>(portfolioService.getRecordedCanonicalSkillIds(current.id()));
        RecommendationMatcher.VacancyCandidate c = toCandidate(v);
        var cmp = RecommendationMatcher.compareSkills(recorded, c.requiredSkills(), c.preferredSkills(),
                c.skillsSpecified());
        return toComparisonView(cmp);
    }

    @Transactional(readOnly = true)
    public TrainingRecommendationsView listTrainingRecommendations(CurrentAccount current, String vacancyId,
                                                                   Pageable pageable) {
        requireFlag(props.recommendations().trainingEnabled());
        Vacancy v = requireAccessibleVacancy(vacancyId);
        Set<String> recorded = new LinkedHashSet<>(portfolioService.getRecordedCanonicalSkillIds(current.id()));
        RecommendationMatcher.VacancyCandidate c = toCandidate(v);
        var cmp = RecommendationMatcher.compareSkills(recorded, c.requiredSkills(), c.preferredSkills(),
                c.skillsSpecified());
        if (!cmp.isAvailable()) {
            return new TrainingRecommendationsView("INSUFFICIENT_DATA", List.of(),
                    pageable.getPageNumber(), pageable.getPageSize(), 0);
        }

        List<RecommendationMatcher.TrainingCandidate> candidates = trainingResources
                .findByActiveTrueAndReviewedTrueOrderByIdAsc().stream()
                .map(r -> new RecommendationMatcher.TrainingCandidate(
                        r.getId(), r.getTitle(), r.getProvider(), r.getUrl(), r.getLanguage(),
                        r.getCostCategory(), r.getLastReviewedDate(), r.isActive(), r.isReviewed(),
                        mappedSkills(r.getId())))
                .toList();
        List<RecommendationMatcher.RankedTraining> ranked = RecommendationMatcher.rankTrainingResources(candidates, cmp);

        int from = Math.min((int) pageable.getOffset(), ranked.size());
        int to = Math.min(from + pageable.getPageSize(), ranked.size());
        List<TrainingResourceView> items = ranked.subList(from, to).stream()
                .map(rt -> {
                    var res = rt.resource();
                    return new TrainingResourceView(res.id(), res.title(), res.provider(), res.url(),
                            res.mappedSkillIds(), res.language(), res.costCategory(), res.lastReviewedDate(),
                            res.active(), res.reviewed(), rt.reason());
                })
                .toList();
        return new TrainingRecommendationsView("AVAILABLE", items,
                pageable.getPageNumber(), pageable.getPageSize(), ranked.size());
    }

    private void requireFlag(boolean featureEnabled) {
        var cfg = props.recommendations();
        if (cfg == null || !cfg.enabled() || !featureEnabled) {
            throw ApiException.unavailable("RECOMMENDATIONS_UNAVAILABLE",
                    "Recommendations are currently unavailable. You can continue browsing vacancies normally.");
        }
    }

    private Vacancy requireAccessibleVacancy(String id) {
        Vacancy v = vacancies.findById(id).orElseThrow(ApiException::notFound);
        if (!"PUBLISHED".equals(v.getStatus()) || !v.isCompanyVerified() || !v.isCompanyActive()) {
            throw ApiException.notFound();
        }
        return v;
    }

    private RecommendationMatcher.VacancyCandidate toCandidate(Vacancy v) {
        List<VacancySkill> skills = vacancySkills.findByVacancyId(v.getId());
        List<RecommendationMatcher.SkillRef> req = skills.stream()
                .filter(s -> "REQUIRED".equals(s.getGroupType()))
                .map(s -> new RecommendationMatcher.SkillRef(s.getSkillId(), s.getSkillName()))
                .toList();
        List<RecommendationMatcher.SkillRef> pref = skills.stream()
                .filter(s -> "PREFERRED".equals(s.getGroupType()))
                .map(s -> new RecommendationMatcher.SkillRef(s.getSkillId(), s.getSkillName()))
                .toList();
        String qualStatus = v.isMandatoryQualificationRequired() ? "UNKNOWN" : "MEETS";
        return new RecommendationMatcher.VacancyCandidate(v.getId(), "PUBLISHED".equals(v.getStatus()),
                v.isCompanyVerified(), v.isCompanyActive(), qualStatus, v.isSkillsSpecified(), req, pref);
    }

    private VacancyView toVacancyView(Vacancy v, List<String> reasons) {
        List<VacancySkill> skills = vacancySkills.findByVacancyId(v.getId());
        List<SkillRefView> req = !v.isSkillsSpecified() ? null : skills.stream()
                .filter(s -> "REQUIRED".equals(s.getGroupType()))
                .map(s -> new SkillRefView(s.getSkillId(), s.getSkillName()))
                .toList();
        List<SkillRefView> pref = !v.isSkillsSpecified() ? null : skills.stream()
                .filter(s -> "PREFERRED".equals(s.getGroupType()))
                .map(s -> new SkillRefView(s.getSkillId(), s.getSkillName()))
                .toList();
        return new VacancyView(
                v.getId(), v.getTitle(), v.getCompanyName(), v.isCompanyVerified(), v.getLocation(),
                v.getEmploymentType(), v.getWorkplace(), v.getSummary(), v.getQualification(),
                v.getExperience(), v.getClosingDate(), req, pref,
                v.isMandatoryQualificationRequired() ? "UNKNOWN" : "MEETS", reasons);
    }

    private List<String> mappedSkills(String resourceId) {
        return trainingSkills.findByResourceId(resourceId).stream()
                .map(TrainingResourceSkill::getSkillId).toList();
    }

    private static TrainingResourceView toTrainingView(TrainingResource r, List<String> skills, String reason) {
        return new TrainingResourceView(r.getId(), r.getTitle(), r.getProvider(), r.getUrl(),
                skills, r.getLanguage(), r.getCostCategory(), r.getLastReviewedDate(),
                r.isActive(), r.isReviewed(), reason);
    }

    private static SkillComparisonView toComparisonView(RecommendationMatcher.SkillComparison cmp) {
        if (!cmp.isAvailable()) {
            return new SkillComparisonView("INSUFFICIENT_DATA", null, null);
        }
        return new SkillComparisonView("AVAILABLE",
                new SkillGroupView(
                        cmp.required().matched().stream().map(s -> new SkillRefView(s.id(), s.name())).toList(),
                        cmp.required().missing().stream().map(s -> new SkillRefView(s.id(), s.name())).toList()),
                new SkillGroupView(
                        cmp.preferred().matched().stream().map(s -> new SkillRefView(s.id(), s.name())).toList(),
                        cmp.preferred().missing().stream().map(s -> new SkillRefView(s.id(), s.name())).toList()));
    }
}
