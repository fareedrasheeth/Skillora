package lk.skillora;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestPropertySource;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:skillora;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE",
        "spring.datasource.username=sa",
        "spring.datasource.password="
})
class SkilloraApplicationTest {

    @Test
    void startsWebServer(@LocalServerPort int port) {
        assertThat(port).isPositive();
    }

    @Test
    void migrationSeedsPlatformRoles(@Autowired JdbcTemplate jdbc) {
        assertThat(jdbc.queryForList("SELECT name FROM platform_role", String.class))
                .containsExactlyInAnyOrder("CUSTOMER", "PROFESSIONAL", "COMPANY",
                        "CUSTOMER_SUPPORT_OFFICER", "ADMINISTRATOR");
    }
}
