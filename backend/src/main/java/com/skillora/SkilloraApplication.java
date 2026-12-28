package com.skillora;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

/**
 * Modular monolith entry point. Each module lives in its own package under {@code com.skillora}
 * (platform, identity, files, notifications, audit, and later professional, career, support, ...).
 * Component scanning, entity scanning and repository scanning all start here, so a new module
 * only needs to add its package below {@code com.skillora}.
 */
@SpringBootApplication
@ConfigurationPropertiesScan
public class SkilloraApplication {
    public static void main(String[] args) {
        SpringApplication.run(SkilloraApplication.class, args);
    }
}
