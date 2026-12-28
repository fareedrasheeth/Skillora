package com.skillora.career;

import com.skillora.identity.security.CurrentAccount;
import com.skillora.platform.idempotency.IdempotencyService;
import com.skillora.platform.web.PageParams;
import com.skillora.platform.web.PageResponse;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class CareerController {

    public record ApplyRequest(String motivation) {}

    private final CareerService career;
    private final IdempotencyService idempotency;

    public CareerController(CareerService career, IdempotencyService idempotency) {
        this.career = career;
        this.idempotency = idempotency;
    }

    @GetMapping("/vacancies")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public PageResponse<CareerService.VacancyView> listVacancies(
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return career.listVacancies(PageParams.of(page, size, Sort.by(Sort.Order.asc("id"))));
    }

    @GetMapping("/vacancies/{id}")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public CareerService.VacancyView getVacancy(@PathVariable String id) {
        return career.getVacancy(id);
    }

    @GetMapping("/professionals/me/applications")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public PageResponse<CareerService.ApplicationView> listApplications(
            CurrentAccount current,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return career.listApplications(current,
                PageParams.of(page, size, Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"))));
    }

    @PostMapping("/vacancies/{id}/applications")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ResponseEntity<CareerService.ApplicationView> apply(
            CurrentAccount current,
            @PathVariable String id,
            @RequestBody ApplyRequest req,
            @RequestHeader(value = "Idempotency-Key", required = false) String key) {
        var view = idempotency.execute(
                current.id().toString(),
                "vacancy-apply",
                key,
                idempotency.fingerprint(id, req.motivation()),
                CareerService.ApplicationView.class,
                () -> career.apply(current, id, req.motivation()));
        return ResponseEntity.status(HttpStatus.CREATED).body(view);
    }

    @GetMapping("/training-resources")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public PageResponse<CareerService.TrainingResourceView> listTrainingCatalogue(
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return career.listTrainingCatalogue(PageParams.of(page, size, Sort.by(Sort.Order.asc("id"))));
    }

    @GetMapping("/vacancy-matches")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public PageResponse<CareerService.VacancyMatchView> listMatches(
            CurrentAccount current,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return career.listVacancyMatches(current, PageParams.of(page, size, Sort.unsorted()));
    }

    @GetMapping("/vacancies/{id}/skill-gaps")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public CareerService.SkillComparisonView getSkillGaps(CurrentAccount current, @PathVariable String id) {
        return career.getSkillGaps(current, id);
    }

    @GetMapping("/vacancies/{id}/training-recommendations")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public CareerService.TrainingRecommendationsView listTrainingRecommendations(
            CurrentAccount current,
            @PathVariable String id,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return career.listTrainingRecommendations(current, id, PageParams.of(page, size, Sort.unsorted()));
    }
}
