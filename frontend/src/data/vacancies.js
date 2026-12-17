import { BriefcaseBusiness, HardHat } from "lucide-react-native";

const vacancies = [
  {
    id: "vacancy-001",
    title: "HVAC tech",
    status: "live",
    applicationCount: 12,
    shortlistedCount: 3,
    icon: BriefcaseBusiness,
    required: ["HVAC experience", "Technical qualification"],
    preferred: ["Driving licence", "Electrical knowledge"],
  },
  {
    id: "vacancy-002",
    title: "Site lead",
    status: "live",
    applicationCount: 5,
    shortlistedCount: 1,
    icon: HardHat,
    required: ["Site management experience"],
    preferred: ["Leadership skills"],
  },
];

export default vacancies;