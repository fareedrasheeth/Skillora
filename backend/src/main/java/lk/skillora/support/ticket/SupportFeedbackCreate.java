package lk.skillora.support.ticket;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import com.fasterxml.jackson.annotation.JsonSetter;

class SupportFeedbackCreate {
    private int rating;
    private String comment;

    @JsonSetter("rating")
    void readRating(Object value) {
        if (!(value instanceof Integer number)) {
            throw new IllegalArgumentException("Rating must be an integer.");
        }
        rating = number;
    }

    @JsonSetter("comment")
    void readComment(Object value) {
        if (value != null && !(value instanceof String)) {
            throw new IllegalArgumentException("Comment must be text.");
        }
        comment = (String) value;
    }

    @JsonAnySetter
    void unknown(String name, Object value) {
        throw new IllegalArgumentException("Unexpected feedback field.");
    }

    int rating() {
        if (rating < 1 || rating > 5) {
            throw TicketIntakeException.invalid("rating", "Choose a rating from 1 to 5.");
        }
        return rating;
    }

    String comment() {
        if (comment != null && comment.indexOf('\0') >= 0) {
            throw TicketIntakeException.invalid("comment", "Remove null characters from the comment.");
        }
        return comment == null || comment.isBlank() ? null : comment.strip();
    }
}
