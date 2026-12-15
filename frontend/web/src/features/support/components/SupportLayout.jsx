import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Bell, BookOpen, ChartNoAxesCombined, ChevronRight, Inbox, Layers, ListChecks,
  MessageSquareText, PanelLeft, Search, Settings, Sparkles, Star, UserRoundCheck,
} from 'lucide-react';
import NotificationDrawer from './NotificationDrawer';
import PreferencesDrawer from './PreferencesDrawer';
import SupportSearch from './SupportSearch';
import { useSupportPreferences } from '../useSupportPreferences';
import './SupportLayout.css';

const navigation = [
  { label: 'Inbox', icon: Inbox },
  { label: 'All tickets', icon: ListChecks },
  { label: 'Assigned to me', icon: UserRoundCheck },
  { label: 'Referrals', icon: Layers },
  { label: 'Help centre', icon: BookOpen },
  { label: 'Templates', icon: MessageSquareText },
  { label: 'Reports', icon: ChartNoAxesCombined },
  { label: 'Feedback', icon: Star },
];

const desktop = window.matchMedia('(min-width: 960px)');

function SupportLayout({
  children, title, searchData, onSearchResult, onNavigate, notifications, onMarkRead, onOpenTicket, onSignOut,
}) {
  const [showMenu, setShowMenu] = useState(desktop.matches);
  const [searchOpen, setSearchOpen] = useState(false);
  const { preferences, draft, setDraft, save, theme } = useSupportPreferences();
  const notificationDialog = useRef(null);
  const updates = preferences.reminders
    ? notifications
    : notifications.filter((item) => !['message', 'deadline'].includes(item.type));
  const unread = updates.filter((item) => !item.read);

  function openSearch() {
    if (!desktop.matches) setShowMenu(false);
    setSearchOpen(true);
  }

  useEffect(() => {
    function handleResize() {
      setShowMenu(desktop.matches);
    }

    desktop.addEventListener('change', handleResize);
    return () => desktop.removeEventListener('change', handleResize);
  }, []);

  useLayoutEffect(() => {
    function handleShortcut(event) {
      if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        // Keep Vite's command menu from opening over the support search.
        event.stopImmediatePropagation();
        if (!document.querySelector('dialog[open]')) openSearch();
      }
      if (event.target.closest?.('dialog')) return;
      if (event.key === 'Escape' && !desktop.matches) setShowMenu(false);
    }

    window.addEventListener('keydown', handleShortcut, true);
    return () => window.removeEventListener('keydown', handleShortcut, true);
  }, []);

  return (
    <div className="support-layout">
      {showMenu && (
        <aside className="support-sidebar" id="support-menu">
          <div className="support-brand"><Sparkles size={36} />skillora</div>
          <h2>Support</h2>
          <nav aria-label="Support">
            {navigation.map(({ label, icon: Icon }) => (
              <button
                key={label}
                aria-current={title === label ? 'page' : undefined}
                disabled={!onNavigate[label]}
                onClick={() => {
                  onNavigate[label]();
                  if (!desktop.matches) setShowMenu(false);
                }}
              >
                <Icon size={19} /> {label}
              </button>
            ))}
          </nav>
          <button
            aria-haspopup="dialog"
            onClick={() => {
              setDraft(preferences);
              if (!desktop.matches) setShowMenu(false);
            }}
          >
            <Settings size={19} /> Preferences
          </button>
          <div className="officer-profile">
            <span className="officer-avatar">SJ</span>
            <div>Sam Jayasinghe<small>Officer</small></div>
          </div>
        </aside>
      )}

      <div className="support-workspace">
        <header className="support-toolbar">
          <button aria-label="Toggle navigation" aria-expanded={showMenu} onClick={() => setShowMenu(!showMenu)}>
            <PanelLeft size={20} />
          </button>
          <span>Support</span>
          <ChevronRight size={16} />
          <strong>{title}</strong>
          <button
            className="workspace-search"
            onClick={openSearch}
            aria-label="Search support"
            aria-haspopup="dialog"
            aria-keyshortcuts="Control+k Meta+k"
          >
            <Search size={20} /><span>Search support</span><kbd>Ctrl K</kbd>
          </button>
          <button
            className="notification-bell"
            aria-label={unread.length ? `Notifications, ${unread.length} unread` : 'Notifications'}
            aria-haspopup="dialog"
            onClick={() => {
              if (!desktop.matches) setShowMenu(false);
              notificationDialog.current.showModal();
            }}
          >
            <Bell size={20} />
            {unread.length > 0 && <span>{unread.length}</span>}
          </button>
          <span className="officer-avatar">SJ</span>
        </header>
        {children}
        {searchOpen && (
          <SupportSearch
            navigation={navigation}
            data={searchData}
            onNavigate={onNavigate}
            onResult={onSearchResult}
            onClose={() => setSearchOpen(false)}
          />
        )}
        <NotificationDrawer
          dialogRef={notificationDialog}
          notifications={updates}
          onMarkRead={onMarkRead}
          onMarkAllRead={unread.length ? () => onMarkRead(unread) : null}
          onOpenTicket={onOpenTicket}
        />
        {draft && (
          <PreferencesDrawer
            draft={draft}
            theme={theme}
            onChange={setDraft}
            onSave={save}
            onClose={() => setDraft(null)}
            onSignOut={onSignOut}
          />
        )}
      </div>
    </div>
  );
}

export default SupportLayout;
