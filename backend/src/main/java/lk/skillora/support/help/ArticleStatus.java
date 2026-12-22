package lk.skillora.support.help;

import com.fasterxml.jackson.annotation.JsonCreator;

/** An article can remain published while its next revision is a draft. */
public enum ArticleStatus {
    DRAFT,
    PUBLISHED,
    ARCHIVED;

    public static final ArticleStatus INITIAL = DRAFT;

    @JsonCreator
    public static ArticleStatus fromName(String name) {
        return valueOf(name);
    }
}
