package lk.skillora.support.help;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import com.fasterxml.jackson.annotation.JsonSetter;

class ArticlePublication {
    private ArticlePublicationAction action;
    private Long expectedVersion;

    @JsonSetter("action")
    void readAction(ArticlePublicationAction action) {
        this.action = action;
    }

    @JsonSetter("expectedVersion")
    void readVersion(Object value) {
        if (!(value instanceof Integer || value instanceof Long)) {
            throw new IllegalArgumentException("Expected an integer version.");
        }
        expectedVersion = ((Number) value).longValue();
    }

    @JsonAnySetter
    void rejectUnknownField(String field, Object value) {
        throw new IllegalArgumentException("Unsupported publication field.");
    }

    ArticlePublicationAction action() {
        if (action == null) {
            throw HelpException.invalid("action", "Choose PUBLISH or ARCHIVE.");
        }
        return action;
    }

    long expectedVersion() {
        if (expectedVersion == null || expectedVersion < 0) {
            throw HelpException.invalid("expectedVersion", "Supply the current article version.");
        }
        return expectedVersion;
    }
}
