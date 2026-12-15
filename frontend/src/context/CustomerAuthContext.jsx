import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform } from 'react-native';
import {
  createApiClient,
  resolveApiBaseUrl,
} from '../../shared/src/apiClient';
import { createRealtimeClient } from '../../shared/src/realtimeClient';
import { uploadProtectedFiles } from '../../shared/src/fileUpload';

export const CustomerAuthContext = createContext(null);

export function CustomerAuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [suspensionRef, setSuspensionRef] = useState(null);
  const [realtimeStatus, setRealtimeStatus] = useState('disconnected');

  const tokenRef = useRef(token);
  tokenRef.current = token;

  const baseUrl = useMemo(
    () =>
      resolveApiBaseUrl({
        envBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL,
        platform: Platform.OS === 'web' ? 'web' : 'android',
      }),
    []
  );

  const handleUnauthorized = useCallback(() => {
    if (tokenRef.current) {
      tokenRef.current = null;
      setToken(null);
      setCustomer(null);
      setSessionExpired(true);
    }
  }, []);

  const api = useMemo(
    () =>
      createApiClient({
        baseUrl,
        getToken: () => tokenRef.current,
        onUnauthorized: handleUnauthorized,
      }),
    [baseUrl, handleUnauthorized]
  );

  const realtime = useMemo(
    () =>
      createRealtimeClient({
        apiBaseUrl: baseUrl,
        getToken: () => tokenRef.current,
      }),
    [baseUrl]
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
      tokenRef.current = accessToken || null;
      setToken(accessToken || null);
      setCustomer(profile || null);
      setSessionExpired(false);
      setSuspensionRef(null);
      if (accessToken) {
        realtime.connect();
      }
    },
    [realtime]
  );

  const signOut = useCallback(() => {
    tokenRef.current = null;
    setToken(null);
    setCustomer(null);
    setSessionExpired(false);
    realtime.disconnect();
  }, [realtime]);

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
