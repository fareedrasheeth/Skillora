import { createContext, useContext, useMemo, useState } from 'react';
import { initialServiceRequests } from './serviceRequests.js';

const initialProfile = {
  fullName: 'Nimal Perera',
  email: 'nimal@example.com',
  phone: '+94 77 555 0186',
  trade: 'AC technician',
  location: 'Nugegoda',
  experience: '6 years',
  serviceCategory: 'Air conditioning',
  skills: ['AC servicing', 'Leak testing'],
  portfolioSamples: [
    {
      id: 'preview-inverter-installation',
      title: 'Inverter installation',
      description: 'Example work sample shown for layout preview.',
      evidenceReference: '',
    },
  ],
  verification: {
    legalName: 'Nimal Perera',
    identityDocument: null,
    tradeCertificate: null,
    status: 'not_submitted',
  },
};

const ProfessionalContext = createContext(null);

export function ProfessionalProvider({ children }) {
  const [profile, setProfile] = useState(initialProfile);
  const [verification, setVerification] = useState(initialProfile.verification);
  const [serviceRequests, setServiceRequests] = useState(initialServiceRequests);
  const value = useMemo(
    () => ({
      profile,
      setProfile,
      verification,
      setVerification,
      serviceRequests,
      setServiceRequests,
    }),
    [profile, verification, serviceRequests],
  );

  return (
    <ProfessionalContext.Provider value={value}>
      {children}
    </ProfessionalContext.Provider>
  );
}

export function useProfessionalProfile() {
  const context = useContext(ProfessionalContext);
  if (!context) {
    throw new Error('useProfessionalProfile must be used inside ProfessionalProvider.');
  }

  return context;
}
