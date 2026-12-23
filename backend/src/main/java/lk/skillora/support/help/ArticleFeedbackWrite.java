package lk.skillora.support.help;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import com.fasterxml.jackson.annotation.JsonSetter;

class ArticleFeedbackWrite {
    private Boolean helpful;
    private Integer revision;

    @JsonSetter("helpful")
    void readHelpful(Object value) {
        if (!(value instanceof Boolean flag)) {
            throw new IllegalArgumentException("Expected a boolean.");
        }
        helpful = flag;
    }

    @JsonSetter("revision")
    void readRevision(Object value) {
        if (!(value instanceof Integer number) || number < 1) {
            throw new IllegalArgumentException("Expected a positive revision number.");
        }
        revision = number;
    }

    @JsonAnySetter
    void rejectUnknownField(String field, Object value) {
        throw new IllegalArgumentException("Unsupported feedback field.");
    }

    boolean helpful() {
        if (helpful == null) {
            throw HelpException.invalid("helpful", "Choose whether the article helped.");
        }
        return helpful;
    }

    Integer revision() {
        return revision;
    }
}
