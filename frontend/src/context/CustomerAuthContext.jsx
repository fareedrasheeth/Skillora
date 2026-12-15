import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import {
  createApiClient,
  resolveApiBaseUrl,
} from '../../shared/src/apiClient';
import { createRealtimeClient } from '../../shared/src/realtimeClient';
import { uploadProtectedFiles } from '../../shared/src/fileUpload';
import {
  CUSTOMER_ROLES,
  DEFAULT_CUSTOMER_PROFILE,
  DEFAULT_SAVED_ADDRESSES,
  createCustomerAuthApi,
  extractAreaFromAddress,
} from '../../shared/src/customerAuth';

export const CustomerAuthContext = createContext(null);

function createTokenStore(initialToken = null) {
  let currentToken = initialToken;
  return {
    get: () => currentToken,
    set: (nextToken) => {
      currentToken = nextToken || null;
    },
  };
}

export function CustomerAuthProvider({ children }) {
  const [tokenStore] = useState(() => createTokenStore('preview-customer-jwt'));
  const [token, setToken] = useState('preview-customer-jwt');
  const [customer, setCustomer] = useState(() => ({ ...DEFAULT_CUSTOMER_PROFILE }));
  const [pendingRegistration, setPendingRegistration] = useState(null);
  const [addresses, setAddresses] = useState(() =>
    DEFAULT_SAVED_ADDRESSES.map((addr) => ({ ...addr }))
  );
  const [sessionExpired, setSessionExpired] = useState(false);
  const [suspensionRef, setSuspensionRef] = useState(null);
  const [realtimeStatus, setRealtimeStatus] = useState('disconnected');

  const baseUrl = useMemo(
    () =>
      resolveApiBaseUrl({
        envBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL,
        platform: Platform.OS,
        isPhysicalDevice: Boolean(Device.isDevice),
        expoHostUri:
          Constants.expoConfig?.hostUri ||
          Constants.manifest2?.extra?.expoGo?.debuggerHost ||
          null,
      }),
    []
  );

  const handleUnauthorized = useCallback(() => {
    if (tokenStore.get()) {
      tokenStore.set(null);
      setToken(null);
      setSessionExpired(true);
    }
  }, [tokenStore]);

  const api = useMemo(
    () =>
      createApiClient({
        baseUrl,
        getToken: tokenStore.get,
        onUnauthorized: handleUnauthorized,
      }),
    [baseUrl, tokenStore, handleUnauthorized]
  );

  const authApi = useMemo(() => createCustomerAuthApi(api), [api]);

  const realtime = useMemo(
    () =>
      createRealtimeClient({
        apiBaseUrl: baseUrl,
        getToken: tokenStore.get,
      }),
    [baseUrl, tokenStore]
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

  const activeAddress = useMemo(
    () => addresses.find((addr) => addr.isDefault) || addresses[0] || null,
    [addresses]
  );

  const establishSession = useCallback(
    ({ accessToken, profile, isPreview = false }) => {
      const resolved = accessToken || null;
      tokenStore.set(resolved);
      setToken(resolved);
      if (profile) {
        setCustomer((prev) => ({
          ...DEFAULT_CUSTOMER_PROFILE,
          ...prev,
          ...profile,
        }));
      }
      setSessionExpired(false);
      setSuspensionRef(null);
      if (resolved && !isPreview) {
        realtime.connect();
      }
    },
    [realtime, tokenStore]
  );

  const signIn = useCallback(
    async ({ email, password }) => {
      const cleanEmail = email.trim().toLowerCase();
      try {
        const res = await authApi.login({ email: cleanEmail, password });
        establishSession({
          accessToken: res?.token || res?.accessToken || 'jwt-session',
          profile: res?.customer || res?.profile || { email: cleanEmail },
        });
        return { mode: 'live', data: res };
      } catch (err) {
        if (err?.code === 'ACCOUNT_SUSPENDED' || err?.status === 423) {
          const ref = err?.raw?.suspensionReference || 'SP-104';
          setSuspensionRef(ref);
          throw err;
        }
        if (err?.status === 0) {
          establishSession({
            accessToken: `preview-jwt-${Date.now()}`,
            profile: {
              ...DEFAULT_CUSTOMER_PROFILE,
              fullName:
                customer?.email === cleanEmail && customer?.fullName
                  ? customer.fullName
                  : DEFAULT_CUSTOMER_PROFILE.fullName,
              email: cleanEmail,
            },
            isPreview: true,
          });
          return { mode: 'preview' };
        }
        throw err;
      }
    },
    [authApi, customer, establishSession]
  );

  const registerAccount = useCallback(
    async ({ fullName, email, phone, password, role = CUSTOMER_ROLES.CUSTOMER }) => {
      const draft = {
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        role,
      };
      try {
        const res = await authApi.register({ ...draft, password });
        setPendingRegistration(draft);
        return { mode: 'live', data: res };
      } catch (err) {
        if (err?.status === 0) {
          setPendingRegistration(draft);
          return { mode: 'preview' };
        }
        throw err;
      }
    },
    [authApi]
  );

  const verifyEmailCode = useCallback(
    async ({ email, code }) => {
      const cleanEmail = (email || pendingRegistration?.email || '').trim().toLowerCase();
      const profileDraft = pendingRegistration || {
        fullName: DEFAULT_CUSTOMER_PROFILE.fullName,
        email: cleanEmail,
        phone: DEFAULT_CUSTOMER_PROFILE.phone,
        role: CUSTOMER_ROLES.CUSTOMER,
      };
      try {
        const res = await authApi.verifyEmail({ email: cleanEmail, code });
        establishSession({
          accessToken: res?.token || res?.accessToken || 'jwt-verified',
          profile: res?.customer || res?.profile || profileDraft,
        });
        setPendingRegistration(null);
        return { mode: 'live', data: res };
      } catch (err) {
        if (err?.status === 0) {
          establishSession({
            accessToken: `preview-jwt-${Date.now()}`,
            profile: profileDraft,
            isPreview: true,
          });
          setPendingRegistration(null);
          return { mode: 'preview' };
        }
        throw err;
      }
    },
    [authApi, establishSession, pendingRegistration]
  );

  const requestPasswordReset = useCallback(
    async ({ email }) => {
      try {
        await authApi.requestPasswordReset({ email });
        return { mode: 'live' };
      } catch (err) {
        if (err?.status === 0) {
          return { mode: 'preview' };
        }
        throw err;
      }
    },
    [authApi]
  );

  const updatePersonalDetails = useCallback(
    async ({ fullName, phone, email }) => {
      const updates = {
        fullName: fullName.trim(),
        ...(phone !== undefined ? { phone: phone.trim() } : {}),
        ...(email !== undefined ? { email: email.trim().toLowerCase() } : {}),
      };
      try {
        const res = await authApi.updateProfile(updates);
        setCustomer((prev) => ({ ...prev, ...updates, ...(res || {}) }));
        return { mode: 'live' };
      } catch (err) {
        if (err?.status === 0) {
          setCustomer((prev) => ({ ...prev, ...updates }));
          return { mode: 'preview' };
        }
        throw err;
      }
    },
    [authApi]
  );

  const upsertSavedAddress = useCallback(
    async ({ id, label, streetAndArea, makeDefault = true }) => {
      const cleanStreet = streetAndArea.trim();
      const cleanLabel = (label || 'Home').trim();
      const entry = {
        id: id || `local-addr-${Date.now()}`,
        label: cleanLabel,
        streetAndArea: cleanStreet,
        area: extractAreaFromAddress(cleanStreet),
        isDefault: Boolean(makeDefault),
      };

      const applyLocal = (savedEntry) => {
        setAddresses((prev) => {
          const exists = prev.some((item) => item.id === savedEntry.id);
          const next = exists
            ? prev.map((item) => (item.id === savedEntry.id ? savedEntry : item))
            : [...prev, savedEntry];
          if (!savedEntry.isDefault) {
            return next;
          }
          return next.map((item) => ({
            ...item,
            isDefault: item.id === savedEntry.id,
          }));
        });
      };

      try {
        const res = await authApi.saveAddress(entry);
        applyLocal({ ...entry, ...(res || {}) });
        return { mode: 'live' };
      } catch (err) {
        if (err?.status === 0) {
          applyLocal(entry);
          return { mode: 'preview' };
        }
        throw err;
      }
    },
    [authApi]
  );

  const selectDefaultAddress = useCallback((addressId) => {
    setAddresses((prev) =>
      prev.map((addr) => ({
        ...addr,
        isDefault: addr.id === addressId,
      }))
    );
  }, []);

  const removeSavedAddress = useCallback(
    async (addressId) => {
      try {
        if (!String(addressId).startsWith('local-')) {
          await authApi.deleteAddress(addressId);
        }
      } catch (err) {
        if (err?.status !== 0) {
          throw err;
        }
      }
      setAddresses((prev) => {
        const filtered = prev.filter((item) => item.id !== addressId);
        if (filtered.length > 0 && !filtered.some((item) => item.isDefault)) {
          filtered[0] = { ...filtered[0], isDefault: true };
        }
        return filtered;
      });
    },
    [authApi]
  );

  const updatePreferences = useCallback(
    async ({ notificationChannel, preferredLanguage }) => {
      const updates = {
        ...(notificationChannel ? { notificationChannel } : {}),
        ...(preferredLanguage ? { preferredLanguage } : {}),
      };
      try {
        await authApi.updateProfile(updates);
      } catch (err) {
        if (err?.status !== 0) {
          throw err;
        }
      }
      setCustomer((prev) => ({ ...prev, ...updates }));
    },
    [authApi]
  );

  const signOut = useCallback(() => {
    tokenStore.set(null);
    setToken(null);
    setSessionExpired(false);
    realtime.disconnect();
  }, [realtime, tokenStore]);

  const recordSuspension = useCallback((reference) => {
    setSuspensionRef(reference || 'SUSPENDED');
  }, []);

  const uploadFiles = useCallback(
    (options) => uploadProtectedFiles(api, options),
    [api]
  );

  const value = useMemo(
    () => ({
      api,
      authApi,
      realtime,
      realtimeStatus,
      uploadFiles,
      baseUrl,
      token,
      customer,
      pendingRegistration,
      addresses,
      activeAddress,
      isAuthenticated: Boolean(token),
      sessionExpired,
      suspensionRef,
      establishSession,
      setCustomer,
      signIn,
      registerAccount,
      verifyEmailCode,
      requestPasswordReset,
      updatePersonalDetails,
      upsertSavedAddress,
      selectDefaultAddress,
      removeSavedAddress,
      updatePreferences,
      signOut,
      recordSuspension,
    }),
    [
      api,
      authApi,
      realtime,
      realtimeStatus,
      uploadFiles,
      baseUrl,
      token,
      customer,
      pendingRegistration,
      addresses,
      activeAddress,
      sessionExpired,
      suspensionRef,
      establishSession,
      signIn,
      registerAccount,
      verifyEmailCode,
      requestPasswordReset,
      updatePersonalDetails,
      upsertSavedAddress,
      selectDefaultAddress,
      removeSavedAddress,
      updatePreferences,
      signOut,
      recordSuspension,
    ]
  );

  return (
    <CustomerAuthContext.Provider value={value}>
      {children}
    </CustomerAuthContext.Provider>
  );
}
