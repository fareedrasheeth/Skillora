import { useEffect, useState } from 'react';

export function useApiConnection(apiClient) {
  const [attempt, setAttempt] = useState(0);
  const [connection, setConnection] = useState({
    status: 'checking',
    error: null,
    checkedAt: null,
  });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    apiClient.get('health', { signal: controller.signal })
      .then((result) => {
        if (result?.status !== 'UP') {
          throw new Error('The API health check returned an unexpected response.');
        }

        if (active) {
          setConnection({ status: 'connected', error: null, checkedAt: new Date() });
        }
      })
      .catch((error) => {
        if (!active || controller.signal.aborted) {
          return;
        }

        setConnection({
          status: 'disconnected',
          error: error instanceof Error ? error.message : 'The API connection failed.',
          checkedAt: new Date(),
        });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [apiClient, attempt]);

  return {
    ...connection,
    retry: () => {
      setConnection({ status: 'checking', error: null, checkedAt: null });
      setAttempt((current) => current + 1);
    },
  };
}
