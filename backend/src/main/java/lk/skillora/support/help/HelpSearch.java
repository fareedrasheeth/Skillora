package lk.skillora.support.help;

import java.util.Locale;

final class HelpSearch {
    private HelpSearch() {
    }

    // Use with LIKE ... ESCAPE '!' so user-entered percent and underscore match literally.
    static String pattern(String query) {
        if (query.indexOf('\0') >= 0) {
            throw HelpException.invalid("q", "Remove null characters.");
        }
        String text = query.strip().toLowerCase(Locale.ROOT);
        return "%" + text.replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%";
    }
}
