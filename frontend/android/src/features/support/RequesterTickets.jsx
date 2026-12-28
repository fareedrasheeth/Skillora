import * as React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { BackHandler, ScrollView, Text, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ticketApi } from '@skillora/shared/api/support';
import { finished, label, timingRows } from '@skillora/shared/contracts/support';
import { ticketHooks } from '@skillora/shared/hooks/support';
import { helpTheme } from './helpTheme';
import { SupportButton, SupportField, SupportHeader } from './SupportControls';
import ContactSupport from './ContactSupport';
import HelpCentre from './HelpCentre';
import HelpArticleDetails from './HelpArticleDetails';
import TicketRating from './TicketRating';
import TicketReferrals from './TicketReferrals';
import { TicketConversation, TicketNotifications } from './TicketMessaging';

const { useTickets, useResource } = ticketHooks(React);
const blank = { categoryId: '', subject: '', description: '' };
const content = { padding: 20, gap: 16 };

export default function RequesterTickets({ role = 'customer', session, onExit }) {
  const theme = helpTheme(role, useColorScheme() === 'dark');
  const [developmentSession, setDevelopmentSession] = useState(null);
  const connection = session ?? developmentSession;
  const [token, setToken] = useState('');
  const [company, setCompany] = useState('');

  if (connection) {
    return <Tickets role={role} theme={theme} session={connection} onExit={onExit} />;
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.paper }}>
      <SupportHeader theme={theme} title="Connect to support" onBack={onExit} />
      <ScrollView contentContainerStyle={content} keyboardShouldPersistTaps="handled">
        <Text style={{ color: theme.sub }}>Use a development access token for this session.</Text>
        <SupportField theme={theme} label="Access token" secureTextEntry autoCapitalize="none"
          autoCorrect={false} value={token} onChangeText={setToken} />
        {role === 'company' && <SupportField theme={theme} label="Company ID" value={company} onChangeText={setCompany} />}
        <SupportButton theme={theme} title="Connect" disabled={!token.trim() || (role === 'company' && !company.trim())}
          onPress={() => setDevelopmentSession({
            getAccessToken: () => token.trim(), companyId: role === 'company' ? company.trim() : undefined,
          })} />
      </ScrollView>
    </SafeAreaView>
  );
}

