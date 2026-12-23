package lk.skillora.support.help;

import com.fasterxml.jackson.annotation.JsonSetter;

class ArticleEdit extends ArticleWrite {
    private Long expectedVersion;

    @JsonSetter("expectedVersion")
    void readVersion(Object value) {
        if (!(value instanceof Integer || value instanceof Long)) {
            throw new IllegalArgumentException("Expected an integer version.");
        }
        expectedVersion = ((Number) value).longValue();
    }

    @Override
    void validate() {
        super.validate();
        if (expectedVersion == null || expectedVersion < 0) {
            throw HelpException.invalid("expectedVersion", "Supply the current article version.");
        }
    }

    long expectedVersion() {
        return expectedVersion;
    }
}
