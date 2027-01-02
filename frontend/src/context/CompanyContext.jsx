import React, { createContext, useContext, useState, useEffect } from "react";

import { BriefcaseBusiness } from "lucide-react-native";

import {
  createVacancy,
  getVacanciesByCompany,
  updateVacancyStatus,
} from "@/services/vacancyApi";
import {
  getCompanyById,
  updateCompanyProfile,
  submitCompanyVerification,
} from "@/services/companyApi";

const CompanyContext = createContext(null);

export function CompanyProvider({ children }) {
  const [company, setCompany] = useState();
  const [hasCompanyError, setError] = useState(false);
  const [vacancies, setVacancies] = useState([]);

  const id = "4d3dbcaa-0fb8-4029-9911-35d147068bcc";

  function mapVacancyFromApi(vacancy) {
    return {
      ...vacancy,
      applicationCount: 0,
      shortlistedCount: 0,
      icon: BriefcaseBusiness,
    };
  }
  useEffect(() => {
    async function fetchCompany() {
      try {
        const companyData = await getCompanyById(id);
        setCompany(companyData);
      } catch (error) {
        setError(true);
        console.error("Failed to load company profile:", error.message);
      }
    }
    fetchCompany();
  }, []);

  useEffect(() => {
    async function fetchVacancies() {
      try {
        const data = await getVacanciesByCompany(id);

        setVacancies(data.map((vacancy) => mapVacancyFromApi(vacancy)));
      } catch (error) {
        console.error("Failed to fetch vacancies:", error.message);
      }
    }

    fetchVacancies();
  }, [id]);

  async function updateCompany(updatedData) {
    try {
      const data = await updateCompanyProfile(id, updatedData);
      setCompany((prevCompany) => ({
        ...prevCompany,
        ...data,
      }));
    } catch (error) {
      console.error("Failed to update company profile:", error.message);
      throw error;
    }
  }

  async function submitVerification(verificationData) {
    try {
      const data = await submitCompanyVerification(id, verificationData);
      setCompany((prevCompany) => ({
        ...prevCompany,
        ...data,
      }));
    } catch (error) {
      console.error("Failed to submit company verification:", error.message);
      throw error;
    }
  }

  async function addVacancy(vacancyData) {
    try {
      const addVacancyData = {
        companyId: company.id,
        title: vacancyData.title,
        requiredSkills: vacancyData.required,
        preferredSkills: vacancyData.preferred,
      };

      const createdVacancy = await createVacancy(addVacancyData);

      const newVacancy = mapVacancyFromApi(createdVacancy);

      setVacancies((prevVacancies) => [...prevVacancies, newVacancy]);

      return newVacancy;
    } catch (error) {
      console.error("Failed to create vacancy:", error.message);
      throw error;
    }
  }

  async function changeVacancyStatus(vacancyId, status) {
    try {
      const data = await updateVacancyStatus(vacancyId, status);
      setVacancies((prevVacancy) =>
        prevVacancy.map((vacancy) =>
          vacancy.id === vacancyId ? { ...vacancy, ...data } : vacancy,
        ),
      );
      return data;
    } catch (error) {
      console.error("Failed to update status:", error.message);
      throw error;
    }
  }
  return (
    <CompanyContext.Provider
      value={{
        company,
        updateCompany,
        vacancies,
        addVacancy,
        submitVerification,
        hasCompanyError,
        changeVacancyStatus,
      }}
    >
      {children}
    </CompanyContext.Provider>
  );
}

export function useCompany() {
  const context = useContext(CompanyContext);

  if (!context) {
    throw new Error("useCompany must be used inside CompanyProvider");
  }

  return context;
}
