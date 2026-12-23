package lk.skillora.support.help;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import com.fasterxml.jackson.annotation.JsonSetter;

import java.util.UUID;

class TemplateWrite {
    private String title;
    private String body;
    private UUID categoryId;
    private Boolean active;
    private Long expectedVersion;

    @JsonSetter("title")
    void readTitle(Object value) {
        title = text(value);
    }

    @JsonSetter("body")
    void readBody(Object value) {
        body = text(value);
    }

    @JsonSetter("categoryId")
    void readCategory(Object value) {
        String input = text(value);
        categoryId = UUID.fromString(input);
        if (!categoryId.toString().equalsIgnoreCase(input)) {
            throw new IllegalArgumentException("Use a full ticket category UUID.");
        }
    }

    @JsonSetter("active")
    void readActive(Object value) {
        if (!(value instanceof Boolean flag)) throw new IllegalArgumentException("Expected a boolean.");
        active = flag;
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
        throw new IllegalArgumentException("Unsupported template field.");
    }

    private static String text(Object value) {
        if (!(value instanceof String text)) throw new IllegalArgumentException("Expected a string.");
        return text;
    }

    void validate(boolean creating) {
        if (creating || title != null) requireText("title", title);
        if (creating || body != null) requireText("body", body);
        if (creating) {
            if (categoryId == null) throw HelpException.invalid("categoryId", "Choose a ticket category.");
            if (active == null) throw HelpException.invalid("active", "Choose whether to activate this template.");
            if (expectedVersion != null) throw HelpException.invalid("expectedVersion", "Omit the version on creation.");
        } else {
            if (expectedVersion == null || expectedVersion < 0) {
                throw HelpException.invalid("expectedVersion", "Supply the current template version.");
            }
            if (title == null && body == null && active == null && categoryId == null) {
                throw HelpException.invalid("template", "Supply at least one change.");
            }
        }
    }

    private void requireText(String field, String value) {
        if (value == null || value.isBlank() || value.indexOf('\0') >= 0) {
            throw HelpException.invalid(field, "Enter nonblank text without null characters.");
        }
    }

    String title() {
        return title;
    }

    String body() {
        return body;
    }

    UUID categoryId() {
        return categoryId;
    }

    Boolean active() {
        return active;
    }

    long expectedVersion() {
        return expectedVersion;
    }
}