function Tickets({ role, theme, session, onExit }) {
  const api = useMemo(() => ticketApi({
    baseUrl: process.env.EXPO_PUBLIC_API_BASE_URL || 'http://10.0.2.2:8080/api/v1',
    getAccessToken: session.getAccessToken,
  }), [session]);
  const [page, setPage] = useState(0);
  const [draft, setDraft] = useState(blank);
  const [creating, setCreating] = useState(false);
  const [id, setId] = useState(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [articleId, setArticleId] = useState(null);
  const [query, setQuery] = useState({ page: 0, q: '', size: 6 });
  const [revision, setRevision] = useState(0);
  const [voting, setVoting] = useState(false);
  const topics = useResource(api, 'articles', query, revision);
  const helpCategories = useResource(api, 'helpCategories', null, revision);
  const article = useResource(api, articleId ? 'article' : null, { id: articleId }, revision);
  const categoryName = key => helpCategories.data?.find(item => item.id === key)?.name || 'Help centre';
  const { categories, list, detail, refresh, saving, save, submit } = useTickets(api, { scope: 'mine', page }, id);

  function back() {
    if (saving || voting) return;
    if (articleId) {
      setArticleId(null);
      setError('');
      return;
    }
    if (!id && !creating) return onExit();
    setId(null);
    setCreating(false);
    setReason('');
    setError('');
    refresh();
  }

  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => { back(); return true; });
    return () => listener.remove();
  });

  function create(values) {
    setError('');
    save(() => submit(values), result => {
      setDraft(blank);
      setCreating(false);
      setPage(0);
      setId(result.id);
    }, failure => setError(failure.message));
  }

  async function vote(helpful) {
    setVoting(true);
    setError('');
    try {
      await api.vote(article.data, helpful);
      return true;
    } catch (failure) {
      setError(failure.message);
      return false;
    } finally {
      setVoting(false);
      setRevision(current => current + 1);
    }
  }

  if (articleId) {
    if (!article.data) return (
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.paper }}>
        <SupportHeader theme={theme} title="Help centre" onBack={back} />
        <View style={content}>
          <Text style={{ color: theme.ink }}>{article.error ? 'Article unavailable.' : 'Loading article…'}</Text>
          {article.error && <SupportButton theme={theme} title="Retry" onPress={() => setRevision(revision + 1)} />}
        </View>
      </SafeAreaView>
    );
    return <HelpArticleDetails role={role} article={{ ...article.data, breadcrumb: categoryName(article.data.categoryId) }}
      helpful={article.data.helpful} saving={voting} error={error} onFeedback={vote} onBack={back}
      onViewTickets={() => { if (!voting) { setQuery({ ...query, page: 0, q: '' }); back(); } }} />;
  }

  if (creating) {
    return <ContactSupport connected role={role} categories={categories.data ?? []}
      requester={{ name: session.name || 'My account', roleLabel: label(role), companyId: session.companyId }}
      draft={draft} onChange={setDraft} onBack={back} onCreate={create} saving={saving} error={error} />;
  }

  const ticket = detail.data;
  if (id) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.paper }}>
        <SupportHeader theme={theme} title="Ticket details" onBack={back} />
        <ScrollView contentContainerStyle={content} keyboardShouldPersistTaps="handled">
          {detail.loading && <Text style={{ color: theme.sub }}>Loading ticket…</Text>}
          {(detail.error || error) && <Text accessibilityRole="alert" style={{ color: theme.error }}>{detail.error?.message || error}</Text>}
          {ticket && (
            <>
              <Text style={{ fontSize: 20, fontWeight: '700', color: theme.ink }}>{ticket.subject}</Text>
              <Text style={{ color: theme.sub }}>{ticket.id} · {label(ticket.status)} · {label(ticket.priority)}</Text>
              <Text style={{ color: theme.ink }}>{ticket.description}</Text>
              {timingRows(ticket.timing).map(([name, value]) => (
                <Text key={name} style={{ color: theme.sub }}>{name} · {value}</Text>
              ))}
              <TicketReferrals key={'referrals-' + id} ticket={ticket} api={api} theme={theme} />
              <TicketConversation key={id} api={api} ticket={ticket} theme={theme} refresh={refresh} />
              <Text style={{ color: theme.ink, fontWeight: '700' }}>Status history</Text>
              {ticket.statusHistory.map((item, index) => (
                <Text key={index} style={{ color: theme.sub }}>
                  {label(item.status)} · {new Date(item.occurredAt).toLocaleString()} {item.resolution}
                </Text>
              ))}
              {finished(ticket) && (
                <>
                  <TicketRating key={ticket.id} theme={theme} api={api} ticket={ticket} save={save} saving={saving} />
                  <SupportField theme={theme} label="Reason for reopening" value={reason} onChangeText={setReason} />
                  <SupportButton theme={theme} title="Reopen ticket" disabled={saving || !reason.trim()}
                    onPress={() => {
                      setError('');
                      save(() => api.transition(ticket, { to: 'REOPENED', reason: reason.trim() }),
                        () => setReason(''), failure => setError(failure.message));
                    }} />
                </>
              )}
            </>
          )}
          <SupportButton theme={theme} outlined title="Refresh" disabled={saving || detail.loading}
            onPress={() => { setError(''); refresh(); }} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <HelpCentre role={role} query={query.q} onBack={back}
      topics={(topics.data?.items ?? []).map(item => ({ ...item, category: categoryName(item.categoryId) }))}
      onQueryChange={q => setQuery({ ...query, page: 0, q })}
      onTopic={item => { setError(''); setArticleId(item.id); }}
      articleControls={(
        <View style={{ gap: 10 }}>
          {topics.loading && <Text style={{ color: theme.sub }}>Loading articles…</Text>}
          {topics.error && <Text accessibilityRole="alert" style={{ color: theme.error }}>{topics.error.message}</Text>}
          {topics.data?.items.length === 0 && <Text style={{ color: theme.sub }}>No matching articles.</Text>}
          {query.page > 0 && <SupportButton theme={theme} outlined title="Previous articles"
            onPress={() => setQuery({ ...query, page: query.page - 1 })} />}
          {topics.data && (query.page + 1) * query.size < topics.data.totalItems &&
            <SupportButton theme={theme} outlined title="More articles"
              onPress={() => setQuery({ ...query, page: query.page + 1 })} />}
          <SupportButton theme={theme} outlined title="Refresh articles" onPress={() => setRevision(revision + 1)} />
        </View>
      )}
      hasDraft={Object.values(draft).some(Boolean)} onTicket={item => { setError(''); setId(item.id); }}
      onContact={() => {
        if (categories.data?.length) { setError(''); setCreating(true); }
        else setError('Categories are unavailable. Refresh to try again.');
      }}
      tickets={(list.data?.items ?? []).map(item => ({ ...item, status: label(item.status) }))}
      loadingTickets={list.loading || list.error}
      ticketControls={(
        <>
          <TicketNotifications api={api} theme={theme} onOpen={setId} />
          {list.loading && <Text style={{ color: theme.sub }}>Loading tickets…</Text>}
          {!!(error || list.error || categories.error) && (
            <Text accessibilityRole="alert" style={{ color: theme.error }}>
              {list.error?.message || categories.error?.message || error}
            </Text>
          )}
          {page > 0 && <SupportButton theme={theme} outlined title="Previous page" onPress={() => setPage(page - 1)} />}
          {list.data && (page + 1) * list.data.size < list.data.totalItems &&
            <SupportButton theme={theme} outlined title="Next page" onPress={() => setPage(page + 1)} />}
          <SupportButton theme={theme} outlined title="Refresh" onPress={() => { setError(''); refresh(); }} />
        </>
      )} />
  );
}
