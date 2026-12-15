import ContentList from '../components/ContentList';
import TemplateDrawer from '../components/TemplateDrawer';
import { templateCategories } from '../sampleTemplates';

function ReplyTemplates({ templates, onChange, searchInput }) {
  function saveTemplate(template) {
    const remaining = templates.filter((item) => item.id !== template.id);
    onChange([template, ...remaining]);
    return `Template saved · ${template.title} · ${template.status}`;
  }

  return (
    <ContentList
      title="Reply templates"
      description="Select a template to edit it. Only active templates appear in the inbox."
      createLabel="New template"
      items={templates}
      categories={templateCategories}
      statuses={['Active', 'Inactive']}
      searchInput={searchInput}
      onSave={saveTemplate}
      editor={TemplateDrawer}
    />
  );
}

export default ReplyTemplates;
