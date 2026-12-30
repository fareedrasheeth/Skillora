const BASE_URL = "http://10.10.105.219:8080/api/companies";

export async function getCompanyById(companyId) {
    const response = await fetch(`${BASE_URL}/${companyId}`);
    if (!response.ok) {
      throw new Error("Unable to retrieve the company profile.");
    }
    const data = await response.json();
    return data;
}

export async function updateCompanyProfile(companyId, updateData) {
    const response = await fetch(`${BASE_URL}/${companyId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updateData),
    });
    if (!response.ok) {
      throw new Error("Unable to update the company profile.");
    }
    const data = await response.json();
    return data;
}

export async function submitCompanyVerification(companyId, submitVerificaton) {
    const response = await fetch(`${BASE_URL}/${companyId}/verification`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(submitVerificaton),
    });
    if (!response.ok) {
      throw new Error("Unable to submit the verification request.");
    }
    const data = await response.json();
    return data;
} 


