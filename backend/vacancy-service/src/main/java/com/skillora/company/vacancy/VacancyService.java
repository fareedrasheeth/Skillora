package com.skillora.company.vacancy;

import com.skillora.company.vacancy.dto.CreateVacancyRequest;
import com.skillora.company.vacancy.dto.UpdateVacancyStatusRequest;
import com.skillora.company.vacancy.dto.VacancyResponse;
import org.springframework.stereotype.Service;


import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static com.skillora.company.vacancy.VacancyStatus.DRAFT;

@Service
public class VacancyService {

    private final VacancyRepository vacancyRepository;

    public VacancyService(VacancyRepository vacancyRepository){
        this.vacancyRepository = vacancyRepository;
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
        vacancy.setCompanyId(createVacancyRequest.getCompanyId());
        vacancy.setTitle(createVacancyRequest.getTitle());
        vacancy.setStatus(DRAFT);
        vacancy.setRequiredSkills(createVacancyRequest.getRequiredSkills());
        vacancy.setPreferredSkills(createVacancyRequest.getPreferredSkills());
        Vacancy saved = vacancyRepository.save(vacancy);
        return mapToResponse(saved);

    }
    public VacancyResponse getVacancyById(UUID id){
        Vacancy vacancy =  vacancyRepository.findById(id).orElseThrow(() -> new RuntimeException("Vacancy not found"));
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
        Vacancy vacancy = vacancyRepository.findById(id).orElseThrow(() -> new RuntimeException("Vacancy not found"));
        vacancy.setStatus(updateVacancyStatusRequest.getStatus());

        return mapToResponse(vacancyRepository.save(vacancy));
    }
}
