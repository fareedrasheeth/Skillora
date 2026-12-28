package lk.skillora.support.ticket;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

import java.time.Duration;
import java.util.Map;

@ConfigurationProperties("support.timing")
record TicketTargets(Map<TicketPriority, Target> targets, int upcomingPercent) {
    TicketTargets {
        if (targets == null || targets.size() != TicketPriority.values().length
                || upcomingPercent < 1 || upcomingPercent > 100) {
            throw new IllegalArgumentException("Configure positive targets for every priority and 1–100% warning time.");
        }
        targets = Map.copyOf(targets);
    }

    record Target(Duration response, Duration resolution) {
        Target {
            if (response == null || resolution == null || !response.isPositive() || !resolution.isPositive()) {
                throw new IllegalArgumentException("Response and resolution targets must be positive.");
            }
        }
    }

    @Configuration(proxyBeanMethods = false)
    @EnableConfigurationProperties(TicketTargets.class)
    static class ConfigurationBinding {}
}
