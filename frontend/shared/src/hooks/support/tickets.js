import { messagePage, messageSubmission, ticketSubmission } from '../../api/support/tickets.js';
import { label } from '../../contracts/support/tickets.js';

// Expo and Vite use different React versions. Bind hooks to the app's renderer.
export function ticketHooks({ useEffect, useMemo, useRef, useState }) {
  function useResource(api, method, argument, revision) {
    const [result, setResult] = useState(null);
    const key = JSON.stringify([method, argument]);
    useEffect(() => {
      if (!method) {
        setResult(null);
        return;
      }
      const controller = new AbortController();
      const { signal } = controller;
      const load = method === 'categories' ? api.categories(signal) : api[method](argument, signal);
      load.then(data => {
        if (!signal.aborted) setResult({ api, key, data });
      }).catch(error => {
        if (signal.aborted) return;
        // Keep an open draft during a temporary network outage. Drop it on an access failure.
        setResult(current => method === 'detail' && error.status === 0 && current?.api === api && current.key === key
          ? { ...current, error } : { api, key, error });
      });
      return () => controller.abort();
    }, [api, key, revision]);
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

    const refresh = useMemo(() => () => setRevision(current => current + 1), []);

    async function save(operation, onSuccess, onError) {
      if (pending.current) return;
      pending.current = true;
      setSaving(true);
      try {
        const result = await operation();
        refresh();
        onSuccess(result);
      } catch (error) {
        const refreshNeeded = ['STALE_TICKET', 'ASSIGNMENT_CONFLICT', 'FEEDBACK_EXISTS', 'TICKET_NOT_ELIGIBLE'].includes(error.code)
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

  // Mount one thread per ticket so switching tickets also discards its private draft.
  function useConversation(api, ticket, refresh) {
    const { id } = ticket;
    const [page, setPage] = useState(null);
    const [body, setBody] = useState('');
    const [file, setFile] = useState(null);
    const [requestInfo, setRequestInfo] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const pending = useRef(false);
    const submit = useMemo(() => messageSubmission(api, id), [api, id]);
    const reader = useMemo(() => ({
      async thread(selected, signal) {
        const [summary, history] = await Promise.all([
          api.conversation(id, signal), messagePage(api, id, selected, signal),
        ]);
        return { ...history, unread: summary.unreadCount };
      },
    }), [api, id]);
    const result = useResource(reader, 'thread', page, ticket);
    const history = result.data;
    const last = history?.items.at(-1);
    const requestAdditionalInfo = requestInfo && ticket.status === 'IN_PROGRESS';

    useEffect(() => {
      const stop = api.watch(id, refresh);
      // Recover missed events and access changes even if the socket is unavailable.
      const timer = setInterval(refresh, 30000);
      return () => { clearInterval(timer); stop(); };
    }, [api, id, refresh]);

    async function run(action) {
      if (pending.current) return;
      pending.current = true;
      setBusy(true);
      setError('');
      try {
        await action();
        refresh();
      } catch (failure) {
        setError(failure.message);
        if ([401, 403, 404, 409].includes(failure.status)) refresh();
      } finally {
        pending.current = false;
        setBusy(false);
      }
    }

    return {
      history, busy, error: result.error?.message || error, loading: result.loading,
      body, setBody, file, setFile, requestAdditionalInfo, setRequestInfo,
      canSend: !!history && !busy && (!!body.trim() || (!!file && !requestAdditionalInfo)),
      previous: history?.page > 0 ? () => setPage(history.page - 1) : null,
      latest: page !== null ? () => setPage(null) : null,
      next: history && (history.page + 1) * history.size < history.totalItems
        ? () => setPage(history.page + 1) : null,
      markRead: history?.unread && last ? () => run(() => api.markRead(id, last.id)) : null,
      send: () => run(async () => {
        await submit({ body, file, requestAdditionalInfo });
        setBody('');
        setFile(null);
        setRequestInfo(false);
        setPage(null);
      }),
    };
  }

  // Keep the newest referral available for resume checks while browsing older pages.
  function useReferrals(api, ticket) {
    const [page, setPage] = useState(0);
    const first = useResource(api, 'referrals', { id: ticket.id, page: 0 }, ticket);
    const older = useResource(api, page > 0 ? 'referrals' : null, { id: ticket.id, page }, ticket);
    const current = page === 0 ? first : older;
    const data = current.data;
    return {
      items: first.error ? [] : data?.items ?? [], latest: first.data?.items[0],
      canRefer: first.data?.canRefer && ticket.status === 'IN_PROGRESS',
      appealReference: first.data?.appealReference,
      error: first.error || current.error, loading: current.loading,
      previous: page > 0 ? () => setPage(page - 1) : null,
      next: data && (page + 1) * data.size < data.totalItems ? () => setPage(page + 1) : null,
      reset: () => setPage(0),
    };
  }

  function useNotifications(api) {
    const [page, setPage] = useState(0);
    const [revision, setRevision] = useState(0);
    const [error, setError] = useState('');
    const result = useResource(api, 'notifications', page, revision);
    const refresh = useMemo(() => () => setRevision(current => current + 1), []);
    useEffect(() => {
      const timer = setInterval(refresh, 15000);
      return () => clearInterval(timer);
    }, [refresh]);
    async function markRead(items, open) {
      setError('');
      try {
        const target = open && await api.notification(items[0].id);
        await Promise.all(items.filter(item => !item.read).map(item => api.readNotification(item.id)));
        if (target) open(target.ticketId);
      } catch (failure) {
        setError(failure.message);
      } finally {
        refresh();
      }
    }
    const items = (result.data?.items ?? []).map(item => ({
      ...item, title: label(item.kind), time: new Date(item.createdAt).toLocaleString(),
      type: item.kind === 'OVERDUE' ? 'deadline' : item.kind.toLowerCase(),
    }));
    return {
      items, markRead, error: result.error?.message || error, loading: result.loading,
      previous: page > 0 ? () => setPage(page - 1) : null,
      next: result.data && (page + 1) * result.data.size < result.data.totalItems ? () => setPage(page + 1) : null,
    };
  }
  return { useTickets, useConversation, useNotifications, useResource, useReferrals };
}
