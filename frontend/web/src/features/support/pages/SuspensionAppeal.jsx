import { useEffect, useMemo, useRef, useState } from 'react';
import { appealApi } from '@skillora/shared/api/support';
import { label } from '@skillora/shared/contracts/support';
import { ArrowLeft, ChevronRight, CircleCheck, Clock3, Paperclip, X } from 'lucide-react';
import './SuspensionAppeal.css';

function SuspensionAppeal() {
  const fileInput = useRef(null);
  const heading = useRef(null);
  const [evidence, setEvidence] = useState(null);
  const [preview, setPreview] = useState(null);
  const api = useMemo(() => appealApi(import.meta.env.VITE_API_BASE_URL || '/api/v1'), []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    heading.current.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [preview, sent]);

  async function send() {
    setBusy(true);
    setError('');
    try {
      await api.submit({ ...preview, file: evidence });
      setSent(true);
      setPreview(null);
      setEvidence(null);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function check(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const code = new FormData(form).get('code');
    setBusy(true);
    setError('');
    setStatus(null);
    try {
      setStatus(await api.status(code));
      form.reset();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  function removeEvidence() {
    fileInput.current.value = '';
    setEvidence(null);
    fileInput.current.focus();
  }

  function previewAppeal(event) {
    event.preventDefault();
    setError('');
    setStatus(null);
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
          <h1 ref={heading} tabIndex={-1}>{sent ? 'Appeal received' : preview ? 'Appeal preview' : 'Appeal a suspension'}</h1>
        </header>

        <div className="appeal-notice">
          <Clock3 size={20} />
          <div>
            <strong>Appeal access only</strong>
            <p>We’ll verify account ownership before sharing details. Your other access stays paused.</p>
          </div>
        </div>

        {!preview && <details className="appeal-lookup" open={sent || undefined}>
          <summary>Check an existing appeal</summary>
          <form onSubmit={check}>
            <label>Status code<input name="code" type="password" autoComplete="off" required maxLength={100}
              onChange={() => { setStatus(null); setError(''); }} /></label>
            <button className="appeal-action" disabled={busy}>Check status</button>
          </form>
          {status && <div role="status">
            <p>{label(status.ticketStatus)} {status.referralState && '· ' + label(status.referralState)}</p>
            {status.approvedUpdate && <p>{status.approvedUpdate}</p>}
          </div>}
        </details>}
        {!preview && error && <p role="alert">{error}</p>}
        {sent && !status && <p role="status">Your appeal is awaiting ownership verification. Keep your status code private.</p>}
        {!sent && <form onSubmit={previewAppeal} hidden={Boolean(preview)}>
          <label>
            Account email
            <input name="email" type="email" autoComplete="email" maxLength={254} placeholder="you@example.com" required />
          </label>
          <label>
            Suspension reference
            <input name="reference" placeholder="e.g. SU-405" maxLength={200} required pattern=".*\S.*" />
          </label>
          <label>
            Grounds for review
            <textarea
              name="grounds"
              maxLength={10000}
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
                accept="application/pdf,image/png,image/jpeg"
                ref={fileInput}
                onChange={(event) => setEvidence(event.target.files[0] ?? null)}
              />
              <span><Paperclip size={22} /></span>
              <span>
                {evidence ? 'Change evidence' : 'Add relevant evidence'}
                <small>{evidence ? evidence.name : 'Optional · PDF, PNG or JPEG'}</small>
              </span>
              {!evidence && <ChevronRight size={20} />}
            </label>
            {evidence && (
              <button type="button" aria-label="Remove evidence" onClick={removeEvidence}><X size={20} /></button>
            )}
          </div>
          <p className="appeal-hint">Review your appeal before sending it to Support.</p>
          <button className="appeal-action" disabled={busy}>Preview appeal</button>
        </form>}

        {preview && (
          <div className="appeal-preview">
            <h2><CircleCheck size={20} /> Review your details</h2>
            <dl>
              <dt>Account email</dt><dd>{preview.email}</dd>
              <dt>Suspension reference</dt><dd>{preview.reference}</dd>
              <dt>Grounds for review</dt><dd>{preview.grounds}</dd>
              {evidence && <><dt>Evidence</dt><dd>{evidence.name}</dd></>}
            </dl>
            {error && <p role="alert">{error}</p>}
            <button className="appeal-action" disabled={busy} onClick={send}>{busy ? 'Sending…' : 'Submit appeal'}</button>
            <button className="appeal-action appeal-edit" disabled={busy}
              onClick={() => { setPreview(null); setError(''); }}>Edit appeal</button>
          </div>
        )}
      </section>
    </main>
  );
}

export default SuspensionAppeal;
