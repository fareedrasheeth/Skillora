import { useCallback, useEffect, useState } from 'react';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';

export function useApiConnection({ checkOnMount = false } = {}) {
  const { api, baseUrl } = useCustomerAuth();
  const [status, setStatus] = useState(() => (checkOnMount ? 'checking' : 'idle'));
  const [lastCheckedAt, setLastCheckedAt] = useState(null);
  const [error, setError] = useState(null);

  const runHealthProbe = useCallback(async () => {
    try {
      const result = await api.checkHealth();
      const isUp = !result || result.status === 'UP';
      setStatus(isUp ? 'up' : 'down');
      setError(null);
      setLastCheckedAt(new Date().toISOString());
      return isUp;
    } catch (err) {
      setStatus('down');
      setError(err);
      setLastCheckedAt(new Date().toISOString());
      return false;
    }
  }, [api]);

  const checkConnection = useCallback(async () => {
    setStatus('checking');
    setError(null);
    return runHealthProbe();
  }, [runHealthProbe]);

  useEffect(() => {
    if (!checkOnMount) {
      return undefined;
    }
    let active = true;
    api
      .checkHealth()
      .then((result) => {
        if (!active) {
          return;
        }
        const isUp = !result || result.status === 'UP';
        setStatus(isUp ? 'up' : 'down');
        setError(null);
        setLastCheckedAt(new Date().toISOString());
      })
      .catch((err) => {
        if (!active) {
          return;
        }
        setStatus('down');
        setError(err);
        setLastCheckedAt(new Date().toISOString());
      });
    return () => {
      active = false;
    };
  }, [checkOnMount, api]);

  return {
    baseUrl,
    status,
    isUp: status === 'up',
    isChecking: status === 'checking',
    lastCheckedAt,
    error,
    retry: checkConnection,
  };
}
