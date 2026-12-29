const BASE_URL = "http://10.10.105.219:8080/api/vacancies";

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
