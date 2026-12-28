package com.skillora.professional;

import com.skillora.identity.security.CurrentAccount;
import com.skillora.platform.idempotency.IdempotencyService;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PortfolioController {

    public record SampleRequest(String id, String title, String description, String evidenceReference,
                                String evidenceFileId) {}

    public record SavePortfolioRequest(String serviceCategory, String serviceCategoryId, List<String> skills,
                                       List<String> skillIds, List<SampleRequest> portfolioSamples) {}

    private final PortfolioService portfolio;
    private final IdempotencyService idempotency;

    public PortfolioController(PortfolioService portfolio, IdempotencyService idempotency) {
        this.portfolio = portfolio;
        this.idempotency = idempotency;
    }

    @GetMapping("/skills")
    public Map<String, Object> listSkills(@RequestParam(required = false) String q) {
        return Map.of("items", portfolio.listCanonicalSkills(q));
    }

    @GetMapping("/professionals/me/portfolio")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ProfessionalDtos.PortfolioView getPortfolio(CurrentAccount current) {
        return portfolio.getPortfolio(current);
    }

    @PutMapping("/professionals/me/portfolio")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ProfessionalDtos.PortfolioView savePortfolio(CurrentAccount current, @RequestBody SavePortfolioRequest req) {
        List<PortfolioService.SampleInput> samples = req.portfolioSamples() == null ? null
                : req.portfolioSamples().stream()
                .map(s -> new PortfolioService.SampleInput(s.id(), s.title(), s.description(),
                        s.evidenceReference(), s.evidenceFileId()))
                .toList();
        return portfolio.savePortfolio(current, new PortfolioService.SavePortfolioCommand(
                req.serviceCategory(), req.serviceCategoryId(), req.skills(), req.skillIds(), samples));
    }

    @PostMapping("/professionals/me/portfolio/samples")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ResponseEntity<ProfessionalDtos.PortfolioSampleView> createSample(
            CurrentAccount current,
            @RequestBody SampleRequest req,
            @RequestHeader(value = "Idempotency-Key", required = false) String key) {
        ProfessionalDtos.PortfolioSampleView view = idempotency.execute(
                current.id().toString(),
                "portfolio-sample-create",
                key,
                idempotency.fingerprint(req.title(), req.description(), req.evidenceReference(), req.evidenceFileId()),
                ProfessionalDtos.PortfolioSampleView.class,
                () -> portfolio.createSample(current, new PortfolioService.SampleInput(
                        null, req.title(), req.description(), req.evidenceReference(), req.evidenceFileId())));
        return ResponseEntity.status(HttpStatus.CREATED).body(view);
    }

    @PutMapping("/professionals/me/portfolio/samples/{id}")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ProfessionalDtos.PortfolioSampleView updateSample(CurrentAccount current, @PathVariable String id,
                                                             @RequestBody SampleRequest req) {
        return portfolio.updateSample(current, id, new PortfolioService.SampleInput(
                id, req.title(), req.description(), req.evidenceReference(), req.evidenceFileId()));
    }

    @DeleteMapping("/professionals/me/portfolio/samples/{id}")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ResponseEntity<Void> deleteSample(CurrentAccount current, @PathVariable String id) {
        portfolio.deleteSample(current, id);
        return ResponseEntity.noContent().build();
    }
}
