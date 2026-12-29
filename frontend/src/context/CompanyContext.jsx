import React, { createContext, useContext, useState, useEffect } from "react";

import { BriefcaseBusiness } from "lucide-react-native";

import { createVacancy, getVacanciesByCompany } from "@/services/vacancyApi";

const CompanyContext = createContext(null);

const initialCompany = {
  id: "11111111-1111-1111-1111-111111111111",
  name: "Serendib Services",
  location: "Colombo",
  contactName: "Maya Silva",
  email: "team@example.com",
  phone: "+94 11 555 0182",
  verificationStatus: "not_submitted",
  registrationNumber: "BR-630",
};

export function CompanyProvider({ children }) {
  const [company, setCompany] = useState(initialCompany);
  const [vacancies, setVacancies] = useState([]);

  function mapVacancyFromApi(vacancy) {
    return {
      ...vacancy,
      applicationCount: 0,
      shortlistedCount: 0,
      icon: BriefcaseBusiness,
    };
  }
  useEffect(() => {
    async function fetchVacancies() {
      try {
        const data = await getVacanciesByCompany(initialCompany.id);

        setVacancies(data.map((vacancy) => mapVacancyFromApi(vacancy)));
      } catch (error) {
        console.error("Failed to fetch vacancies:", error.message);
      }
    }

    fetchVacancies();
  }, []);

  function updateCompany(updatedData) {
    setCompany((prevCompany) => ({
      ...prevCompany,
      ...updatedData,
    }));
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

  return (
    <CompanyContext.Provider
      value={{
        company,
        updateCompany,
        vacancies,
        addVacancy,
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
