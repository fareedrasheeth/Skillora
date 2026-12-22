package lk.skillora.support.ticket;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpHeaders;
import org.springframework.messaging.simp.SimpMessageType;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.WebSocketSession;

import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Component
class TicketSocketAccess {
    private static final String IDENTITY = TicketSocketAccess.class.getName();
    private final Map<String, WebSocketSession> sessions = new ConcurrentHashMap<>();
    private final ObjectProvider<JwtDecoder> decoders;
    private final TicketQueryService queries;

    TicketSocketAccess(ObjectProvider<JwtDecoder> decoders, TicketQueryService queries) {
        this.decoders = decoders;
        this.queries = queries;
    }

    void open(WebSocketSession session) {
        sessions.put(session.getId(), session);
    }

    void remove(String id) {
        sessions.remove(id);
    }

    boolean allowFrame(StompHeaderAccessor headers) {
        if (headers == null) {
            return false;
        }
        try {
            checkFrame(headers);
            return true;
        } catch (RuntimeException rejected) {
            close(headers.getSessionId());
            return false;
        }
    }

    private void checkFrame(StompHeaderAccessor headers) {
        if (headers.getMessageType() == SimpMessageType.HEARTBEAT) {
            return;
        }
        String sessionId = headers.getSessionId();
        switch (headers.getCommand()) {
            case CONNECT, STOMP -> {
                WebSocketSession session = sessions.get(sessionId);
                String auth = headers.getFirstNativeHeader(HttpHeaders.AUTHORIZATION);
                headers.removeNativeHeader(HttpHeaders.AUTHORIZATION);
                if (session == null || auth == null || !auth.startsWith("Bearer ")) {
                    throw denied();
                }
                Jwt token = decode(auth.substring(7));
                TicketRequester actor = TicketRequester.from(token);
                if (session.getAttributes().putIfAbsent(IDENTITY, token) != null) {
                    throw denied();
                }
                headers.setUser(() -> actor.accountId().toString());
            }
            case SUBSCRIBE -> checkParticipation(sessions.get(sessionId), headers.getDestination());
            case UNSUBSCRIBE, DISCONNECT -> { /* Cleanup only. */ }
            default -> throw denied(); // All writes go through the ticket REST API.
        }
    }

    boolean canDeliver(String sessionId, String destination) {
        WebSocketSession session = sessions.get(sessionId);
        if (session == null || !session.isOpen()) {
            return false;
        }
        try {
            checkParticipation(session, destination);
            return true;
        } catch (RuntimeException unavailable) {
            // Fail closed on revocation, expiry or an unavailable authorisation check.
            close(sessionId);
            return false;
        }
    }

    private void close(String sessionId) {
        WebSocketSession session = sessions.remove(sessionId);
        if (session != null) {
            try {
                session.close(CloseStatus.POLICY_VIOLATION);
            } catch (IOException ignored) {
                // The session has already lost access.
            }
        }
    }

    private void checkParticipation(WebSocketSession session, String destination) {
        if (session == null || destination == null || !destination.startsWith(TicketSocketConfig.TOPIC)
                || !(session.getAttributes().get(IDENTITY) instanceof Jwt original)) {
            throw denied();
        }
        String suffix = destination.substring(TicketSocketConfig.TOPIC.length());
        UUID ticketId = UUID.fromString(suffix);
        if (!ticketId.toString().equals(suffix)) {
            throw denied();
        }
        TicketRequester actor = TicketRequester.from(decode(original.getTokenValue()));
        if (!actor.accountId().toString().equals(original.getSubject())) {
            throw denied();
        }
        queries.conversationTicket(actor, ticketId);
    }

    private Jwt decode(String value) {
        JwtDecoder decoder = decoders.getIfAvailable();
        Jwt jwt = decoder == null ? null : decoder.decode(value);
        if (jwt == null || jwt.getExpiresAt() == null || !Instant.now().isBefore(jwt.getExpiresAt())) {
            throw denied();
        }
        return jwt;
    }

    private AccessDeniedException denied() {
        return new AccessDeniedException("Ticket subscription denied.");
    }
}
