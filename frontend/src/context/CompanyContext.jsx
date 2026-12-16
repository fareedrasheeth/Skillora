import React, {
  createContext,
  useContext,
  useState,
} from "react";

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

  function updateCompany(updatedData) {
    setCompany((prevCompany) => ({
      ...prevCompany,
      ...updatedData,
    }));
  }

  return (
    <CompanyContext.Provider
      value={{ company, updateCompany }}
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