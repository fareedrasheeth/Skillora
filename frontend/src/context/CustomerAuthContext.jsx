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
  const [tokenStore] = useState(() => createTokenStore(null));
  const [token, setToken] = useState(null);
  const [customer, setCustomer] = useState(null);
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
      setCustomer(null);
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

  const establishSession = useCallback(
    ({ accessToken, profile }) => {
      const resolved = accessToken || null;
      tokenStore.set(resolved);
      setToken(resolved);
      setCustomer(profile || null);
      setSessionExpired(false);
      setSuspensionRef(null);
      if (resolved) {
        realtime.connect();
      }
    },
    [realtime, tokenStore]
  );

  const signOut = useCallback(() => {
    tokenStore.set(null);
    setToken(null);
    setCustomer(null);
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
      realtime,
      realtimeStatus,
      uploadFiles,
      baseUrl,
      token,
      customer,
      isAuthenticated: Boolean(token),
      sessionExpired,
      suspensionRef,
      establishSession,
      setCustomer,
      signOut,
      recordSuspension,
    }),
    [
      api,
      realtime,
      realtimeStatus,
      uploadFiles,
      baseUrl,
      token,
      customer,
      sessionExpired,
      suspensionRef,
      establishSession,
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
