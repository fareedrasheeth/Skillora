package com.skillora.company.profile.dto;

import jakarta.validation.constraints.NotBlank;

public class SubmitVerificationRequest {
    @NotBlank
    private String registrationNumber;

    public String getRegistrationNumber() {
        return registrationNumber;
    }

    public void setRegistrationNumber(String registrationNumber) {
        this.registrationNumber = registrationNumber;
    }
}
