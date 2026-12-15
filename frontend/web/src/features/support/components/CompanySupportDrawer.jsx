import { useEffect, useRef } from 'react';
import { Check, Info } from 'lucide-react';
import TicketDrawer from './TicketDrawer';

function CompanySupportDrawer({
  type, guide, company, ticket, rating, onRate, onMessage, helpful, onHelpful, onContact, onClose,
}) {
  const dialog = useRef(null);

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  const options = {
    new: {
      title: 'Contact support', action: 'Create ticket',
      context: `Submitting as an authorised representative of ${company}.`,
      onSubmit: onMessage,
    },
    reply: {
      title: 'Reply to support', action: 'Send reply',
      context: `${ticket.id} · ${ticket.subject}`,
      onSubmit: onMessage,
    },
    rating: {
      title: 'Previous ticket', action: rating ? null : 'Submit rating',
      context: 'SK-2172 · Resolved / Changing the work email',
      onSubmit: (form) => onRate({ score: form.get('score'), comment: form.get('comment').trim() }),
      keepOpen: true,
    },
    guide: {
      title: guide?.title, action: helpful ? null : 'Helpful',
      context: `Help centre / Published guide / ${guide?.category}`,
      onSubmit: onHelpful,
      keepOpen: true,
    },
  };

  return (
    <TicketDrawer {...options[type]} dialogRef={dialog} workspace="Company" onClose={onClose}>
      {type === 'guide' && (
        <>
          <ol className="company-steps">
            {guide.steps.map((step) => <li key={step}><Check size={42} />{step}</li>)}
          </ol>
          <button type="button" className="company-secondary" onClick={onContact}>Contact support</button>
          {helpful && <p role="status">You marked this guide as helpful for this session.</p>}
        </>
      )}
      {(type === 'new' || type === 'reply') && (
        <>
          <fieldset>
            {type === 'new' && (
              <>
                <label>
                  Subject
                  <input name="subject" defaultValue={guide?.title} required pattern=".*\S.*" />
                </label>
                <label>
                  Category
                  <select name="category" required defaultValue="">
                    <option value="" disabled>Choose a category</option>
                    {['Business details', 'Workforce', 'Vacancies', 'Verification', 'Other'].map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
              </>
            )}
            <label>
              {type === 'new' ? 'Description' : 'Message'}
              <textarea name="message" required rows={3}
                onChange={({ target }) => target.setCustomValidity(target.value.trim() ? '' : 'Enter a message.')}
              />
            </label>
            <label>Attachment (optional)<input type="file" name="attachment" /></label>
          </fieldset>
          <div className="drawer-notice">
            <Info size={20} />
            <div>
              <strong>Company support demo</strong>
              <small>Messages and file names stay in this tab. No files are uploaded.</small>
            </div>
          </div>
        </>
      )}
      {type === 'rating' && (
        rating ? (
          <div role="status">
            <strong>Support rating saved for this session · {rating.score} of 5</strong>
            <p>{rating.comment}</p>
          </div>
        ) : (
          <>
            <fieldset>
              <label>
                Support rating
                <select name="score" required defaultValue="">
                  <option value="" disabled>Choose a rating</option>
                  {[5, 4, 3, 2, 1].map((score) => <option key={score} value={score}>{score} of 5</option>)}
                </select>
              </label>
              <label>Optional comment<textarea name="comment" rows={3} /></label>
            </fieldset>
            <div className="drawer-notice">
              <Info size={20} />
              <div>
                <strong>One rating per ticket</strong>
                <small>This rates support separately from the service. Your rating stays in this demo.</small>
              </div>
            </div>
          </>
        )
      )}
    </TicketDrawer>
  );
}

export default CompanySupportDrawer;
