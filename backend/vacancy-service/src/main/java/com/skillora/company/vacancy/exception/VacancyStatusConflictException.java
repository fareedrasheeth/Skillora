package com.skillora.company.vacancy.exception;

public class VacancyStatusConflictException extends RuntimeException{
    public  VacancyStatusConflictException(String message){
        super(message);
    }
}
