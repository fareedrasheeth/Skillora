package com.skillora.company.vacancy.dto;

import com.skillora.company.vacancy.VacancyStatus;
import jakarta.validation.constraints.NotNull;

public class UpdateVacancyStatusRequest {
    @NotNull
    private VacancyStatus status;

    public VacancyStatus getStatus() {
        return status;
    }

    public void setStatus(VacancyStatus status) {
        this.status = status;
    }
}
