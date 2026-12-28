package com.skillora.professional;

import com.skillora.files.FileAsset;
import com.skillora.files.FilePurpose;
import com.skillora.files.FileService;
import com.skillora.identity.security.CurrentAccount;
import com.skillora.platform.web.ApiException;
import java.net.URI;
import java.time.Clock;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PortfolioService {

    public static final String SAMPLE_PARENT_TYPE = "portfolio_sample";

    public record SampleInput(String id, String title, String description, String evidenceReference,
                              String evidenceFileId) {}

    public record SavePortfolioCommand(String serviceCategory, String serviceCategoryId, List<String> skills,
                                       List<String> skillIds, List<SampleInput> portfolioSamples) {}

    private final CanonicalSkillRepository canonicalSkills;
    private final SkillAliasRepository skillAliases;
    private final ProfessionalSkillRepository profSkills;
    private final PortfolioSampleRepository samples;
    private final ProfessionalProfileRepository profiles;
    private final ServiceCategoryRepository categories;
    private final FileService files;
    private final Clock clock;

    public PortfolioService(CanonicalSkillRepository canonicalSkills, SkillAliasRepository skillAliases,
                            ProfessionalSkillRepository profSkills, PortfolioSampleRepository samples,
                            ProfessionalProfileRepository profiles, ServiceCategoryRepository categories,
                            FileService files, Clock clock) {
        this.canonicalSkills = canonicalSkills;
        this.skillAliases = skillAliases;
        this.profSkills = profSkills;
        this.samples = samples;
        this.profiles = profiles;
        this.categories = categories;
        this.files = files;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<ProfessionalDtos.CanonicalSkillView> listCanonicalSkills(String query) {
        String q = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        Map<String, List<String>> aliasMap = skillAliases.findAll().stream()
                .collect(Collectors.groupingBy(SkillAlias::getSkillId,
                        Collectors.mapping(SkillAlias::getAlias, Collectors.toList())));
        return canonicalSkills.findByActiveTrueOrderByNameAsc().stream()
                .map(s -> new ProfessionalDtos.CanonicalSkillView(
                        s.getId(), s.getName(), s.getCategoryId(),
                        aliasMap.getOrDefault(s.getId(), List.of())))
                .filter(v -> q.isEmpty()
                        || v.name().toLowerCase(Locale.ROOT).contains(q)
                        || v.id().toLowerCase(Locale.ROOT).contains(q)
                        || v.aliases().stream().anyMatch(a -> a.toLowerCase(Locale.ROOT).contains(q)))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<String> getRecordedCanonicalSkillIds(UUID accountId) {
        return profSkills.findByAccountIdOrderByDisplayOrderAsc(accountId).stream()
                .map(ProfessionalSkill::getCanonicalSkillId)
                .filter(id -> id != null && !id.isBlank())
                .distinct()
                .toList();
    }

    @Transactional(readOnly = true)
    public ProfessionalDtos.PortfolioView getPortfolio(CurrentAccount current) {
        ProfessionalProfile profile = profiles.findById(current.id()).orElse(null);
        List<ProfessionalSkill> skills = profSkills.findByAccountIdOrderByDisplayOrderAsc(current.id());
        List<String> names = skills.stream().map(ProfessionalSkill::getSkillName).toList();
        List<String> canonicalIds = skills.stream()
                .map(ProfessionalSkill::getCanonicalSkillId)
                .filter(id -> id != null && !id.isBlank())
                .distinct()
                .toList();
        List<ProfessionalDtos.PortfolioSampleView> sampleViews = samples
                .findByAccountIdOrderByCreatedAtAscIdAsc(current.id()).stream()
                .map(this::toSampleView)
                .toList();
        return new ProfessionalDtos.PortfolioView(
                profile == null ? null : profile.getServiceCategoryName(),
                profile == null ? null : profile.getServiceCategoryId(),
                names,
                canonicalIds,
                sampleViews);
    }

    @Transactional
    public ProfessionalDtos.PortfolioView savePortfolio(CurrentAccount current, SavePortfolioCommand cmd) {
        var now = clock.instant();
        if (cmd.serviceCategoryId() != null && !cmd.serviceCategoryId().isBlank()) {
            ServiceCategory cat = categories.findById(cmd.serviceCategoryId().trim())
                    .orElseThrow(() -> ApiException.validation("serviceCategoryId", "Select a valid service category."));
            ProfessionalProfile p = profiles.findById(current.id())
                    .orElseGet(() -> new ProfessionalProfile(current.id(), now));
            p.setServiceCategoryId(cat.getId());
            p.setServiceCategoryName(cat.getName());
            p.touch(now);
            profiles.save(p);
        }

        // Build lookup map from lowercase name / alias / id -> canonical skill id
        Map<String, String> lookup = new HashMap<>();
        for (CanonicalSkill cs : canonicalSkills.findByActiveTrueOrderByNameAsc()) {
            lookup.put(cs.getId().toLowerCase(Locale.ROOT), cs.getId());
            lookup.put(cs.getName().toLowerCase(Locale.ROOT), cs.getId());
        }
        for (SkillAlias sa : skillAliases.findAll()) {
            lookup.put(sa.getAlias().toLowerCase(Locale.ROOT), sa.getSkillId());
        }

        // Replace skills (deduplicated case-insensitively)
        profSkills.deleteByAccountId(current.id());
        profSkills.flush();
        Set<String> seenNames = new HashSet<>();
        List<String> rawSkills = cmd.skills() == null ? List.of() : cmd.skills();
        List<String> rawSkillIds = cmd.skillIds() == null ? List.of() : cmd.skillIds();
        int order = 0;
        for (int i = 0; i < rawSkills.size(); i++) {
            String name = rawSkills.get(i) == null ? "" : rawSkills.get(i).trim();
            if (name.isEmpty()) continue;
            String key = name.toLowerCase(Locale.ROOT);
            if (!seenNames.add(key)) continue;
            String canonicalId = lookup.get(key);
            if (canonicalId == null && i < rawSkillIds.size() && rawSkillIds.get(i) != null) {
                canonicalId = lookup.get(rawSkillIds.get(i).trim().toLowerCase(Locale.ROOT));
            }
            profSkills.save(new ProfessionalSkill(current.id(), name, canonicalId, order++));
        }

        // Reconcile portfolio samples if supplied
        if (cmd.portfolioSamples() != null) {
            List<PortfolioSample> existing = samples.findByAccountIdOrderByCreatedAtAscIdAsc(current.id());
            Map<UUID, PortfolioSample> byId = existing.stream()
                    .collect(Collectors.toMap(PortfolioSample::getId, s -> s));
            Set<UUID> kept = new LinkedHashSet<>();

            for (SampleInput in : cmd.portfolioSamples()) {
                validateSampleInput(in);
                UUID existingId = tryParseUuid(in.id());
                UUID fileId = parseOptionalFileId(in.evidenceFileId());
                if (existingId != null && byId.containsKey(existingId)) {
                    PortfolioSample s = byId.get(existingId);
                    s.setTitle(in.title().trim());
                    s.setDescription(in.description().trim());
                    s.setEvidenceReference(emptyToNull(in.evidenceReference()));
                    if (fileId != null) {
                        files.attach(List.of(fileId), SAMPLE_PARENT_TYPE, s.getId(), current,
                                Set.of(FilePurpose.PORTFOLIO_EVIDENCE));
                        s.setEvidenceFileId(fileId);
                    }
                    s.touch(now);
                    samples.save(s);
                    kept.add(existingId);
                } else {
                    PortfolioSample created = samples.save(new PortfolioSample(
                            current.id(), in.title().trim(), in.description().trim(),
                            emptyToNull(in.evidenceReference()), null, now));
                    if (fileId != null) {
                        files.attach(List.of(fileId), SAMPLE_PARENT_TYPE, created.getId(), current,
                                Set.of(FilePurpose.PORTFOLIO_EVIDENCE));
                        created.setEvidenceFileId(fileId);
                        samples.save(created);
                    }
                    kept.add(created.getId());
                }
            }
            for (PortfolioSample old : existing) {
                if (!kept.contains(old.getId())) {
                    samples.delete(old);
                }
            }
        }

        return getPortfolio(current);
    }

    @Transactional
    public ProfessionalDtos.PortfolioSampleView createSample(CurrentAccount current, SampleInput in) {
        validateSampleInput(in);
        UUID fileId = parseOptionalFileId(in.evidenceFileId());
        var now = clock.instant();
        PortfolioSample created = samples.save(new PortfolioSample(
                current.id(), in.title().trim(), in.description().trim(),
                emptyToNull(in.evidenceReference()), null, now));
        if (fileId != null) {
            files.attach(List.of(fileId), SAMPLE_PARENT_TYPE, created.getId(), current,
                    Set.of(FilePurpose.PORTFOLIO_EVIDENCE));
            created.setEvidenceFileId(fileId);
            samples.save(created);
        }
        return toSampleView(created);
    }

    @Transactional
    public ProfessionalDtos.PortfolioSampleView updateSample(CurrentAccount current, String id, SampleInput in) {
        UUID sampleId = parseIdOrNotFound(id);
        PortfolioSample s = samples.findByIdAndAccountId(sampleId, current.id()).orElseThrow(ApiException::notFound);
        validateSampleInput(in);
        UUID fileId = parseOptionalFileId(in.evidenceFileId());
        s.setTitle(in.title().trim());
        s.setDescription(in.description().trim());
        s.setEvidenceReference(emptyToNull(in.evidenceReference()));
        if (fileId != null) {
            files.attach(List.of(fileId), SAMPLE_PARENT_TYPE, s.getId(), current,
                    Set.of(FilePurpose.PORTFOLIO_EVIDENCE));
            s.setEvidenceFileId(fileId);
        }
        s.touch(clock.instant());
        return toSampleView(samples.save(s));
    }

    @Transactional
    public void deleteSample(CurrentAccount current, String id) {
        UUID sampleId = parseIdOrNotFound(id);
        PortfolioSample s = samples.findByIdAndAccountId(sampleId, current.id()).orElseThrow(ApiException::notFound);
        samples.delete(s);
    }

    private ProfessionalDtos.PortfolioSampleView toSampleView(PortfolioSample s) {
        ProfessionalDtos.FileRef ref = null;
        if (s.getEvidenceFileId() != null) {
            FileAsset asset = files.find(s.getEvidenceFileId()).orElse(null);
            if (asset != null) {
                ref = new ProfessionalDtos.FileRef(asset.getId().toString(), asset.getOriginalName(), asset.getSizeBytes());
            }
        }
        return new ProfessionalDtos.PortfolioSampleView(
                s.getId().toString(),
                s.getTitle(),
                s.getDescription(),
                s.getEvidenceReference() == null ? "" : s.getEvidenceReference(),
                s.getEvidenceFileId() == null ? null : s.getEvidenceFileId().toString(),
                ref);
    }

    private static void validateSampleInput(SampleInput in) {
        Map<String, String> errors = new LinkedHashMap<>();
        if (in == null || in.title() == null || in.title().trim().isEmpty()) {
            errors.put("title", "Enter a work sample title.");
        }
        if (in == null || in.description() == null || in.description().trim().isEmpty()) {
            errors.put("description", "Enter a short description.");
        }
        String ref = in == null ? null : emptyToNull(in.evidenceReference());
        if (ref != null) {
            try {
                URI uri = URI.create(ref);
                if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null || uri.getHost().isBlank()) {
                    errors.put("evidenceReference", "Use a secure https:// link.");
                }
            } catch (IllegalArgumentException ex) {
                errors.put("evidenceReference", "Enter a valid https:// link.");
            }
        }
        if (!errors.isEmpty()) throw ApiException.validation(errors);
    }

    private static UUID parseOptionalFileId(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            return UUID.fromString(raw.trim());
        } catch (IllegalArgumentException ex) {
            throw ApiException.validation("evidenceFileId", "Invalid evidence file ID.");
        }
    }

    private static UUID tryParseUuid(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            return UUID.fromString(raw.trim());
        } catch (IllegalArgumentException ex) {
            return null;
        }
    }

    private static UUID parseIdOrNotFound(String raw) {
        try {
            return UUID.fromString(raw);
        } catch (IllegalArgumentException ex) {
            throw ApiException.notFound();
        }
    }

    private static String emptyToNull(String v) {
        return v == null || v.trim().isEmpty() ? null : v.trim();
    }
}
