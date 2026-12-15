import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronRight, CircleCheck, Clock3, Paperclip, X } from 'lucide-react';
import './SuspensionAppeal.css';

function SuspensionAppeal() {
  const fileInput = useRef(null);
  const heading = useRef(null);
  const [evidence, setEvidence] = useState(null);
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    heading.current.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [preview]);

  function removeEvidence() {
    fileInput.current.value = '';
    setEvidence(null);
    fileInput.current.focus();
  }

  function previewAppeal(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPreview({
      email: form.get('email').trim(),
      reference: form.get('reference').trim(),
      grounds: form.get('grounds').trim(),
    });
  }

  return (
    <main className="appeal-page">
      <section className="appeal-card">
        <header>
          <a href="/signed-out" aria-label="Back to signed-out page"><ArrowLeft size={21} /></a>
          <h1 ref={heading} tabIndex={-1}>{preview ? 'Appeal preview' : 'Appeal a suspension'}</h1>
        </header>

        <div className="appeal-notice">
          <Clock3 size={20} />
          <div>
            <strong>Appeal access only</strong>
            <p>We’ll verify account ownership before sharing details. Your other access stays paused.</p>
          </div>
        </div>

        <form onSubmit={previewAppeal} hidden={Boolean(preview)}>
          <label>
            Account email
            <input name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
          </label>
          <label>
            Suspension reference
            <input name="reference" placeholder="e.g. SU-405" required pattern=".*\S.*" />
          </label>
          <label>
            Grounds for review
            <textarea
              name="grounds"
              rows={3}
              placeholder="Explain why the suspension should be reviewed."
              required
              onChange={({ target }) => target.setCustomValidity(target.value.trim() ? '' : 'Enter your grounds for review.')}
            />
          </label>

          <div className="appeal-evidence">
            <label>
              <input
                type="file"
                ref={fileInput}
                onChange={(event) => setEvidence(event.target.files[0] ?? null)}
              />
              <span><Paperclip size={22} /></span>
              <span>
                {evidence ? 'Change evidence' : 'Add relevant evidence'}
                <small>{evidence ? evidence.name : 'Optional'}</small>
              </span>
              {!evidence && <ChevronRight size={20} />}
            </label>
            {evidence && (
              <button type="button" aria-label="Remove evidence" onClick={removeEvidence}><X size={20} /></button>
            )}
          </div>
          <p className="appeal-hint">Demo only. Your details and file stay in this tab.</p>
          <button className="appeal-action">Preview appeal</button>
        </form>

        {preview && (
          <div className="appeal-preview">
            <h2><CircleCheck size={20} /> Review your details</h2>
            <dl>
              <dt>Account email</dt><dd>{preview.email}</dd>
              <dt>Suspension reference</dt><dd>{preview.reference}</dd>
              <dt>Grounds for review</dt><dd>{preview.grounds}</dd>
              {evidence && <><dt>Evidence</dt><dd>{evidence.name}</dd></>}
            </dl>
            <p className="appeal-hint">Nothing has been sent to Support. This is a local preview.</p>
            <button className="appeal-action" onClick={() => setPreview(null)}>Edit appeal</button>
          </div>
        )}
      </section>
    </main>
  );
}

export default SuspensionAppeal;
