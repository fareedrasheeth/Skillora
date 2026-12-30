package com.skillora.company.profile;

import com.skillora.company.profile.dto.CompanyResponse;
import com.skillora.company.profile.dto.CreateCompanyRequest;
import com.skillora.company.profile.dto.SubmitVerificationRequest;
import com.skillora.company.profile.dto.UpdateCompanyRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/companies")
public class CompanyController {

    private final CompanyService companyService;

    public CompanyController(CompanyService companyService){
        this.companyService = companyService;
    }

    @PostMapping
    ResponseEntity<CompanyResponse> createCompany(@Valid @RequestBody CreateCompanyRequest createCompanyRequest){
        return new ResponseEntity<>(companyService.createCompany(createCompanyRequest), HttpStatus.CREATED);
    }

    @GetMapping("/{id}")
    ResponseEntity<CompanyResponse> getCompany(@PathVariable UUID id){
        try{
            return new ResponseEntity<>(companyService.getCompany(id), HttpStatus.OK);
        } catch (RuntimeException e) {
            return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        }

    }

    @PatchMapping("/{id}")
    ResponseEntity<CompanyResponse> updateCompany(@PathVariable UUID id, @Valid @RequestBody UpdateCompanyRequest updateCompanyRequest){
        return new ResponseEntity<>(companyService.updateCompany(id, updateCompanyRequest), HttpStatus.OK);
    }

    @PatchMapping("/{id}/verification")
    ResponseEntity<?> setVerification(@PathVariable UUID id, @Valid @RequestBody SubmitVerificationRequest submitVerificationRequest){
        try{
            return new ResponseEntity<CompanyResponse>(companyService.setVerification(id, submitVerificationRequest), HttpStatus.OK);

        } catch (RuntimeException e) {
            return new ResponseEntity<String>(e.getMessage(), HttpStatus.CONFLICT);
        }
    }
}
