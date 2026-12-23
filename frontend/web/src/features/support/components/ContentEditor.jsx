import { useEffect, useRef, useState } from 'react';
import TicketDrawer from './TicketDrawer';

export default function ContentEditor({ api, kind, item = {}, categories, onClose, onSaved, refresh }) {
  const dialog = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const isCategory = kind === 'category';
  const isArticle = kind === 'article';
  const field = isArticle ? 'content' : 'body';
  const eligible = categories.filter(category => category.active !== false);

  useEffect(() => { dialog.current.showModal(); }, []);

  async function submit(form) {
    if (busy) return;
    setBusy(true);
    setError('');
    const values = Object.fromEntries(form);
    if (!isArticle) values.active = values.active === 'true';
    try {
      const result = isCategory ? await api.saveHelpCategory(item.id, values)
        : isArticle ? await api.saveArticle(item, values) : await api.saveTemplate(item, values);
      onSaved(result);
    } catch (failure) {
      if ([403, 404, 409].includes(failure.status)) refresh();
      setError(failure.message);
      setBusy(false);
    }
  }

  return (
    <TicketDrawer dialogRef={dialog} title={(item.id ? 'Edit ' : 'New ') + kind}
      context={isArticle ? 'Save a draft, then publish it when ready.' :
        isCategory ? 'Categories organise Help Centre articles.' : 'Active templates are available in officer replies.'}
      keepOpen busy={busy} disabled={busy} onClose={onClose} onSubmit={submit}
      action={isArticle ? 'Save draft' : 'Save ' + kind}>
      <fieldset disabled={busy}>
        {isCategory ? <label>Name<input required name="name" defaultValue={item.name} /></label> : (
          <>
            <label>Title<input required name="title" defaultValue={item.title} /></label>
            <label>Category
              <select required name="categoryId" defaultValue={item.categoryId || ''}>
                <option value="">Select a category</option>
                {eligible.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}
              </select>
            </label>
            <label>{isArticle ? 'Article text' : 'Reply text'}
              <textarea required rows={10} name={field} defaultValue={item[field]} />
            </label>
          </>
        )}
        {!isArticle && <label>Status
          <select name="active" defaultValue={String(item.active ?? true)}>
            <option value="true">Active</option><option value="false">Inactive</option>
          </select>
        </label>}
      </fieldset>
      {error && <p role="alert">{error}</p>}
    </TicketDrawer>
  );
}
