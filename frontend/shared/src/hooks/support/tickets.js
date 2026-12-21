import { ticketSubmission } from '../../api/support/tickets.js';

// Expo and Vite use different React versions. Bind hooks to the app's renderer.
export function ticketHooks({ useEffect, useMemo, useRef, useState }) {
  function useResource(api, method, argument, revision) {
    const [result, setResult] = useState(null);
    const key = JSON.stringify([method, argument, revision]);
    useEffect(() => {
      if (!method) return;
      const controller = new AbortController();
      const { signal } = controller;
      const load = method === 'categories' ? api.categories(signal) : api[method](argument, signal);
      load.then(data => {
        if (!signal.aborted) setResult({ api, key, data });
      }).catch(error => {
        if (!signal.aborted) setResult({ api, key, error });
      });
      return () => controller.abort();
    }, [api, key]);
    if (!method) return {};
    return result?.api === api && result.key === key ? result : { loading: true };
  }

  function useTickets(api, query, ticketId) {
    const [revision, setRevision] = useState(0);
    const [saving, setSaving] = useState(false);
    const pending = useRef(false);
    const submit = useMemo(() => ticketSubmission(api), [api]);
    const categories = useResource(api, 'categories', null, revision);
    const list = useResource(api, query && !ticketId ? 'list' : null, query, revision);
    const detail = useResource(api, ticketId ? 'detail' : null, ticketId, revision);

    function refresh() {
      setRevision(current => current + 1);
    }

    async function save(operation, onSuccess, onError) {
      if (pending.current) return;
      pending.current = true;
      setSaving(true);
      try {
        const result = await operation();
        refresh();
        onSuccess(result);
      } catch (error) {
        const refreshNeeded = ['STALE_TICKET', 'ASSIGNMENT_CONFLICT'].includes(error.code)
          || [401, 404].includes(error.status);
        if (refreshNeeded) refresh();
        onError(error, refreshNeeded);
      } finally {
        pending.current = false;
        setSaving(false);
      }
    }

    return { categories, list, detail, refresh, saving, save, submit };
  }
  return { useTickets };
}
