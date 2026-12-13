import './TicketQueue.css';

const tickets = [
  {
    id: 'SK-2408',
    subject: 'Warranty follow-up',
    customer: 'Anjali Fernando',
    priority: 'Urgent',
    status: 'In Progress'
  },
  {
    id: 'SK-2405',
    subject: 'Verification pending',
    customer: 'Nimal Perera',
    priority: 'High',
    status: 'Assigned'
  },
  {
    id: 'SK-2391',
    subject: 'Company profile access',
    customer: 'Serendib Services',
    priority: 'Medium',
    status: 'Open'
  }
];

function TicketQueue() {
  return (
    <main className="ticket-queue">

      <div className="queue-header">
        <span className="queue-label">
          Customer Support
        </span>

        <h1>Ticket queue</h1>

        <p>
          Manage incoming requests and customer conversations.
        </p>
      </div>

      <div className="ticket-table-container">
        <table className="ticket-table">

          <thead>
            <tr>
              <th>Ticket ID</th>
              <th>Subject</th>
              <th>Requester</th>
              <th>Priority</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            {tickets.map((ticket) => (
              <tr key={ticket.id}>
                <td>{ticket.id}</td>
                <td>{ticket.subject}</td>
                <td>{ticket.customer}</td>
                <td>{ticket.priority}</td>
                <td>{ticket.status}</td>
              </tr>
            ))}
          </tbody>

        </table>
      </div>

    </main>
  );
}

export default TicketQueue;