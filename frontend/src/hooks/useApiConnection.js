import { useCallback, useEffect, useState } from 'react';
import { useCustomerAuth } from '@/hooks/useCustomerAuth';

export function useApiConnection({ checkOnMount = false } = {}) {
  const { api, baseUrl } = useCustomerAuth();
  const [status, setStatus] = useState('idle'); // 'idle' | 'checking' | 'up' | 'down'
  const [lastCheckedAt, setLastCheckedAt] = useState(null);
  const [error, setError] = useState(null);

  const checkConnection = useCallback(async () => {
    setStatus('checking');
    setError(null);
    try {
      const result = await api.checkHealth();
      const isUp = !result || result.status === 'UP';
      setStatus(isUp ? 'up' : 'down');
      setLastCheckedAt(new Date().toISOString());
      return isUp;
    } catch (err) {
      setStatus('down');
      setError(err);
      setLastCheckedAt(new Date().toISOString());
      return false;
    }
  }, [api]);

  useEffect(() => {
    if (checkOnMount) {
      checkConnection();
    }
  }, [checkOnMount, checkConnection]);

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
