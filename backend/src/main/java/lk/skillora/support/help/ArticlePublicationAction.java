package lk.skillora.support.help;

import com.fasterxml.jackson.annotation.JsonCreator;

public enum ArticlePublicationAction {
    PUBLISH,
    ARCHIVE;

    @JsonCreator
    public static ArticlePublicationAction fromName(String name) {
        return valueOf(name);
    }

    public boolean canApplyTo(ArticleStatus current, boolean hasValidDraft) {
        if (current == null) return false;
        return switch (this) {
            case PUBLISH -> hasValidDraft;
            case ARCHIVE -> current == ArticleStatus.PUBLISHED;
        };
    }
}
