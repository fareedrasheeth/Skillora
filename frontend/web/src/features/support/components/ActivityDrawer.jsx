import { History } from 'lucide-react';
import TicketDrawer from './TicketDrawer';

function ActivityDrawer({ ticket, events, ...drawer }) {
  return (
    <TicketDrawer
      {...drawer}
      title="Ticket activity"
      context={`${ticket.id} · Only events visible to the assigned officer are included.`}
    >
      <ol className="activity-timeline">
        {events.map(({ title, time, actor, from, to, detail }, index) => (
          <li key={index}>
            <History size={20} />
            <div>
              <strong>{title}</strong>
              <small>{time} · {actor}</small>
              {from && from !== to && <small>{from} → {to}</small>}
              {detail && <small>{detail}</small>}
            </div>
          </li>
        ))}
      </ol>
    </TicketDrawer>
  );
}

export default ActivityDrawer;
