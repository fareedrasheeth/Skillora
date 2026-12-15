import { createContext, useContext, useMemo, useState } from 'react';
import { initialServiceRequests } from './serviceRequests.js';
import { initialAvailability, initialScheduleEvents } from './schedule.js';
import { sampleSupportTickets } from './support.js';
import { initialProfessionalNotifications } from './notifications.js';
import { initialWorkOrders } from './workOrders.js';

const initialProfile = {
  fullName: 'Nimal Perera',
  email: 'nimal@example.com',
  phone: '+94 77 555 0186',
  trade: 'AC technician',
  location: 'Nugegoda',
  experience: '6 years',
  serviceCategory: 'Air conditioning',
  skills: ['AC servicing', 'Leak testing'],
  skillIds: ['ac_servicing', 'leak_testing'],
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
  const [availability, setAvailability] = useState(initialAvailability);
  const [scheduleEvents, setScheduleEvents] = useState(initialScheduleEvents);
  const [supportTickets, setSupportTickets] = useState(sampleSupportTickets);
  const [articleFeedback, setArticleFeedback] = useState({});
  const [workOrders, setWorkOrders] = useState(initialWorkOrders);
  const [notifications, setNotifications] = useState(initialProfessionalNotifications);
  const [applications, setApplications] = useState([]);
  const [registrationPreviewComplete, setRegistrationPreviewComplete] = useState(false);
  const value = useMemo(
    () => ({
      profile,
      setProfile,
      verification,
      setVerification,
      serviceRequests,
      setServiceRequests,
      availability,
      setAvailability,
      scheduleEvents,
      setScheduleEvents,
      supportTickets,
      setSupportTickets,
      articleFeedback,
      setArticleFeedback,
      workOrders,
      setWorkOrders,
      notifications,
      setNotifications,
      applications,
      setApplications,
      registrationPreviewComplete,
      setRegistrationPreviewComplete,
    }),
    [
      profile,
      verification,
      serviceRequests,
      availability,
      scheduleEvents,
      supportTickets,
      articleFeedback,
      workOrders,
      notifications,
      applications,
      registrationPreviewComplete,
    ],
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
