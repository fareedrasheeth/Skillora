package lk.skillora.support.help;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import com.fasterxml.jackson.annotation.JsonSetter;

class ArticleCategoryWrite {
    private String name;
    private Boolean active;

    // Check the JSON types before Jackson can coerce numbers to strings or booleans.
    @JsonSetter("name")
    void readName(Object value) {
        if (!(value instanceof String text)) {
            throw new IllegalArgumentException("The category name must be text.");
        }
        name = text;
    }

    @JsonSetter("active")
    void readActive(Object value) {
        if (!(value instanceof Boolean flag)) {
            throw new IllegalArgumentException("The active flag must be a boolean.");
        }
        active = flag;
    }

    @JsonAnySetter
    void rejectUnknownField(String field, Object value) {
        throw new IllegalArgumentException("Unsupported category field.");
    }

    String name() {
        return name;
    }

    Boolean active() {
        return active;
    }

    void validate(boolean creating) {
        if (!creating && name == null && active == null) {
            throw HelpException.invalid("name", "Supply a name or active flag.");
        }
        if ((creating && name == null) || (name != null && (name.isBlank() || name.indexOf('\0') >= 0))) {
            throw HelpException.invalid("name", "Enter a category name.");
        }
    }
}
