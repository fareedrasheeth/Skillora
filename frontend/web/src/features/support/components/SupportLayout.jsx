import { useEffect, useRef, useState } from 'react';
import {
  Bell, BookOpen, ChartNoAxesCombined, ChevronRight, Inbox, Layers, ListChecks,
  MessageSquareText, PanelLeft, Search, Settings, Sparkles, Star, UserRoundCheck,
} from 'lucide-react';
import NotificationDrawer from './NotificationDrawer';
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

function SupportLayout({ children, title, searchInput, onNavigate, notifications, onMarkRead, onOpenTicket }) {
  const [showMenu, setShowMenu] = useState(desktop.matches);
  const notificationDialog = useRef(null);
  const unread = notifications.filter((item) => !item.read);
  const searchLabel = {
    'Help centre': 'Search content',
    Templates: 'Search content',
    Feedback: 'Search feedback',
  }[title] ?? 'Search tickets';

  useEffect(() => {
    function handleResize() {
      setShowMenu(desktop.matches);
    }

    desktop.addEventListener('change', handleResize);
    return () => desktop.removeEventListener('change', handleResize);
  }, []);

  useEffect(() => {
    function handleShortcut(event) {
      if (event.target.closest?.('dialog')) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (!desktop.matches) setShowMenu(false);
        searchInput.current.focus();
      }
      if (event.key === 'Escape' && !desktop.matches) setShowMenu(false);
    }

    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [searchInput]);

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
          <button disabled><Settings size={19} /> Preferences</button>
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
            onClick={() => {
              if (!desktop.matches) setShowMenu(false);
              searchInput.current.focus();
            }}
            aria-label={searchLabel}
            aria-keyshortcuts="Control+k Meta+k"
          >
            <Search size={20} /><span>{searchLabel}</span><kbd>Ctrl K</kbd>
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
        <NotificationDrawer
          dialogRef={notificationDialog}
          notifications={notifications}
          onMarkRead={onMarkRead}
          onMarkAllRead={unread.length ? () => onMarkRead(unread) : null}
          onOpenTicket={onOpenTicket}
        />
      </div>
    </div>
  );
}

export default SupportLayout;
