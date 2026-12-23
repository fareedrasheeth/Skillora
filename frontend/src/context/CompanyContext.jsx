import React, {
  createContext,
  useContext,
  useState,
} from "react";
import { BriefcaseBusiness } from "lucide-react-native";
import "react-native-get-random-values";
import { nanoid } from "nanoid";
import initialVacancies from "@/data/vacancies";

const CompanyContext = createContext(null);

const initialCompany = {
  id: 1,
  name: "Serendib Services",
  location: "Colombo",
  contactName: "Maya Silva",
  email: "team@example.com",
  phone: "+94 11 555 0182",
  verificationStatus: "not_submitted",
  registrationNumber: "BR-630",
};

export function CompanyProvider({ children }) {
  const [company, setCompany] =
    useState(initialCompany);
  const [vacancies, setVacancies] =
    useState(initialVacancies);

  function updateCompany(updatedData) {
    setCompany((prevCompany) => ({
      ...prevCompany,
      ...updatedData,
    }));
  }

  function addVacancy(vacancyData) {
    const newVacancy = {
      id: `vacancy-${nanoid(6)}`,
      title: vacancyData.title,
      location: vacancyData.location,
      status: "live",
      applicationCount: 0,
      shortlistedCount: 0,
      icon: BriefcaseBusiness,
      required: vacancyData.required,
      preferred: vacancyData.preferred,
    };

    setVacancies((prevVacancies) => [
      ...prevVacancies,
      newVacancy,
    ]);
  }

  return (
    <CompanyContext.Provider
      value={{ company, updateCompany, vacancies, addVacancy }}
    >
      {children}
    </CompanyContext.Provider>
  );
}

export function useCompany() {
  const context = useContext(CompanyContext);

  if (!context) {
    throw new Error(
      "useCompany must be used inside CompanyProvider"
    );
  }

  return context;
}
