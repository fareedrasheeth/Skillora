package com.skillora.company.vacancy;

import com.skillora.company.profile.Company;
import com.skillora.company.profile.CompanyRepository;
import com.skillora.company.profile.exception.CompanyNotFoundException;
import com.skillora.company.profile.exception.CompanyNotVerifiedException;
import com.skillora.company.vacancy.dto.CreateVacancyRequest;
import com.skillora.company.vacancy.dto.UpdateVacancyStatusRequest;
import com.skillora.company.vacancy.dto.VacancyResponse;
import com.skillora.company.vacancy.exception.VacancyNotFoundException;
import com.skillora.company.vacancy.exception.VacancyStatusConflictException;
import org.springframework.stereotype.Service;


import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static com.skillora.company.profile.VerificationStatus.VERIFIED;
import static com.skillora.company.vacancy.VacancyStatus.ACTIVE;

@Service
public class VacancyService {

    private final VacancyRepository vacancyRepository;
    private final CompanyRepository companyRepository;

    public VacancyService(VacancyRepository vacancyRepository, CompanyRepository companyRepository){
        this.vacancyRepository = vacancyRepository;
        this.companyRepository = companyRepository;
    }

    private VacancyResponse mapToResponse(Vacancy vacancy){
        VacancyResponse vacancyResponse = new VacancyResponse();
        vacancyResponse.setId(vacancy.getId());
        vacancyResponse.setCompanyId(vacancy.getCompanyId());
        vacancyResponse.setTitle(vacancy.getTitle());
        vacancyResponse.setStatus(vacancy.getStatus());
        vacancyResponse.setRequiredSkills(vacancy.getRequiredSkills());
        vacancyResponse.setPreferredSkills(vacancy.getPreferredSkills());
        return vacancyResponse;
    }

    public VacancyResponse createVacancy(CreateVacancyRequest createVacancyRequest){
        Vacancy vacancy = new Vacancy();
        Company company = companyRepository.findById(createVacancyRequest.getCompanyId()).orElseThrow(() -> new CompanyNotFoundException("Company not found"));
        vacancy.setCompanyId(createVacancyRequest.getCompanyId());
        vacancy.setTitle(createVacancyRequest.getTitle());
        if(company.getStatus() == VERIFIED) {
            vacancy.setStatus(ACTIVE);
        }else {
            throw new CompanyNotVerifiedException("Only verified companies can publish vacancies.");
        }
        vacancy.setRequiredSkills(createVacancyRequest.getRequiredSkills());
        vacancy.setPreferredSkills(createVacancyRequest.getPreferredSkills());
        Vacancy saved = vacancyRepository.save(vacancy);
        return mapToResponse(saved);

    }
    public VacancyResponse getVacancyById(UUID id){
        Vacancy vacancy =  vacancyRepository.findById(id).orElseThrow(() -> new VacancyNotFoundException("Vacancy not found"));
        return mapToResponse(vacancy);
    }

    public List<VacancyResponse> getVacanciesByCompanyId(UUID companyId){
        List<Vacancy> vacancies = vacancyRepository.findByCompanyId(companyId);

        List<VacancyResponse> vacancyResponses = new ArrayList<>();

        for(Vacancy v : vacancies){
            vacancyResponses.add(mapToResponse(v));
        }
        return vacancyResponses;
    }

    public VacancyResponse updateStatus(UUID id, UpdateVacancyStatusRequest updateVacancyStatusRequest){
        Vacancy vacancy = vacancyRepository.findById(id).orElseThrow(() -> new VacancyNotFoundException("Vacancy not found"));
        VacancyStatus vacancyStatus = vacancy.getStatus();
        VacancyStatus updateVacancyStatus = updateVacancyStatusRequest.getStatus();

        if(vacancyStatus == updateVacancyStatus){
            throw new VacancyStatusConflictException(vacancyStatus == ACTIVE ? "This vacancy is already active." : "This vacancy is already closed.");
        }
        vacancy.setStatus(updateVacancyStatus);

        return mapToResponse(vacancyRepository.save(vacancy));
    }
}
