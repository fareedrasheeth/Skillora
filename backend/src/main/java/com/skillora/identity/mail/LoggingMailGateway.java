package com.skillora.identity.mail;

import com.skillora.platform.config.SkilloraProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

/**
 * Default gateway: no mail transport exists yet. With {@code skillora.mail.log-codes=true} (dev profile) the
 * message, including its one-time code, is written to the log; otherwise nothing is delivered or logged.
 */
public class LoggingMailGateway implements MailGateway {

    private static final Logger log = LoggerFactory.getLogger(LoggingMailGateway.class);
    private final boolean logCodes;

    public LoggingMailGateway(SkilloraProperties props) {
        this.logCodes = props.mail().logCodes();
    }

    @Override
    public void send(String to, String subject, String body) {
        if (logCodes) {
            log.info("[DEV MAIL] to={} subject={} body={}", to, subject, body);
        } else {
            log.warn("No mail transport configured; email '{}' was not delivered.", subject);
        }
    }
}
