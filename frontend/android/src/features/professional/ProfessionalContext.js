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
  FILE_UPLOAD_PURPOSES,
  createApiClient,
  createRealtimeClient,
  resolveApiBaseUrl,
  uploadProtectedFiles,
  withRecommendationFallback,
} from '@skillora/shared';
import {
  createSessionTokenStore,
  normalizeAuthSessionResult,
} from './auth.js';
import {
  createVacancyApplicationPreview,
  getProfileSkillIds,
  normalizeSkillComparison,
  normalizeTrainingResource,
  normalizeVacancy,
  normalizeVacancyApplication,
  sampleTrainingResources,
  sampleVacancies,
} from './career.js';
import {
  normalizeServiceCategoriesResponse,
  professionalCategories,
} from './categories.js';
import {
  normalizeEarningsSummaryResponse,
  normalizeHistoryPageResponse,
  sampleCompletedJobs,
} from './completedJobs.js';
import {
  normalizePortfolioResponse,
  resolveSkillIdsWithCatalogue,
} from './portfolio.js';
import { buildProfessionalProfileUpdatePayload } from './profile.js';
import { createProfessionalApi } from './professionalApi.js';
import {
  createVerificationSubmissionPreview,
  normalizeVerificationResponse,
} from './verification.js';
import {
  calculateQuoteTotal,
  formatLkr,
  normalizeQuoteResponse,
} from './quotes.js';
import {
  initialServiceRequests,
  normalizeServiceRequest,
  normalizeServiceRequestsPage,
} from './serviceRequests.js';
import {
  findAvailabilityConflicts,
  hasScheduleConflict,
  initialAvailability,
  initialScheduleEvents,
  isWithinAvailability,
  minutesToTime,
  normalizeAvailability,
  normalizeScheduleEvent,
  normalizeScheduleResponse,
  scheduleDays,
  timeToMinutes,
} from './schedule.js';
import { sampleSupportTickets } from './support.js';
import { initialProfessionalNotifications } from './notifications.js';
import {
  appendWorkOrderPreviewMessage,
  initialWorkOrders,
  normalizeWorkOrder,
  normalizeWorkOrderMessage,
  submitWorkCompletionPreview,
} from './workOrders.js';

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
  const [canonicalSkills, setCanonicalSkills] = useState([]);
  const [portfolioStatus, setPortfolioStatus] = useState('idle');
  const [portfolioError, setPortfolioError] = useState('');
  const [verificationStatus, setVerificationStatus] = useState('idle');
  const [verificationError, setVerificationError] = useState('');
  const [verificationUploadProgress, setVerificationUploadProgress] = useState(0);
  const [requestsStatus, setRequestsStatus] = useState('idle');
  const [requestsError, setRequestsError] = useState('');
  const [workOrdersStatus, setWorkOrdersStatus] = useState('idle');
  const [workOrdersError, setWorkOrdersError] = useState('');
  const [scheduleStatus, setScheduleStatus] = useState('idle');
  const [scheduleError, setScheduleError] = useState('');
  const [availabilityStatus, setAvailabilityStatus] = useState('idle');
  const [availabilityError, setAvailabilityError] = useState('');
  const [completedJobs, setCompletedJobs] = useState(sampleCompletedJobs);
  const [earningsData, setEarningsData] = useState(null);
  const [historyStatus, setHistoryStatus] = useState('idle');
  const [historyError, setHistoryError] = useState('');
  const [historyPage, setHistoryPage] = useState(0);
  const [historyHasMore, setHistoryHasMore] = useState(false);
  const [vacancies, setVacancies] = useState(sampleVacancies);
  const [matchedVacancyIds, setMatchedVacancyIds] = useState(null);
  const [careerStatus, setCareerStatus] = useState('idle');
  const [careerError, setCareerError] = useState('');
  const [recommendationsAvailable, setRecommendationsAvailable] = useState(true);
  const [vacancyComparisons, setVacancyComparisons] = useState({});
  const [trainingByVacancy, setTrainingByVacancy] = useState({});
  const [trainingCatalogue, setTrainingCatalogue] = useState(sampleTrainingResources);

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
    setPortfolioStatus('idle');
    setPortfolioError('');
    setVerificationStatus('idle');
    setVerificationError('');
    setVerificationUploadProgress(0);
    setRequestsStatus('idle');
    setRequestsError('');
    setWorkOrdersStatus('idle');
    setWorkOrdersError('');
    setScheduleStatus('idle');
    setScheduleError('');
    setAvailabilityStatus('idle');
    setAvailabilityError('');
    setCompletedJobs(sampleCompletedJobs);
    setEarningsData(null);
    setHistoryStatus('idle');
    setHistoryError('');
    setHistoryPage(0);
    setHistoryHasMore(false);
    setVacancies(sampleVacancies);
    setMatchedVacancyIds(null);
    setCareerStatus('idle');
    setCareerError('');
    setRecommendationsAvailable(true);
    setVacancyComparisons({});
    setTrainingByVacancy({});
    setTrainingCatalogue(sampleTrainingResources);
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

  const refreshPortfolio = useCallback(
    async ({ signal } = {}) => {
      if (!accessToken) {
        setPortfolioStatus('idle');
        return null;
      }

      setPortfolioStatus('loading');
      setPortfolioError('');
      try {
        const [portfolioResponse, canonicalResponse] = await Promise.all([
          professionalApi.portfolio.getPortfolio({ signal }),
          professionalApi.portfolio.listCanonicalSkills(undefined, { signal }).catch(() => []),
        ]);
        const catalogue = Array.isArray(canonicalResponse?.items)
          ? canonicalResponse.items
          : Array.isArray(canonicalResponse)
            ? canonicalResponse
            : [];
        if (catalogue.length > 0) {
          setCanonicalSkills(catalogue);
        }
        const normalized = normalizePortfolioResponse(portfolioResponse);
        setProfile((current) => ({
          ...current,
          ...(normalized.skills ? { skills: normalized.skills } : {}),
          ...(normalized.skillIds ? { skillIds: normalized.skillIds } : {}),
          portfolioSamples: normalized.portfolioSamples,
        }));
        setPortfolioStatus('loaded');
        return normalized;
      } catch (error) {
        if (error?.name === 'AbortError') {
          throw error;
        }
        setPortfolioStatus('error');
        setPortfolioError(error?.message || 'Unable to load your skills and portfolio.');
        throw error;
      }
    },
    [accessToken, professionalApi],
  );

  const saveSkillsAndPortfolio = useCallback(
    async ({
      serviceCategory,
      serviceCategoryId,
      skills = [],
      portfolioSamples = [],
      onUploadProgress,
    }) => {
      const resolvedSkillIds = resolveSkillIdsWithCatalogue(
        skills,
        canonicalSkills,
        getProfileSkillIds,
      );

      if (!accessToken) {
        const nextProfile = {
          serviceCategory,
          ...(serviceCategoryId ? { serviceCategoryId } : {}),
          skills,
          skillIds: resolvedSkillIds,
          portfolioSamples,
        };
        setProfile((current) => ({ ...current, ...nextProfile }));
        return { mode: 'preview', profile: nextProfile };
      }

      setPortfolioStatus('saving');
      setPortfolioError('');
      try {
        const uploadedSamples = [];
        for (let index = 0; index < portfolioSamples.length; index += 1) {
          const sample = portfolioSamples[index];
          let nextEvidenceFileId = sample.evidenceFileId || sample.evidenceFile?.fileId || sample.evidenceFile?.id || null;
          if (sample.evidenceFile?.uri && !nextEvidenceFileId) {
            const uploaded = await uploadFiles({
              files: [sample.evidenceFile],
              purpose: FILE_UPLOAD_PURPOSES.PORTFOLIO_EVIDENCE,
              maxRetries: 1,
              onProgress: (event) => onUploadProgress?.({
                sampleIndex: index,
                totalSamples: portfolioSamples.length,
                ...event,
              }),
            });
            nextEvidenceFileId = uploaded.fileIds[0] || null;
          }
          uploadedSamples.push({
            ...sample,
            evidenceFileId: nextEvidenceFileId,
            evidenceFile: sample.evidenceFile
              ? { ...sample.evidenceFile, fileId: nextEvidenceFileId }
              : null,
          });
        }

        const response = await professionalApi.portfolio.savePortfolio({
          serviceCategory,
          serviceCategoryId,
          skills,
          skillIds: resolvedSkillIds,
          portfolioSamples: uploadedSamples,
        });
        const normalized = normalizePortfolioResponse(response);
        setProfile((current) => ({
          ...current,
          serviceCategory,
          ...(serviceCategoryId ? { serviceCategoryId } : {}),
          skills: normalized.skills || skills,
          skillIds: normalized.skillIds || resolvedSkillIds,
          portfolioSamples: normalized.portfolioSamples.length > 0 || uploadedSamples.length === 0
            ? normalized.portfolioSamples
            : uploadedSamples,
        }));
        setPortfolioStatus('loaded');
        return { mode: 'live' };
      } catch (error) {
        setPortfolioStatus('error');
        setPortfolioError(error?.message || 'Unable to save skills and portfolio.');
        throw error;
      }
    },
    [accessToken, canonicalSkills, professionalApi, uploadFiles],
  );

  const refreshVerificationStatus = useCallback(
    async ({ signal } = {}) => {
      if (!accessToken) {
        setVerificationStatus('idle');
        return null;
      }

      setVerificationStatus('loading');
      setVerificationError('');
      try {
        const response = await professionalApi.verification.getStatus({ signal });
        const normalized = normalizeVerificationResponse(response);
        setVerification((current) => ({
          ...current,
          ...normalized,
          legalName: normalized.legalName || current.legalName || profile.fullName,
        }));
        setVerificationStatus('loaded');
        return normalized;
      } catch (error) {
        if (error?.name === 'AbortError') {
          throw error;
        }
        setVerificationStatus('error');
        setVerificationError(error?.message || 'Unable to check verification status.');
        throw error;
      }
    },
    [accessToken, professionalApi, profile.fullName],
  );

  const submitVerification = useCallback(
    async ({ legalName, identityDocument, tradeCertificate }) => {
      if (!accessToken) {
        const preview = createVerificationSubmissionPreview(
          { ...verification, identityDocument, tradeCertificate },
          legalName,
        );
        if (!preview.ok) {
          return { mode: 'preview', ok: false, errors: preview.errors };
        }
        setVerification(preview.verification);
        return { mode: 'preview', ok: true, verification: preview.verification };
      }

      setVerificationStatus('submitting');
      setVerificationError('');
      setVerificationUploadProgress(0);
      try {
        let identityFileId = verification.identityFileId
          || identityDocument?.fileId
          || identityDocument?.id
          || null;
        if (!identityFileId && identityDocument?.uri) {
          const uploadedIdentity = await uploadFiles({
            files: [identityDocument],
            purpose: FILE_UPLOAD_PURPOSES.PROFESSIONAL_VERIFICATION,
            extraFields: { documentType: 'IDENTITY' },
            maxRetries: 1,
            onProgress: (event) => setVerificationUploadProgress(event.progress >= 1 ? 0.5 : 0.2),
          });
          identityFileId = uploadedIdentity.fileIds[0] || null;
        } else {
          setVerificationUploadProgress(0.5);
        }

        let tradeCertificateFileId = verification.tradeCertificateFileId
          || tradeCertificate?.fileId
          || tradeCertificate?.id
          || null;
        if (!tradeCertificateFileId && tradeCertificate?.uri) {
          const uploadedTrade = await uploadFiles({
            files: [tradeCertificate],
            purpose: FILE_UPLOAD_PURPOSES.PROFESSIONAL_VERIFICATION,
            extraFields: { documentType: 'TRADE_CERTIFICATE' },
            maxRetries: 1,
            onProgress: (event) => setVerificationUploadProgress(event.progress >= 1 ? 0.9 : 0.65),
          });
          tradeCertificateFileId = uploadedTrade.fileIds[0] || null;
        } else {
          setVerificationUploadProgress(0.9);
        }

        const response = await professionalApi.verification.submit({
          legalName,
          identityFileId,
          tradeCertificateFileId,
          expectedVersion: verification.version,
        });
        const normalized = normalizeVerificationResponse(response);
        const nextVerification = {
          ...verification,
          ...normalized,
          legalName: normalized.legalName || String(legalName || '').trim(),
          identityDocument: normalized.identityDocument || identityDocument,
          tradeCertificate: normalized.tradeCertificate || tradeCertificate,
          identityFileId: normalized.identityFileId || identityFileId,
          tradeCertificateFileId: normalized.tradeCertificateFileId || tradeCertificateFileId,
          status: normalized.status === 'not_submitted' ? 'pending' : normalized.status,
        };
        setVerification(nextVerification);
        setVerificationUploadProgress(1);
        setVerificationStatus('loaded');
        return { mode: 'live', ok: true, verification: nextVerification };
      } catch (error) {
        setVerificationStatus('error');
        setVerificationError(error?.message || 'Unable to submit verification documents.');
        throw error;
      }
    },
    [accessToken, professionalApi, uploadFiles, verification],
  );

  const refreshServiceRequests = useCallback(
    async ({ signal, filter } = {}) => {
      if (!accessToken) {
        setRequestsStatus('idle');
        return null;
      }

      setRequestsStatus('loading');
      setRequestsError('');
      try {
        const response = await professionalApi.requests.list(
          { page: 0, size: 20, ...(filter ? { filter } : {}) },
          { signal },
        );
        const normalized = normalizeServiceRequestsPage(response);
        setServiceRequests(normalized);
        setRequestsStatus('loaded');
        return normalized;
      } catch (error) {
        if (error?.name === 'AbortError') {
          throw error;
        }
        setRequestsStatus('error');
        setRequestsError(error?.message || 'Unable to load service requests.');
        throw error;
      }
    },
    [accessToken, professionalApi],
  );

  const refreshServiceRequestDetail = useCallback(
    async (requestId, { signal } = {}) => {
      if (!accessToken || !requestId) {
        return null;
      }

      const response = await professionalApi.requests.getById(requestId, { signal });
      const normalized = normalizeServiceRequest(response);
      setServiceRequests((current) => {
        const exists = current.some((item) => item.id === normalized.id);
        return exists
          ? current.map((item) => (item.id === normalized.id ? { ...item, ...normalized } : item))
          : [...current, normalized];
      });
      return normalized;
    },
    [accessToken, professionalApi],
  );

  const submitQuoteForRequest = useCallback(
    async ({ requestId, quote, existingQuote }) => {
      const quoteTotal = calculateQuoteTotal(quote.items);
      if (quoteTotal === null) {
        throw new Error('The quote total is too large to calculate safely.');
      }

      if (!accessToken) {
        const previewQuote = {
          items: quote.items.map((item) => ({ ...item })),
          warranty: quote.warranty,
          status: 'preview_prepared',
          total: quoteTotal,
          formattedTotal: formatLkr(quoteTotal),
        };
        setServiceRequests((current) => current.map((item) => (
          item.id === requestId ? { ...item, quote: previewQuote } : item
        )));
        return { mode: 'preview', quote: previewQuote };
      }

      const shouldRevise = existingQuote?.id
        && ['sent', 'declined', 'revised'].includes(existingQuote.status);
      const response = shouldRevise
        ? await professionalApi.quotes.reviseQuote(existingQuote.id, {
            ...quote,
            expectedVersion: existingQuote.version,
          })
        : await professionalApi.quotes.submitQuote(requestId, quote);

      const normalized = normalizeQuoteResponse({
        ...(response && typeof response === 'object' ? response : {}),
        items: response?.items || quote.items,
        warranty: response?.warranty || quote.warranty,
        total: response?.total ?? quoteTotal,
        status: response?.status || (shouldRevise ? 'revised' : 'sent'),
      });
      setServiceRequests((current) => current.map((item) => (
        item.id === requestId ? { ...item, quote: normalized } : item
      )));
      return { mode: 'live', quote: normalized };
    },
    [accessToken, professionalApi],
  );

  const refreshWorkOrders = useCallback(
    async ({ signal } = {}) => {
      if (!accessToken) {
        setWorkOrdersStatus('idle');
        return null;
      }

      setWorkOrdersStatus('loading');
      setWorkOrdersError('');
      try {
        const response = await professionalApi.workOrders.list({ page: 0, size: 20 }, { signal });
        const rawItems = Array.isArray(response)
          ? response
          : Array.isArray(response?.items)
            ? response.items
            : [];
        const normalized = rawItems
          .filter((item) => item && typeof item.id === 'string' && item.id.trim())
          .map(normalizeWorkOrder);
        setWorkOrders(normalized);
        setWorkOrdersStatus('loaded');
        return normalized;
      } catch (error) {
        if (error?.name === 'AbortError') {
          throw error;
        }
        setWorkOrdersStatus('error');
        setWorkOrdersError(error?.message || 'Unable to load work orders.');
        throw error;
      }
    },
    [accessToken, professionalApi],
  );

  const refreshWorkOrderDetail = useCallback(
    async (workOrderId, { signal } = {}) => {
      if (!accessToken || !workOrderId) {
        return null;
      }

      const response = await professionalApi.workOrders.getById(workOrderId, { signal });
      const normalized = normalizeWorkOrder(response);
      setWorkOrders((current) => {
        const exists = current.some((item) => item.id === normalized.id);
        return exists
          ? current.map((item) => (item.id === normalized.id ? { ...item, ...normalized } : item))
          : [...current, normalized];
      });
      return normalized;
    },
    [accessToken, professionalApi],
  );

  const startWorkOrder = useCallback(
    async (workOrder) => {
      if (!accessToken) {
        setWorkOrders((current) => current.map((item) => (
          item.id === workOrder.id ? { ...item, status: 'IN_PROGRESS' } : item
        )));
        return { mode: 'preview' };
      }

      const response = await professionalApi.workOrders.startWork(workOrder.id, {
        expectedVersion: workOrder.version,
      });
      const updated = normalizeWorkOrder(response?.workOrder || response || { ...workOrder, status: 'IN_PROGRESS' });
      setWorkOrders((current) => current.map((item) => (
        item.id === workOrder.id ? { ...item, ...updated, status: updated.status || 'IN_PROGRESS' } : item
      )));
      return { mode: 'live' };
    },
    [accessToken, professionalApi],
  );

  const refreshWorkOrderMessages = useCallback(
    async (workOrder, { signal } = {}) => {
      if (!accessToken || !workOrder) {
        return null;
      }

      const conversationId = workOrder.conversationId || workOrder.id;
      const response = await professionalApi.workOrders.listMessages(
        conversationId,
        { page: 0, size: 50 },
        { signal },
      );
      const rawMessages = Array.isArray(response)
        ? response
        : Array.isArray(response?.items)
          ? response.items
          : [];
      const normalized = rawMessages.map(normalizeWorkOrderMessage);
      setWorkOrders((current) => current.map((item) => (
        item.id === workOrder.id ? { ...item, messages: normalized } : item
      )));
      return normalized;
    },
    [accessToken, professionalApi],
  );

  const sendWorkOrderMessage = useCallback(
    async (workOrder, body) => {
      if (!accessToken) {
        const result = appendWorkOrderPreviewMessage(
          workOrder,
          body,
          `${workOrder?.id}-M${(workOrder?.messages?.length || 0) + 1}-${Date.now()}`,
          new Date().toISOString(),
        );
        if (!result.ok) {
          return { mode: 'preview', ...result };
        }
        setWorkOrders((current) => current.map((item) => (
          item.id === result.workOrder.id ? result.workOrder : item
        )));
        return { mode: 'preview', ...result };
      }

      const conversationId = workOrder.conversationId || workOrder.id;
      const response = await professionalApi.workOrders.sendMessage(conversationId, { body });
      const newMessage = normalizeWorkOrderMessage({
        ...(response && typeof response === 'object' ? response : {}),
        id: response?.id || `msg-${Date.now()}`,
        sender: response?.sender || 'professional',
        body: response?.body || body.trim(),
        createdAt: response?.createdAt || new Date().toISOString(),
      });
      setWorkOrders((current) => current.map((item) => (
        item.id === workOrder.id
          ? {
              ...item,
              messages: item.messages.some((m) => m.id === newMessage.id)
                ? item.messages
                : [...item.messages, newMessage],
            }
          : item
      )));
      return { mode: 'live', ok: true, message: newMessage };
    },
    [accessToken, professionalApi],
  );

  const submitWorkOrderCompletion = useCallback(
    async ({ workOrder, summary, partsUsed, evidence, onProgress }) => {
      if (!accessToken) {
        const result = submitWorkCompletionPreview(
          workOrder,
          { summary, partsUsed },
          evidence,
          new Date().toISOString(),
        );
        if (!result.ok) {
          return { mode: 'preview', ...result };
        }
        setWorkOrders((current) => current.map((item) => (
          item.id === result.workOrder.id ? result.workOrder : item
        )));
        return { mode: 'preview', ...result };
      }

      let evidenceFileId = evidence?.fileId || evidence?.id || null;
      if (!evidenceFileId && evidence?.uri) {
        const uploaded = await uploadFiles({
          files: [evidence],
          purpose: FILE_UPLOAD_PURPOSES.WORK_COMPLETION_EVIDENCE,
          extraFields: { workOrderId: workOrder.id },
          maxRetries: 1,
          onProgress,
        });
        evidenceFileId = uploaded.fileIds[0] || null;
      }

      const response = await professionalApi.workOrders.submitCompletion(workOrder.id, {
        summary,
        partsUsed,
        evidenceFileId,
        agreedTotal: workOrder.acceptedQuote?.total,
        expectedVersion: workOrder.version,
      });
      const updated = normalizeWorkOrder(response?.workOrder || response || {
        ...workOrder,
        status: 'AWAITING_REVIEW',
        completionSubmission: {
          summary: String(summary || '').trim(),
          partsUsed: String(partsUsed || '').trim(),
          evidence: { ...evidence, fileId: evidenceFileId },
          evidenceFileId,
          agreedTotal: workOrder.acceptedQuote?.total,
          submittedAt: new Date().toISOString(),
          revision: (workOrder.completionSubmission?.revision || 0) + 1,
          correctionRequest: null,
        },
      });
      setWorkOrders((current) => current.map((item) => (
        item.id === workOrder.id
          ? {
              ...item,
              ...updated,
              status: updated.status || 'AWAITING_REVIEW',
            }
          : item
      )));
      return { mode: 'live', ok: true, workOrder: updated };
    },
    [accessToken, professionalApi, uploadFiles],
  );

  const refreshSchedule = useCallback(
    async ({ signal } = {}) => {
      if (!accessToken) {
        setScheduleStatus('idle');
        return null;
      }

      setScheduleStatus('loading');
      setScheduleError('');
      try {
        const [scheduleResponse, availabilityResponse] = await Promise.all([
          professionalApi.schedule.getSchedule(undefined, { signal }),
          professionalApi.schedule.getAvailability({ signal }).catch(() => null),
        ]);
        const normalizedSchedule = normalizeScheduleResponse(scheduleResponse);
        if (availabilityResponse || normalizedSchedule.availability) {
          setAvailability(normalizeAvailability(availabilityResponse || normalizedSchedule.availability));
        }
        setScheduleEvents(normalizedSchedule.events);
        setScheduleStatus('loaded');
        return normalizedSchedule;
      } catch (error) {
        if (error?.name === 'AbortError') {
          throw error;
        }
        setScheduleStatus('error');
        setScheduleError(error?.message || 'Unable to load schedule.');
        throw error;
      }
    },
    [accessToken, professionalApi],
  );

  const saveAvailability = useCallback(
    async (draft) => {
      const normalized = {
        ...normalizeAvailability(draft),
        days: scheduleDays
          .filter((day) => draft.days.includes(day.id))
          .map((day) => day.id),
      };
      const localConflicts = findAvailabilityConflicts(normalized, scheduleEvents);
      if (localConflicts.length > 0) {
        return { mode: accessToken ? 'live' : 'preview', ok: false, conflicts: localConflicts };
      }

      if (!accessToken) {
        setAvailability(normalized);
        return { mode: 'preview', ok: true, availability: normalized };
      }

      setAvailabilityStatus('saving');
      setAvailabilityError('');
      try {
        const response = await professionalApi.schedule.saveAvailability({
          ...normalized,
          expectedVersion: availability.version,
        });
        const saved = normalizeAvailability(response || normalized);
        setAvailability(saved);
        setAvailabilityStatus('loaded');
        return { mode: 'live', ok: true, availability: saved };
      } catch (error) {
        setAvailabilityStatus('error');
        setAvailabilityError(error?.message || 'Unable to save availability.');
        const serverConflicts = Array.isArray(error?.raw?.conflicts)
          ? error.raw.conflicts.map(normalizeScheduleEvent)
          : [];
        if (error?.status === 409 && serverConflicts.length > 0) {
          return { mode: 'live', ok: false, conflicts: serverConflicts, error };
        }
        throw error;
      }
    },
    [accessToken, availability.version, professionalApi, scheduleEvents],
  );

  const refreshBookingDetail = useCallback(
    async (bookingId, { signal } = {}) => {
      if (!accessToken || !bookingId) {
        return null;
      }

      const response = await professionalApi.schedule.getBookingById(bookingId, { signal });
      const normalized = normalizeScheduleEvent(response);
      setScheduleEvents((current) => {
        const exists = current.some((item) => item.id === normalized.id);
        return exists
          ? current.map((item) => (item.id === normalized.id ? { ...item, ...normalized } : item))
          : [...current, normalized];
      });
      return normalized;
    },
    [accessToken, professionalApi],
  );

  const updateBookingStatus = useCallback(
    async ({ booking, status, reason }) => {
      if (status === 'confirmed') {
        if (!isWithinAvailability(booking, availability)) {
          return {
            ok: false,
            error: 'This visit is outside your saved availability. Update your hours before confirming.',
          };
        }

        if (hasScheduleConflict({
          day: booking.day,
          start: booking.start,
          end: booking.end,
          events: scheduleEvents,
          excludingEventId: booking.id,
        })) {
          return {
            ok: false,
            error: 'This visit conflicts with another booking or blocked time. Reschedule before confirming.',
          };
        }
      }

      if (!accessToken) {
        setScheduleEvents((current) => current.map((event) => (
          event.id === booking.id ? { ...event, status } : event
        )));
        return { mode: 'preview', ok: true, status };
      }

      let response;
      if (status === 'confirmed') {
        response = await professionalApi.schedule.confirmBooking(booking.id, {
          expectedVersion: booking.version,
        });
      } else if (status === 'declined') {
        response = await professionalApi.schedule.declineBooking(booking.id, {
          reason,
          expectedVersion: booking.version,
        });
      } else {
        response = await professionalApi.schedule.cancelBooking(booking.id, {
          reason,
          expectedVersion: booking.version,
        });
      }

      const updated = normalizeScheduleEvent(response || { ...booking, status });
      setScheduleEvents((current) => current.map((event) => (
        event.id === booking.id ? { ...event, ...updated, status: updated.status || status } : event
      )));
      return { mode: 'live', ok: true, status: updated.status || status };
    },
    [accessToken, availability, professionalApi, scheduleEvents],
  );

  const rescheduleBooking = useCallback(
    async ({ booking, startTime }) => {
      const startMinutes = timeToMinutes(startTime);
      if (startMinutes === null) {
        return { ok: false, error: 'Select an available time first.' };
      }
      const endTime = minutesToTime(startMinutes + booking.durationMinutes);
      if (hasScheduleConflict({
        day: booking.day,
        start: startTime,
        end: endTime,
        events: scheduleEvents,
        excludingEventId: booking.id,
      })) {
        return { ok: false, error: 'That time is no longer available. Choose another slot.' };
      }

      if (!accessToken) {
        setScheduleEvents((current) => current.map((event) => (
          event.id === booking.id
            ? { ...event, start: startTime, end: endTime }
            : event
        )));
        return { mode: 'preview', ok: true, start: startTime, end: endTime };
      }

      try {
        const response = await professionalApi.schedule.rescheduleBooking(booking.id, {
          day: booking.day,
          date: booking.date,
          start: startTime,
          end: endTime,
          expectedVersion: booking.version,
        });
        const updated = normalizeScheduleEvent(response || {
          ...booking,
          start: startTime,
          end: endTime,
        });
        setScheduleEvents((current) => current.map((event) => (
          event.id === booking.id ? { ...event, ...updated } : event
        )));
        return { mode: 'live', ok: true, start: updated.start, end: updated.end };
      } catch (error) {
        if (error?.status === 409) {
          refreshSchedule().catch(() => {});
        }
        throw error;
      }
    },
    [accessToken, professionalApi, refreshSchedule, scheduleEvents],
  );

  const refreshHistory = useCallback(
    async ({ page = 0, size = 20, append = false, signal } = {}) => {
      if (!accessToken) {
        setHistoryStatus('idle');
        return null;
      }

      setHistoryStatus(append ? 'loading_more' : 'loading');
      setHistoryError('');
      try {
        const [jobsResponse, earningsResponse] = await Promise.all([
          professionalApi.history.listCompletedJobs({ page, size }, { signal }),
          page === 0
            ? professionalApi.history.getEarningsSummary(undefined, { signal }).catch(() => null)
            : Promise.resolve(null),
        ]);
        const normalizedPage = normalizeHistoryPageResponse(jobsResponse);
        let mergedJobs = normalizedPage.jobs;
        if (append) {
          setCompletedJobs((current) => {
            const seen = new Set(current.map((item) => item.id));
            mergedJobs = [...current, ...normalizedPage.jobs.filter((item) => !seen.has(item.id))];
            return mergedJobs;
          });
        } else {
          setCompletedJobs(normalizedPage.jobs);
        }

        if (earningsResponse) {
          setEarningsData(normalizeEarningsSummaryResponse(earningsResponse, mergedJobs));
        } else if (page === 0) {
          setEarningsData(normalizeEarningsSummaryResponse(null, mergedJobs));
        }

        setHistoryPage(normalizedPage.page);
        setHistoryHasMore(normalizedPage.hasMore);
        setHistoryStatus('loaded');
        return normalizedPage;
      } catch (error) {
        if (error?.name === 'AbortError') {
          throw error;
        }
        setHistoryStatus('error');
        setHistoryError(error?.message || 'Unable to load completed job history.');
        throw error;
      }
    },
    [accessToken, professionalApi],
  );

  const refreshCareer = useCallback(
    async ({ signal } = {}) => {
      if (!accessToken) {
        setCareerStatus('idle');
        return null;
      }

      setCareerStatus('loading');
      setCareerError('');
      try {
        const [vacanciesResponse, matchResult, applicationsResponse] = await Promise.all([
          professionalApi.career.listVacancies({ page: 0, size: 20 }, { signal }),
          withRecommendationFallback(
            () => professionalApi.career.listVacancyMatches({ page: 0, size: 20 }, { signal }),
          ),
          professionalApi.career.listApplications({ page: 0, size: 50 }, { signal }).catch(() => null),
        ]);

        const rawVacancies = Array.isArray(vacanciesResponse)
          ? vacanciesResponse
          : Array.isArray(vacanciesResponse?.items)
            ? vacanciesResponse.items
            : [];
        const normalizedVacancies = rawVacancies
          .filter((item) => item && typeof item.id === 'string' && item.id.trim())
          .map(normalizeVacancy);

        setVacancies(normalizedVacancies);
        setRecommendationsAvailable(!matchResult.unavailable);

        if (!matchResult.unavailable) {
          const matchComparisons = {};
          const matchedIds = [];
          for (const entry of matchResult.items) {
            const vacancyObj = normalizeVacancy(entry?.vacancy || entry);
            if (!vacancyObj.id) continue;
            matchedIds.push(vacancyObj.id);
            if (entry?.comparison) {
              matchComparisons[vacancyObj.id] = normalizeSkillComparison(entry.comparison, vacancyObj);
            }
          }
          setMatchedVacancyIds(matchedIds);
          if (Object.keys(matchComparisons).length > 0) {
            setVacancyComparisons((current) => ({ ...current, ...matchComparisons }));
          }
        } else {
          setMatchedVacancyIds(null);
        }

        if (applicationsResponse) {
          const rawApps = Array.isArray(applicationsResponse)
            ? applicationsResponse
            : Array.isArray(applicationsResponse?.items)
              ? applicationsResponse.items
              : [];
          setApplications(rawApps.map(normalizeVacancyApplication));
        }

        setCareerStatus('loaded');
        return { vacancies: normalizedVacancies, unavailable: matchResult.unavailable };
      } catch (error) {
        if (error?.name === 'AbortError') {
          throw error;
        }
        setCareerStatus('error');
        setCareerError(error?.message || 'Unable to load career opportunities.');
        throw error;
      }
    },
    [accessToken, professionalApi],
  );

  const refreshVacancyDetail = useCallback(
    async (vacancyId, { signal } = {}) => {
      if (!accessToken || !vacancyId) {
        return null;
      }

      const [vacancyResponse, gapResult] = await Promise.all([
        professionalApi.career.getVacancy(vacancyId, { signal }),
        withRecommendationFallback(
          () => professionalApi.career.getVacancySkillGaps(vacancyId, { signal }),
        ),
      ]);

      const normalizedVacancy = normalizeVacancy(vacancyResponse);
      if (normalizedVacancy.id) {
        setVacancies((current) => {
          const exists = current.some((item) => item.id === normalizedVacancy.id);
          return exists
            ? current.map((item) => (item.id === normalizedVacancy.id ? { ...item, ...normalizedVacancy } : item))
            : [...current, normalizedVacancy];
        });
      }

      setRecommendationsAvailable(!gapResult.unavailable);
      if (!gapResult.unavailable && gapResult.data) {
        const normalizedComparison = normalizeSkillComparison(gapResult.data, normalizedVacancy);
        setVacancyComparisons((current) => ({
          ...current,
          [vacancyId]: normalizedComparison,
        }));
      }

      return { vacancy: normalizedVacancy, comparisonUnavailable: gapResult.unavailable };
    },
    [accessToken, professionalApi],
  );

  const refreshVacancyTraining = useCallback(
    async (vacancyId, { signal } = {}) => {
      if (!accessToken || !vacancyId) {
        return null;
      }

      const [trainingResult, catalogueResponse] = await Promise.all([
        withRecommendationFallback(async () => {
          const response = await professionalApi.career.listTrainingRecommendations(
            vacancyId,
            { page: 0, size: 20 },
            { signal },
          );
          if (response?.resources?.items) {
            return { items: response.resources.items, dataStatus: response.dataStatus };
          }
          return response;
        }),
        professionalApi.career.listTrainingCatalogue({ page: 0, size: 20 }, { signal }).catch(() => null),
      ]);

      setRecommendationsAvailable(!trainingResult.unavailable);
      const normalizedResources = trainingResult.items.map(normalizeTrainingResource);
      setTrainingByVacancy((current) => ({
        ...current,
        [vacancyId]: {
          unavailable: trainingResult.unavailable,
          dataStatus: trainingResult.data?.dataStatus || 'AVAILABLE',
          resources: normalizedResources,
        },
      }));

      if (catalogueResponse) {
        const rawCatalogue = Array.isArray(catalogueResponse)
          ? catalogueResponse
          : Array.isArray(catalogueResponse?.items)
            ? catalogueResponse.items
            : [];
        setTrainingCatalogue(rawCatalogue.map(normalizeTrainingResource));
      }

      return { unavailable: trainingResult.unavailable, resources: normalizedResources };
    },
    [accessToken, professionalApi],
  );

  const submitVacancyApplication = useCallback(
    async ({ vacancy, motivation }) => {
      if (!accessToken) {
        const preview = createVacancyApplicationPreview(
          vacancy,
          profile,
          { motivation },
          {
            id: `APP-${Date.now()}`,
            createdAt: new Date().toISOString(),
          },
        );
        if (!preview.ok) {
          return { mode: 'preview', ...preview };
        }
        setApplications((current) => [...current, preview.application]);
        return { mode: 'preview', ok: true, application: preview.application };
      }

      const trimmed = typeof motivation === 'string' ? motivation.trim() : '';
      if (!vacancy || vacancy.mandatoryQualificationStatus !== 'MEETS') {
        return {
          mode: 'live',
          ok: false,
          errors: { eligibility: 'Eligibility is not confirmed for this vacancy.' },
        };
      }
      if (trimmed.length < 10 || trimmed.length > 1000) {
        return {
          mode: 'live',
          ok: false,
          errors: {
            motivation: trimmed.length < 10
              ? 'Add at least 10 characters about your experience.'
              : 'Keep the experience summary to 1,000 characters or fewer.',
          },
        };
      }

      const response = await professionalApi.career.applyToVacancy(vacancy.id, {
        motivation: trimmed,
      });
      const normalized = normalizeVacancyApplication({
        ...(response && typeof response === 'object' ? response : {}),
        id: response?.id || `APP-${Date.now()}`,
        vacancyId: vacancy.id,
        vacancyTitle: vacancy.title,
        professionalName: profile.fullName,
        motivation: trimmed,
        status: response?.status || 'SUBMITTED',
        createdAt: response?.createdAt || new Date().toISOString(),
      });
      setApplications((current) => [...current, normalized]);
      return { mode: 'live', ok: true, application: normalized };
    },
    [accessToken, professionalApi, profile],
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
      canonicalSkills,
      portfolioStatus,
      portfolioError,
      refreshPortfolio,
      saveSkillsAndPortfolio,
      verification,
      setVerification,
      verificationStatus,
      verificationError,
      verificationUploadProgress,
      refreshVerificationStatus,
      submitVerification,
      serviceRequests,
      setServiceRequests,
      requestsStatus,
      requestsError,
      refreshServiceRequests,
      refreshServiceRequestDetail,
      submitQuoteForRequest,
      availability,
      setAvailability,
      availabilityStatus,
      availabilityError,
      saveAvailability,
      scheduleEvents,
      setScheduleEvents,
      scheduleStatus,
      scheduleError,
      refreshSchedule,
      refreshBookingDetail,
      updateBookingStatus,
      rescheduleBooking,
      completedJobs,
      earningsData,
      historyStatus,
      historyError,
      historyPage,
      historyHasMore,
      refreshHistory,
      vacancies,
      matchedVacancyIds,
      careerStatus,
      careerError,
      recommendationsAvailable,
      setRecommendationsAvailable,
      vacancyComparisons,
      trainingByVacancy,
      trainingCatalogue,
      refreshCareer,
      refreshVacancyDetail,
      refreshVacancyTraining,
      submitVacancyApplication,
      supportTickets,
      setSupportTickets,
      articleFeedback,
      setArticleFeedback,
      workOrders,
      setWorkOrders,
      workOrdersStatus,
      workOrdersError,
      refreshWorkOrders,
      refreshWorkOrderDetail,
      startWorkOrder,
      refreshWorkOrderMessages,
      sendWorkOrderMessage,
      submitWorkOrderCompletion,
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
      canonicalSkills,
      portfolioStatus,
      portfolioError,
      refreshPortfolio,
      saveSkillsAndPortfolio,
      verification,
      verificationStatus,
      verificationError,
      verificationUploadProgress,
      refreshVerificationStatus,
      submitVerification,
      serviceRequests,
      requestsStatus,
      requestsError,
      refreshServiceRequests,
      refreshServiceRequestDetail,
      submitQuoteForRequest,
      availability,
      availabilityStatus,
      availabilityError,
      saveAvailability,
      scheduleEvents,
      scheduleStatus,
      scheduleError,
      refreshSchedule,
      refreshBookingDetail,
      updateBookingStatus,
      rescheduleBooking,
      completedJobs,
      earningsData,
      historyStatus,
      historyError,
      historyPage,
      historyHasMore,
      refreshHistory,
      vacancies,
      matchedVacancyIds,
      careerStatus,
      careerError,
      recommendationsAvailable,
      setRecommendationsAvailable,
      vacancyComparisons,
      trainingByVacancy,
      trainingCatalogue,
      refreshCareer,
      refreshVacancyDetail,
      refreshVacancyTraining,
      submitVacancyApplication,
      supportTickets,
      articleFeedback,
      workOrders,
      workOrdersStatus,
      workOrdersError,
      refreshWorkOrders,
      refreshWorkOrderDetail,
      startWorkOrder,
      refreshWorkOrderMessages,
      sendWorkOrderMessage,
      submitWorkOrderCompletion,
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
