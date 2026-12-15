// Local previews. Each recommendation can be disabled without hiding ordinary search or applications.
export const suggestions = { providers: true, matching: true, comparison: true, training: true };

export const skills = {
  ac: 'AC servicing', leak: 'Leak testing', diagnostics: 'Electrical diagnostics',
  communication: 'Customer communication', planning: 'Site planning', ventilation: 'Ventilation systems',
};

export const professional = {
  id: 'p1', name: 'Nimal Perera', years: 6, nvq: 4, skills: ['ac', 'leak', 'communication'],
};

export const company = { id: 'serendib', name: 'Serendib Services', verified: true, active: true };
const metro = { id: 'metro', name: 'Metro Build', verified: true, active: true };

export const vacancies = [
  {
    id: 'hvac', company, title: 'HVAC technician', area: 'Colombo', type: 'Full time', closes: '28 Dec',
    open: true, published: true, nvq: 4, years: 2, required: ['ac', 'leak', 'diagnostics'], preferred: ['communication'],
    description: 'Maintain split systems for homes and offices. Work with a two-person service crew and record each customer visit.',
  },
  {
    id: 'maintenance', company: metro, title: 'Maintenance technician', area: 'Kandy', type: 'Part time', closes: '30 Dec',
    open: true, published: true, nvq: 3, years: 1, required: ['ac', 'ventilation'], preferred: ['planning'],
    description: 'Inspect ventilation systems, maintain service records and coordinate repairs with the site team.',
  },
  {
    id: 'lead', company, title: 'Site lead', area: 'Galle', type: 'Full time', closes: '31 Dec',
    open: true, published: true, nvq: 5, years: 4, required: ['planning'], preferred: ['communication'],
    description: 'Coordinate the daily work of the installation crew and report progress to customers.',
  },
  {
    id: 'assistant', company: metro, title: 'Installation assistant', area: 'Colombo', type: 'Part time', closes: '26 Dec',
    open: true, published: true, nvq: 2, years: 0, required: null, preferred: null,
    description: 'Help the installation team prepare materials and manage equipment on site.',
  },
];

export const applications = [
  { vacancyId: 'hvac', stage: 'New', person: professional },
  { vacancyId: 'hvac', stage: 'Review', person: {
    id: 'p2', name: 'Sahan Dias', years: 3, nvq: 4, skills: ['ac', 'diagnostics'],
  } },
  { vacancyId: 'hvac', stage: 'Shortlisted', person: {
    id: 'p3', name: 'Irfan Khan', years: 4, nvq: 4, skills: ['leak', 'communication'],
  } },
  { vacancyId: 'hvac', stage: 'New', person: {
    id: 'p4', name: 'Asha Silva', years: 3, nvq: 4, skills: null,
  } },
  { vacancyId: 'lead', stage: 'Review', person: {
    id: 'p5', name: 'Ravi Fernando', years: 5, nvq: 5, skills: ['planning', 'communication'],
  } },
];

export const resources = [
  {
    id: 'circuits', title: 'Circuits and Electronics', provider: 'MIT OpenCourseWare',
    url: 'https://ocw.mit.edu/courses/6-002-circuits-and-electronics-spring-2007/',
    active: true, reviewed: '15 Dec 2026', cost: 'Free', language: 'English', skills: ['diagnostics'],
  },
  {
    id: 'communication', title: 'Communication for Managers', provider: 'MIT OpenCourseWare',
    url: 'https://ocw.mit.edu/courses/15-280-communication-for-managers-fall-2016/',
    active: true, reviewed: '15 Dec 2026', cost: 'Free', language: 'English', skills: ['communication'],
  },
];
