package lk.skillora.support.help;

import java.util.List;

public record HelpPage<T>(List<T> items, int page, int size, long totalItems) {
    public static int offset(int page, int size) {
        if (size < 1 || size > 100) {
            throw HelpException.invalid("size", "Choose a page size between 1 and 100.");
        }
        if (page < 0 || page > Integer.MAX_VALUE / size) {
            throw HelpException.invalid("page", "Choose a valid page starting at zero.");
        }
        return page * size;
    }
}
