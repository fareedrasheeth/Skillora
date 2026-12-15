import { useEffect, useRef, useState } from 'react';
import { CircleCheck } from 'lucide-react';
import TicketDrawer from './TicketDrawer';
import { articleCategories } from '../sampleArticles';

function ArticleDrawer({ item: article, items, onSave, onClose }) {
  const dialog = useRef(null);
  const revisions = items.filter((item) => item.id === article.id);
  const current = revisions.find((item) => item.status !== 'Draft');
  const savedDraft = revisions.find((item) => item.status === 'Draft');
  const source = savedDraft ?? article;
  const [draft, setDraft] = useState({
    id: article.id,
    revision: (current?.revision ?? 0) + 1,
    title: source.title ?? '',
    category: source.category ?? '',
    body: source.body ?? '',
    summary: source.summary ?? '',
  });
  const [mode, setMode] = useState(
    article.status === 'Archived' || (article.status === 'Published' && savedDraft) ? 'current' : 'edit'
  );

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  function editField(event) {
    const { name, value } = event.target;
    setDraft({ ...draft, [name]: value });
  }

  function save(status) {
    onSave({
      ...draft,
      title: draft.title.trim(),
      body: draft.body.trim(),
      summary: draft.summary.trim(),
      status,
    });
  }

  function submit() {
    if (mode === 'edit') setMode('preview');
    if (mode === 'preview') save('Published');
    if (mode === 'archive') onSave({ ...current, status: 'Archived' });
    if (mode === 'current') setMode('edit');
  }

  function saveDraft(event) {
    if (!event.currentTarget.form.reportValidity()) return;
    save('Draft');
    dialog.current.close();
  }

  const titles = {
    edit: article.status ? 'Edit help article' : 'Write an article',
    preview: 'Preview revision',
    current: `${current?.status} article`,
    archive: 'Archive article?',
  };
  const actions = {
    edit: 'Preview revision',
    preview: 'Publish revision',
    current: savedDraft ? 'Edit draft' : 'Create revision',
    archive: 'Confirm archive',
  };
  const displayed = mode === 'current' || mode === 'archive' ? current : draft;
  let context = current?.status === 'Published'
    ? `Revision ${current.revision} stays public until you publish a new version or archive it.`
    : 'This local preview only keeps changes until you refresh.';
  if (mode === 'edit') context = `Draft revision ${draft.revision} · ${context}`;
  if (mode === 'archive') context = 'Archiving removes this article from public view. Saved drafts will remain.';

  return (
    <TicketDrawer
      dialogRef={dialog}
      title={titles[mode]}
      context={context}
      action={actions[mode]}
      keepOpen={mode === 'edit' || mode === 'current'}
      onSubmit={submit}
      onClose={onClose}
    >
      {mode === 'edit' ? (
        <fieldset>
          <label>
            Title
            <input name="title" value={draft.title} onChange={editField} required pattern=".*\S.*" />
          </label>
          <label>
            Category
            <select name="category" value={draft.category} onChange={editField} required>
              <option value="" disabled>Choose a category</option>
              {articleCategories.map((category) => <option key={category}>{category}</option>)}
            </select>
          </label>
          <label>
            Article body
            <textarea
              name="body"
              rows={4}
              value={draft.body}
              required
              onChange={(event) => {
                event.target.setCustomValidity(event.target.value.trim() ? '' : 'Enter the article body.');
                editField(event);
              }}
            />
          </label>
          <label>
            Summary
            <input name="summary" value={draft.summary} onChange={editField} required pattern=".*\S.*" />
          </label>
        </fieldset>
      ) : (
        <article className="article-preview">
          <small>{displayed.category} · Revision {displayed.revision}</small>
          <h3>{displayed.title}</h3>
          <strong>{displayed.summary}</strong>
          <p>{displayed.body}</p>
        </article>
      )}

      <div className="article-actions">
        {mode === 'edit' && <button type="button" onClick={saveDraft}>Save draft</button>}
        {mode === 'preview' && <button type="button" onClick={() => setMode('edit')}>Back to editor</button>}
        {mode === 'archive' && <button type="button" onClick={() => setMode('current')}>Cancel archive</button>}
        {mode === 'edit' && current && (
          <button type="button" onClick={() => setMode('current')}>View {current.status.toLowerCase()}</button>
        )}
        {mode === 'current' && current.status === 'Published' && (
          <button type="button" onClick={() => setMode('archive')}>Archive article</button>
        )}
      </div>

      {current?.feedback && (
        <div className="article-feedback">
          <CircleCheck size={19} />
          <div>
            <strong>Article feedback</strong>
            <small>{current.feedback.helpful} of {current.feedback.total} readers found revision {current.revision} helpful.</small>
          </div>
        </div>
      )}
    </TicketDrawer>
  );
}

export default ArticleDrawer;
