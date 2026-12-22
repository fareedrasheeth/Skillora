package lk.skillora.support.help;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import com.fasterxml.jackson.annotation.JsonSetter;

import java.util.UUID;

class ArticleWrite {
    private String title;
    private UUID categoryId;
    private String content;

    @JsonSetter("title")
    void readTitle(Object value) {
        title = requireText(value);
    }

    @JsonSetter("categoryId")
    void readCategoryId(Object value) {
        String text = requireText(value);
        categoryId = UUID.fromString(text);
        if (!categoryId.toString().equalsIgnoreCase(text)) {
            throw new IllegalArgumentException("Use a full category UUID.");
        }
    }

    @JsonSetter("content")
    void readContent(Object value) {
        content = requireText(value);
    }

    @JsonAnySetter
    void rejectUnknownField(String field, Object value) {
        throw new IllegalArgumentException("Unsupported article field.");
    }

    private static String requireText(Object value) {
        if (!(value instanceof String text)) {
            throw new IllegalArgumentException("Expected a text value.");
        }
        return text;
    }

    void validate() {
        if (title == null || title.isBlank() || title.indexOf('\0') >= 0) {
            throw HelpException.invalid("title", "Enter an article title without null characters.");
        }
        if (content == null || content.isBlank() || content.indexOf('\0') >= 0) {
            throw HelpException.invalid("content", "Enter article content without null characters.");
        }
        if (categoryId == null) {
            throw HelpException.invalid("categoryId", "Choose an active article category.");
        }
    }

    String title() {
        return title;
    }

    UUID categoryId() {
        return categoryId;
    }

    String content() {
        return content;
    }
}
