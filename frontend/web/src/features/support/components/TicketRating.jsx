import { useState } from 'react';

export default function TicketRating({ ticket, api, saving, save }) {
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);
  const feedback = ticket.feedback ?? receipt;
  if (feedback) return <p role="status">Your rating · {feedback.rating}/5 {feedback.comment}</p>;

  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError('');
    save(() => api.rate(ticket.id, Number(form.get('rating')), form.get('comment')),
      setReceipt, failure => setError(failure.message));
  }

  return (
    <form className="ticket-rating" onSubmit={submit}>
      <fieldset disabled={saving}>
        <legend>How was your support experience?</legend>
        <div className="help-actions">
          {[1, 2, 3, 4, 5].map(n => (
            <label key={n}><input type="radio" name="rating" required value={n} /> {n}</label>
          ))}
        </div>
        <label>Comment (optional)<textarea rows={3} name="comment" /></label>
        {error && <p role="alert">{error}</p>}
        <button className="help-action" type="submit">Submit rating</button>
      </fieldset>
    </form>
  );
}
