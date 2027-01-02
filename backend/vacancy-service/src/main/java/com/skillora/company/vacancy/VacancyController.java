package com.skillora.company.vacancy;

import com.skillora.company.profile.exception.CompanyNotFoundException;
import com.skillora.company.profile.exception.CompanyNotVerifiedException;
import com.skillora.company.vacancy.dto.CreateVacancyRequest;
import com.skillora.company.vacancy.dto.UpdateVacancyStatusRequest;
import com.skillora.company.vacancy.dto.VacancyResponse;
import com.skillora.company.vacancy.exception.VacancyNotFoundException;
import com.skillora.company.vacancy.exception.VacancyStatusConflictException;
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
    ResponseEntity<?> createVacancy(@Valid @RequestBody CreateVacancyRequest createVacancyRequest){
        try{
            VacancyResponse vacancyResponse = vacancyService.createVacancy(createVacancyRequest);
            return new ResponseEntity<VacancyResponse>(vacancyResponse, HttpStatus.CREATED);
        } catch (CompanyNotFoundException e) {
            return new ResponseEntity<String>(e.getMessage(), HttpStatus.NOT_FOUND);
        } catch (CompanyNotVerifiedException e) {
            return new ResponseEntity<>(e.getMessage(), HttpStatus.FORBIDDEN);
        }
    }

    @GetMapping("/{id}")
    ResponseEntity<VacancyResponse> getVacancyById(@PathVariable UUID id){
        try{
            return new ResponseEntity<>(vacancyService.getVacancyById(id), HttpStatus.OK);
        } catch (VacancyNotFoundException e) {
            return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        }
    }

    @GetMapping
    ResponseEntity<List<VacancyResponse>> getVacanciesByCompanyId(@RequestParam UUID companyId){
        return new ResponseEntity<>(vacancyService.getVacanciesByCompanyId(companyId), HttpStatus.OK);
    }

    @PatchMapping("/{id}/status")
    ResponseEntity<?> updateStatus(@PathVariable UUID id, @Valid @RequestBody UpdateVacancyStatusRequest updateVacancyStatusRequest){
        try{
            return new ResponseEntity<VacancyResponse>(vacancyService.updateStatus(id, updateVacancyStatusRequest), HttpStatus.OK);
        } catch (VacancyNotFoundException e) {
            return new ResponseEntity<String>(e.getMessage(), HttpStatus.NOT_FOUND);
        } catch (VacancyStatusConflictException e) {
            return new ResponseEntity<String>(e.getMessage(), HttpStatus.CONFLICT);
        }

    }
}
