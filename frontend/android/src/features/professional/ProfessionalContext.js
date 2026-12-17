import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import {
  createApiClient,
  createRealtimeClient,
  resolveApiBaseUrl,
  uploadProtectedFiles,
} from '@skillora/shared';
import {
  createSessionTokenStore,
  normalizeAuthSessionResult,
} from './auth.js';
import {
  normalizeServiceCategoriesResponse,
  professionalCategories,
} from './categories.js';
import { buildProfessionalProfileUpdatePayload } from './profile.js';
import { createProfessionalApi } from './professionalApi.js';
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
  serviceCategoryId: 'air-conditioning',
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

function resolveConfiguredBaseUrl(overrideBaseUrl) {
  if (typeof overrideBaseUrl === 'string' && overrideBaseUrl.trim()) {
    return overrideBaseUrl.trim().replace(/\/+$/, '');
  }

  const expoHostUri = Constants.expoConfig?.hostUri
    || Constants.manifest2?.extra?.expoGo?.debuggerHost
    || null;
  const isPhysicalDevice = Boolean(Constants.isDevice);

  return resolveApiBaseUrl({
    envBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL,
    platform: Platform.OS === 'ios' ? 'ios' : 'android',
    isPhysicalDevice,
    expoHostUri,
  });
}

export function ProfessionalProvider({
  children,
  apiBaseUrl,
  fetchImpl,
  webSocketImpl,
}) {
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

  const [tokenStore] = useState(() => createSessionTokenStore());
  const [accessToken, setAccessToken] = useState(null);
  const [sessionStatus, setSessionStatus] = useState('anonymous');
  const [pendingRegistration, setPendingRegistration] = useState(null);
  const [suspensionRef, setSuspensionRef] = useState(null);
  const [realtimeStatus, setRealtimeStatus] = useState('disconnected');
  const [categories, setCategories] = useState(professionalCategories);
  const [categoriesStatus, setCategoriesStatus] = useState('idle');
  const [categoriesError, setCategoriesError] = useState('');
  const [profileStatus, setProfileStatus] = useState('idle');
  const [profileError, setProfileError] = useState('');
  const [dashboardSummary, setDashboardSummary] = useState(null);
  const [dashboardStatus, setDashboardStatus] = useState('idle');
  const [dashboardError, setDashboardError] = useState('');

  const baseUrl = useMemo(() => resolveConfiguredBaseUrl(apiBaseUrl), [apiBaseUrl]);

  const realtime = useMemo(
    () => createRealtimeClient({
      apiBaseUrl: baseUrl,
      getToken: tokenStore.get,
      ...(webSocketImpl ? { WebSocketImpl: webSocketImpl } : {}),
    }),
    [baseUrl, tokenStore, webSocketImpl],
  );

  useEffect(() => {
    const unsubscribe = realtime.onStateChange((nextStatus) => {
      setRealtimeStatus(nextStatus);
    });
    return () => {
      unsubscribe();
      realtime.disconnect();
    };
  }, [realtime]);

  const handleUnauthorized = useCallback(() => {
    if (tokenStore.get()) {
      tokenStore.clear();
      setAccessToken(null);
      setSessionStatus('expired');
      realtime.disconnect();
    }
  }, [realtime, tokenStore]);

  const api = useMemo(
    () => createApiClient({
      baseUrl,
      getAccessToken: tokenStore.get,
      onUnauthorized: handleUnauthorized,
      ...(fetchImpl ? { fetchImpl } : {}),
    }),
    [baseUrl, fetchImpl, handleUnauthorized, tokenStore],
  );

  const professionalApi = useMemo(() => createProfessionalApi(api), [api]);

  const establishSession = useCallback(
    ({ accessToken: nextToken, profile: nextProfile }) => {
      const stored = tokenStore.set(nextToken);
      setAccessToken(stored);
      setSessionStatus(stored ? 'authenticated' : 'anonymous');
      setSuspensionRef(null);
      if (nextProfile && typeof nextProfile === 'object') {
        setProfile((current) => ({ ...current, ...nextProfile }));
        if (nextProfile.verification) {
          setVerification(nextProfile.verification);
        }
      }
      if (stored) {
        realtime.connect();
      }
    },
    [realtime, tokenStore],
  );

  const enterPreviewMode = useCallback((nextProfile) => {
    tokenStore.clear();
    setAccessToken(null);
    setSessionStatus('preview');
    setSuspensionRef(null);
    if (nextProfile && typeof nextProfile === 'object') {
      setProfile((current) => ({ ...current, ...nextProfile }));
      if (nextProfile.verification) {
        setVerification(nextProfile.verification);
      }
    }
  }, [tokenStore]);

  const signOut = useCallback(() => {
    tokenStore.clear();
    setAccessToken(null);
    setSessionStatus('anonymous');
    setPendingRegistration(null);
    setDashboardSummary(null);
    setDashboardStatus('idle');
    setDashboardError('');
    setProfileStatus('idle');
    setProfileError('');
    realtime.disconnect();
  }, [realtime, tokenStore]);

  const loadServiceCategories = useCallback(
    async ({ signal } = {}) => {
      setCategoriesStatus('loading');
      setCategoriesError('');
      try {
        const response = await professionalApi.categories.list({ signal });
        const normalized = normalizeServiceCategoriesResponse(response);
        if (normalized.length > 0) {
          setCategories(normalized);
        }
        setCategoriesStatus('loaded');
        return normalized;
      } catch (error) {
        if (error?.name === 'AbortError') {
          throw error;
        }
        setCategoriesStatus('error');
        setCategoriesError(error?.message || 'Unable to load service categories from the server.');
        return null;
      }
    },
    [professionalApi],
  );

  const refreshProfile = useCallback(
    async ({ signal } = {}) => {
      if (!accessToken) {
        setProfileStatus('idle');
        return null;
      }

      setProfileStatus('loading');
      setProfileError('');
      try {
        const response = await professionalApi.profile.getProfile({ signal });
        const serverProfile = response?.professional || response?.profile || response;
        if (serverProfile && typeof serverProfile === 'object') {
          setProfile((current) => ({ ...current, ...serverProfile }));
          if (serverProfile.verification) {
            setVerification(serverProfile.verification);
          }
        }
        setProfileStatus('loaded');
        return serverProfile;
      } catch (error) {
        if (error?.name === 'AbortError') {
          throw error;
        }
        setProfileStatus('error');
        setProfileError(error?.message || 'Unable to refresh your profile.');
        throw error;
      }
    },
    [accessToken, professionalApi],
  );

  const saveProfile = useCallback(
    async (draft) => {
      const payload = buildProfessionalProfileUpdatePayload(draft);
      if (!accessToken) {
        setProfile((current) => ({ ...current, ...payload }));
        return { mode: 'preview', profile: { ...profile, ...payload } };
      }

      setProfileStatus('saving');
      setProfileError('');
      try {
        const response = await professionalApi.profile.updateProfile(payload);
        const serverProfile = response?.professional || response?.profile || response;
        const merged = {
          ...profile,
          ...payload,
          ...(serverProfile && typeof serverProfile === 'object' ? serverProfile : {}),
        };
        setProfile(merged);
        setProfileStatus('loaded');
        return { mode: 'live', profile: merged };
      } catch (error) {
        setProfileStatus('error');
        setProfileError(error?.message || 'Unable to save profile changes.');
        throw error;
      }
    },
    [accessToken, professionalApi, profile],
  );

  const selectPrimaryCategory = useCallback(
    async (category) => {
      if (!category || typeof category.id !== 'string' || typeof category.name !== 'string') {
        throw new TypeError('A valid service category is required.');
      }

      if (!accessToken) {
        setProfile((current) => ({
          ...current,
          serviceCategory: category.name,
          serviceCategoryId: category.id,
        }));
        return { mode: 'preview' };
      }

      const response = await professionalApi.profile.selectPrimaryCategory({
        categoryId: category.id,
        serviceCategory: category.name,
      });
      const updatedName = response?.serviceCategory || category.name;
      const updatedId = response?.serviceCategoryId || category.id;
      setProfile((current) => ({
        ...current,
        serviceCategory: updatedName,
        serviceCategoryId: updatedId,
      }));
      return { mode: 'live' };
    },
    [accessToken, professionalApi],
  );

  const refreshDashboard = useCallback(
    async ({ signal } = {}) => {
      if (!accessToken) {
        setDashboardStatus('idle');
        return null;
      }

      setDashboardStatus('loading');
      setDashboardError('');
      try {
        const response = await professionalApi.profile.getDashboard({ signal });
        if (response?.profile && typeof response.profile === 'object') {
          setProfile((current) => ({ ...current, ...response.profile }));
        }
        if (Array.isArray(response?.scheduleEvents)) {
          setScheduleEvents(response.scheduleEvents);
        }
        if (Array.isArray(response?.serviceRequests)) {
          setServiceRequests(response.serviceRequests);
        }
        setDashboardSummary(response || null);
        setDashboardStatus('loaded');
        return response;
      } catch (error) {
        if (error?.name === 'AbortError') {
          throw error;
        }
        setDashboardStatus('error');
        setDashboardError(error?.message || 'Unable to load your Today dashboard.');
        throw error;
      }
    },
    [accessToken, professionalApi],
  );

  const registerProfessional = useCallback(
    async ({ fullName, email, phone, password, trade }) => {
      const draft = {
        fullName: String(fullName || '').trim(),
        email: String(email || '').trim().toLowerCase(),
        phone: String(phone || '').trim(),
        trade: String(trade || '').trim(),
      };
      const response = await professionalApi.auth.register({ ...draft, password });
      setPendingRegistration(draft);
      return response;
    },
    [professionalApi, setPendingRegistration],
  );

  const verifyRegistrationEmail = useCallback(
    async ({ email, code }) => {
      const targetEmail = String(email || pendingRegistration?.email || '').trim().toLowerCase();
      const response = await professionalApi.auth.verifyEmail({
        email: targetEmail,
        code,
      });
      const session = normalizeAuthSessionResult(response, {
        ...(pendingRegistration || {}),
        email: targetEmail,
      });
      establishSession(session);
      setPendingRegistration(null);
      return response;
    },
    [establishSession, pendingRegistration, professionalApi, setPendingRegistration],
  );

  const signIn = useCallback(
    async ({ email, password }) => {
      const normalizedEmail = String(email || '').trim().toLowerCase();
      try {
        const response = await professionalApi.auth.login({
          email: normalizedEmail,
          password,
        });
        const session = normalizeAuthSessionResult(response, { email: normalizedEmail });
        establishSession(session);
        return session;
      } catch (error) {
        if (error?.code === 'ACCOUNT_SUSPENDED' || error?.status === 423) {
          setSessionStatus('suspended');
          setSuspensionRef(error?.raw?.suspensionReference || error?.requestId || 'SUSPENDED');
        } else if (error?.status === 403) {
          setSessionStatus('revoked');
        }
        throw error;
      }
    },
    [establishSession, professionalApi, setSessionStatus, setSuspensionRef],
  );

  const requestPasswordRecovery = useCallback(
    ({ email }) => professionalApi.auth.requestPasswordReset({ email }),
    [professionalApi],
  );

  const uploadFiles = useCallback(
    (options) => uploadProtectedFiles(api, options),
    [api],
  );

  const submitSuspensionAppeal = useCallback(
    async ({ email, suspensionRef: reference, grounds, files = [] }) => {
      let fileIds = [];
      if (Array.isArray(files) && files.length > 0) {
        const uploaded = await uploadFiles({
          files,
          purpose: 'SUPPORT_ATTACHMENT',
          maxRetries: 1,
        });
        fileIds = uploaded.fileIds;
      }

      return professionalApi.auth.submitSuspensionAppeal({
        email,
        suspensionRef: reference,
        grounds,
        fileIds,
      });
    },
    [professionalApi, uploadFiles],
  );

  const value = useMemo(
    () => ({
      baseUrl,
      api,
      professionalApi,
      realtime,
      realtimeStatus,
      uploadFiles,
      accessToken,
      isAuthenticated: Boolean(accessToken),
      sessionStatus,
      pendingRegistration,
      suspensionRef,
      establishSession,
      enterPreviewMode,
      registerProfessional,
      verifyRegistrationEmail,
      signIn,
      requestPasswordRecovery,
      submitSuspensionAppeal,
      signOut,
      categories,
      categoriesStatus,
      categoriesError,
      loadServiceCategories,
      profile,
      setProfile,
      profileStatus,
      profileError,
      refreshProfile,
      saveProfile,
      selectPrimaryCategory,
      dashboardSummary,
      dashboardStatus,
      dashboardError,
      refreshDashboard,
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
      baseUrl,
      api,
      professionalApi,
      realtime,
      realtimeStatus,
      uploadFiles,
      accessToken,
      sessionStatus,
      pendingRegistration,
      suspensionRef,
      establishSession,
      enterPreviewMode,
      registerProfessional,
      verifyRegistrationEmail,
      signIn,
      requestPasswordRecovery,
      submitSuspensionAppeal,
      signOut,
      categories,
      categoriesStatus,
      categoriesError,
      loadServiceCategories,
      profile,
      profileStatus,
      profileError,
      refreshProfile,
      saveProfile,
      selectPrimaryCategory,
      dashboardSummary,
      dashboardStatus,
      dashboardError,
      refreshDashboard,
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
