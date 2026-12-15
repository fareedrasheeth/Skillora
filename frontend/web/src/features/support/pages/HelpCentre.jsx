import ArticleDrawer from '../components/ArticleDrawer';
import ContentList from '../components/ContentList';
import { articleCategories } from '../sampleArticles';
import './HelpCentre.css';

function HelpCentre({ articles, onChange, editing, onEdit }) {
  function saveArticle(article) {
    // A draft replaces only its previous draft. Publishing replaces both versions.
    const remaining = articles.filter((item) => {
      if (item.id !== article.id) return true;
      if (article.status === 'Draft') return item.status !== 'Draft';
      if (article.status === 'Archived') return item.status === 'Draft';
      return false;
    });
    onChange([article, ...remaining]);
    const action = article.status === 'Draft' ? 'Draft saved' : article.status;
    return `${action} · ${article.title} · Revision ${article.revision}`;
  }

  return (
    <ContentList
      title="Help centre"
      description="Published content is separate from drafts. Select a row to edit a revision."
      createLabel="Write an article"
      items={articles}
      categories={articleCategories}
      statuses={['Published', 'Draft', 'Archived']}
      editing={editing}
      onEdit={onEdit}
      onSave={saveArticle}
      editor={ArticleDrawer}
    />
  );
}

export default HelpCentre;
