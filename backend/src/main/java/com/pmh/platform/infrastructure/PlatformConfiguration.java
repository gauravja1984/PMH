package com.pmh.platform.infrastructure;

import com.pmh.platform.application.PlatformProbe;
import com.pmh.platform.application.PlatformStatusService;
import com.pmh.platform.security.EntraSettings;
import java.time.Clock;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

@Configuration
public class PlatformConfiguration {
    @Bean Clock clock() { return Clock.systemUTC(); }
    @Bean PlatformProbe platformProbe(JdbcTemplate jdbc) {
        return () -> {
            jdbc.queryForObject("SELECT 1", Integer.class);
            Integer count = jdbc.queryForObject(
                    "SELECT count(*) FROM flyway_schema_history WHERE success = true AND version IS NOT NULL",
                    Integer.class);
            if (count == null || count < 1) throw new IllegalStateException("Migration baseline missing");
            return count;
        };
    }
    @Bean PlatformStatusService platformStatusService(PlatformProbe probe, Clock clock,
            @Value("${pmh.security.issuer:}") String issuer, EntraSettings entra) {
        String mode = entra.supplied()
                ? (entra.enabled() ? "ENTRA_CONFIGURED_UNVERIFIED" : "ENTRA_INVALID_FAIL_CLOSED")
                : issuer.isBlank() ? "UNCONFIGURED_FAIL_CLOSED" : "OIDC_JWT";
        return new PlatformStatusService(probe, clock, mode);
    }
}
