package com.skillora.identity.mail;

import com.skillora.platform.config.SkilloraProperties;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class MailConfig {

    @Bean
    @ConditionalOnMissingBean(MailGateway.class)
    public MailGateway mailGateway(SkilloraProperties props) {
        return new LoggingMailGateway(props);
    }
}
