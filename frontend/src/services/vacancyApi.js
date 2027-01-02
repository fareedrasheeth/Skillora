const BASE_URL = "http://localhost:8080/api/vacancies";

export async function getVacanciesByCompany(companyId) {
  const response = await fetch(`${BASE_URL}?companyId=${companyId}`);

  if (!response.ok) {
    throw new Error("Cannot access the data");
  }

  const data = await response.json();

  return data;
}

export async function createVacancy(vacancyData) {
  const response = await fetch(BASE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(vacancyData),
  });

  if (!response.ok) {
    throw new Error("Cannot create vacancy");
  }

  const data = await response.json();

  return data;
}

export async function updateVacancyStatus(vacancyId, status) {
  const statusObject = {
      status: status
    }
  const response = await fetch(`${BASE_URL}/${vacancyId}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(statusObject),
  });
  if (!response.ok) {
    throw new Error("Cannot update status");
  }
  const data = await response.json();

  return data;
}
