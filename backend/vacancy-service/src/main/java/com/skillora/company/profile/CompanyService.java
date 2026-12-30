package com.skillora.company.profile;

import com.skillora.company.profile.dto.CompanyResponse;
import com.skillora.company.profile.dto.CreateCompanyRequest;
import com.skillora.company.profile.dto.SubmitVerificationRequest;
import com.skillora.company.profile.dto.UpdateCompanyRequest;
import org.springframework.stereotype.Service;

import java.util.UUID;

import static com.skillora.company.profile.VerificationStatus.PENDING;
import static com.skillora.company.profile.VerificationStatus.VERIFIED;

@Service
public class CompanyService {
    private final CompanyRepository companyRepository;

    public CompanyService(CompanyRepository companyRepository){
        this.companyRepository = companyRepository;
    }
    private CompanyResponse mapToResponse(Company company){
        CompanyResponse companyResponse = new CompanyResponse();
        companyResponse.setId(company.getId());
        companyResponse.setName(company.getName());
        companyResponse.setContactName(company.getContactName());
        companyResponse.setLocation(company.getLocation());
        companyResponse.setEmail(company.getEmail());
        companyResponse.setPhone(company.getPhone());
        companyResponse.setRegistrationNumber(company.getRegistrationNumber());
        companyResponse.setVerificationStatus(company.getStatus());
        return companyResponse;
    }
    public CompanyResponse createCompany(CreateCompanyRequest createCompanyRequest){
        Company company = new Company();
        company.setName(createCompanyRequest.getName());
        company.setContactName(createCompanyRequest.getContactName());
        company.setEmail(createCompanyRequest.getEmail());
        Company saved = companyRepository.save(company);
        return mapToResponse(saved);
    }

    public CompanyResponse getCompany(UUID id){
        Company company = companyRepository.findById(id).orElseThrow(() -> new RuntimeException("Not found"));
        return mapToResponse(company);
    }

    public CompanyResponse updateCompany(UUID id, UpdateCompanyRequest updateCompanyRequest){
        Company company = companyRepository.findById(id).orElseThrow(() -> new RuntimeException("Not found"));
        company.setName(updateCompanyRequest.getName());
        company.setLocation(updateCompanyRequest.getLocation());
        company.setEmail(updateCompanyRequest.getEmail());
        company.setPhone(updateCompanyRequest.getPhone());
        Company saved = companyRepository.save(company);
        return mapToResponse(saved);
    }

    public CompanyResponse setVerification(UUID id, SubmitVerificationRequest submitVerificationRequest){
        Company company = companyRepository.findById(id).orElseThrow(() -> new RuntimeException("Not found"));
        if(company.getStatus() == PENDING || company.getStatus() == VERIFIED){
            throw new RuntimeException("Verification is already pending or verified");
        }
        company.setRegistrationNumber(submitVerificationRequest.getRegistrationNumber());
        company.setStatus(PENDING);
        Company saved = companyRepository.save(company);
        return mapToResponse(saved);
    }
}
