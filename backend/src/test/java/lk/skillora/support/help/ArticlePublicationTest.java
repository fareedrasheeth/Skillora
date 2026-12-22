package lk.skillora.support.help;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

import static lk.skillora.support.help.ArticlePublicationAction.ARCHIVE;
import static lk.skillora.support.help.ArticlePublicationAction.PUBLISH;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ArticlePublicationTest {

    @Test
    void newArticlesStartAsDrafts() {
        assertThat(ArticleStatus.INITIAL).isEqualTo(ArticleStatus.DRAFT);
    }

    @ParameterizedTest
    @EnumSource(ArticleStatus.class)
    void publishingAlwaysRequiresAValidDraft(ArticleStatus current) {
        assertThat(PUBLISH.canApplyTo(current, false)).isFalse();
        assertThat(PUBLISH.canApplyTo(current, true)).isTrue();
    }

    @Test
    void aLiveArticleCanBeArchivedWithOrWithoutAPendingDraft() {
        assertThat(ARCHIVE.canApplyTo(ArticleStatus.PUBLISHED, false)).isTrue();
        assertThat(ARCHIVE.canApplyTo(ArticleStatus.PUBLISHED, true)).isTrue();
    }

    @Test
    void unpublishedArticlesCannotBeArchived() {
        assertThat(ARCHIVE.canApplyTo(ArticleStatus.DRAFT, true)).isFalse();
        assertThat(ARCHIVE.canApplyTo(ArticleStatus.ARCHIVED, false)).isFalse();
        assertThat(ARCHIVE.canApplyTo(ArticleStatus.ARCHIVED, true)).isFalse();
    }

    @Test
    void publicationRequiresAnExistingArticle() {
        assertThat(PUBLISH.canApplyTo(null, true)).isFalse();
        assertThat(ARCHIVE.canApplyTo(null, false)).isFalse();
    }

    @Test
    void statusAndActionNamesAreDistinct() {
        assertThat(ArticleStatus.fromName("PUBLISHED")).isEqualTo(ArticleStatus.PUBLISHED);
        assertThat(ArticlePublicationAction.fromName("PUBLISH")).isEqualTo(PUBLISH);
        assertThatThrownBy(() -> ArticleStatus.fromName("PUBLISH")).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> ArticlePublicationAction.fromName("PUBLISHED"))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
