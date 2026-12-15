import { useEffect, useRef, useState } from 'react';
import { Info } from 'lucide-react';
import TicketDrawer from './TicketDrawer';
import { templateCategories } from '../sampleTemplates';

function useTemplateDialog() {
  const dialog = useRef(null);
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  return dialog;
}

function MessageField({ label, body }) {
  return (
    <label>
      {label}
      <textarea
        name="body"
        defaultValue={body}
        required
        rows={3}
        onChange={(event) => {
          const field = event.target;
          field.setCustomValidity(field.value.trim() ? '' : 'Enter a message.');
        }}
      />
    </label>
  );
}

function TemplateDrawer({ item: template, onSave, onClose }) {
  const dialog = useTemplateDialog();

  function save(form) {
    onSave({
      id: template.id,
      title: form.get('title').trim(),
      category: form.get('category'),
      body: form.get('body').trim(),
      status: form.get('status'),
    });
  }

  return (
    <TicketDrawer
      dialogRef={dialog}
      title="Response template"
      context="Only active templates are available in the reply composer."
      action="Save template"
      onSubmit={save}
      onClose={onClose}
    >
      <fieldset>
        <label>
          Name
          <input name="title" defaultValue={template.title} required pattern=".*\S.*" />
        </label>
        <label>
          Category
          <select name="category" defaultValue={template.category ?? ''} required>
            <option value="" disabled>Choose a category</option>
            {templateCategories.map((category) => <option key={category}>{category}</option>)}
          </select>
        </label>
        <MessageField label="Message" body={template.body} />
        <label>
          Visibility
          <select name="status" defaultValue={template.status ?? 'Active'}>
            <option>Active</option>
            <option>Inactive</option>
          </select>
        </label>
      </fieldset>
      <div className="drawer-notice">
        <Info size={19} />
        <div>
          <strong>Content permission required</strong>
          <small>Deactivate a template to remove it from new replies.</small>
        </div>
      </div>
    </TicketDrawer>
  );
}

export function InsertTemplateDrawer({ templates, category, recipient, onInsert, onClose }) {
  const dialog = useTemplateDialog();
  const categories = [...new Set(templates.map((item) => item.category))];
  const [selected, setSelected] = useState(
    templates.find((item) => item.category === category) ?? templates[0]
  );

  return (
    <TicketDrawer
      dialogRef={dialog}
      title="Insert a template"
      context={selected
        ? 'Choose a template, edit the wording and check the recipient before sending.'
        : 'No active templates. Activate a template in Templates to use it here.'}
      action={selected && 'Review reply'}
      onSubmit={(form) => onInsert(form.get('body').trim())}
      onClose={onClose}
    >
      {selected && (
        <>
          <fieldset>
            <label>
              Category
              <select
                value={selected.category}
                onChange={(event) => setSelected(templates.find((item) => item.category === event.target.value))}
              >
                {categories.map((name) => <option key={name}>{name}</option>)}
              </select>
            </label>
            <label>
              Template
              <select
                value={selected.id}
                onChange={(event) => setSelected(templates.find((item) => item.id === event.target.value))}
              >
                {templates.filter((item) => item.category === selected.category).map((item) => (
                  <option key={item.id} value={item.id}>{item.title}</option>
                ))}
              </select>
            </label>
            <MessageField key={selected.id} label={'Reply to ' + recipient} body={selected.body} />
          </fieldset>
          <div className="drawer-notice">
            <Info size={19} />
            <div>
              <strong>Draft only</strong>
              <small>Review the draft in the conversation before sending it.</small>
            </div>
          </div>
        </>
      )}
    </TicketDrawer>
  );
}

export default TemplateDrawer;
