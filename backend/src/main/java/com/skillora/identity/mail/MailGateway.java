package com.skillora.identity.mail;

/** Outbound email port. Replace the bean with a real SMTP/provider implementation when one is chosen. */
public interface MailGateway {
    void send(String to, String subject, String body);
}
