package com.skillora.platform.config;

import com.skillora.platform.web.CurrentAccountArgumentResolver;
import java.time.Clock;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.AnnotatedElementUtils;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.method.HandlerTypePredicate;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.servlet.config.annotation.PathMatchConfigurer;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class PlatformConfig implements WebMvcConfigurer {

    private final SkilloraProperties properties;
    private final CurrentAccountArgumentResolver currentAccountResolver;

    public PlatformConfig(SkilloraProperties properties, CurrentAccountArgumentResolver currentAccountResolver) {
        this.properties = properties;
        this.currentAccountResolver = currentAccountResolver;
    }

    /** All timestamps come from this UTC clock; tests may replace it. */
    @Bean
    public Clock clock() {
        return Clock.systemUTC();
    }

    /**
     * Every {@code @RestController} under {@code com.skillora} is mounted below {@code /api/v1}.
     * Controllers therefore declare relative paths such as {@code @RequestMapping("/professionals")}.
     */
    @Override
    public void configurePathMatch(PathMatchConfigurer configurer) {
        configurer.addPathPrefix(properties.apiPrefix(),
                HandlerTypePredicate.forAnnotation(RestController.class).and(
                        HandlerTypePredicate.forBasePackage("com.skillora")));
    }

    @Override
    public void addArgumentResolvers(List<HandlerMethodArgumentResolver> resolvers) {
        resolvers.add(currentAccountResolver);
    }
}
