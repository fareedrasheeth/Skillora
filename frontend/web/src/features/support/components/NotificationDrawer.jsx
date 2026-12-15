import { Bell } from 'lucide-react';
import TicketDrawer from './TicketDrawer';
import './NotificationDrawer.css';

function NotificationDrawer({ dialogRef, notifications, onMarkRead, onMarkAllRead, onOpenTicket }) {
  function openNotification(item) {
    dialogRef.current.close();
    onMarkRead([item]);
    onOpenTicket(item.ticketId);
  }

  return (
    <TicketDrawer
      dialogRef={dialogRef}
      closedBy="any"
      title="Notifications"
      context="Updates are filtered by your current workspace and permissions."
      action={onMarkAllRead ? 'Mark read' : null}
      onSubmit={onMarkAllRead}
    >
      <ul className="notification-list">
        {notifications.map((item) => (
          <li key={item.id}>
            <button type="button" onClick={() => openNotification(item)}>
              <span className="notification-icon" data-type={item.type}><Bell size={22} /></span>
              <span className="notification-copy">
                <strong>{item.title}</strong>
                <small>{item.ticketId} · {item.time}</small>
              </span>
              {!item.read && <span className="notification-dot" role="img" aria-label="Unread" />}
            </button>
          </li>
        ))}
        {!notifications.length && <li>No notifications for your assigned tickets.</li>}
      </ul>
    </TicketDrawer>
  );
}

export default NotificationDrawer;
