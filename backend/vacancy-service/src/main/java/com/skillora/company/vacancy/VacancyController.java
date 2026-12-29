package com.skillora.company.vacancy;

import com.skillora.company.vacancy.dto.CreateVacancyRequest;
import com.skillora.company.vacancy.dto.UpdateVacancyStatusRequest;
import com.skillora.company.vacancy.dto.VacancyResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;


@RestController
@RequestMapping("/api/vacancies")
public class VacancyController {

    private final VacancyService vacancyService;
    public VacancyController(VacancyService vacancyService){
        this.vacancyService = vacancyService;
    }

    @PostMapping
    ResponseEntity<VacancyResponse> createVacancy(@Valid @RequestBody CreateVacancyRequest createVacancyRequest){
        VacancyResponse vacancyResponse = vacancyService.createVacancy(createVacancyRequest);
        return new ResponseEntity<>(vacancyResponse, HttpStatus.CREATED);
    }

    @GetMapping("/{id}")
    ResponseEntity<VacancyResponse> getVacancyById(@PathVariable UUID id){
        try{
            return new ResponseEntity<>(vacancyService.getVacancyById(id), HttpStatus.OK);
        } catch (RuntimeException e) {
            return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        }
    }

    @GetMapping
    ResponseEntity<List<VacancyResponse>> getVacanciesByCompanyId(@RequestParam UUID companyId){
        return new ResponseEntity<>(vacancyService.getVacanciesByCompanyId(companyId), HttpStatus.OK);
    }

    @PatchMapping("/{id}/status")
    ResponseEntity<VacancyResponse> updateStatus(@PathVariable UUID id, @Valid @RequestBody UpdateVacancyStatusRequest updateVacancyStatusRequest){
        return new ResponseEntity<>(vacancyService.updateStatus(id, updateVacancyStatusRequest), HttpStatus.OK);
    }
}
