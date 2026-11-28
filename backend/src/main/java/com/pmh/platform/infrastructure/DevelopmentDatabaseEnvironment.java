package com.pmh.platform.infrastructure;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.Ordered;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

/**
 * Workspace-only environment bridge. Never logs connection information.
 * Standard PMH_JDBC_* settings take priority and require no bridge.
 */
public final class DevelopmentDatabaseEnvironment implements EnvironmentPostProcessor, Ordered {
    @Override
    public void postProcessEnvironment(ConfigurableEnvironment env, SpringApplication application) {
        if (env.matchesProfiles("dev", "migrate", "integration", "dev-auth")
                && env.matchesProfiles("prod", "production")) {
            throw new IllegalStateException("Development and production profiles cannot be combined");
        }
        if (!env.matchesProfiles("dev", "migrate", "integration")) return;
        if (env.getProperty("PMH_JDBC_URL") != null) return;
        String raw = env.getProperty("DATABASE_URL");
        if (raw == null || raw.isBlank()) return;
        Map<String, Object> values = parse(raw);
        env.getPropertySources().addFirst(new MapPropertySource("developmentDatabaseBridge", values));
    }

    public static Map<String, Object> parse(String raw) {
        try {
            URI uri = URI.create(raw);
            if (!Set.of("postgresql", "postgres").contains(uri.getScheme())) {
                throw new IllegalArgumentException("Invalid database protocol");
            }
            Map<String, Object> result = new HashMap<>();
            String query = uri.getRawQuery();
            String options = query == null || query.isBlank() ? "" : query + "&";
            result.put("spring.datasource.url", "jdbc:postgresql://" + uri.getHost()
                    + ":" + (uri.getPort() == -1 ? 5432 : uri.getPort()) + uri.getRawPath()
                    + "?" + options + "currentSchema=pmh");
            if (uri.getRawUserInfo() != null) {
                String[] credentials = uri.getRawUserInfo().split(":", 2);
                result.put("spring.datasource.username", decode(credentials[0]));
                if (credentials.length == 2) result.put("spring.datasource.password", decode(credentials[1]));
            }
            return result;
        } catch (RuntimeException ignored) {
            throw new IllegalArgumentException("Invalid development database configuration");
        }
    }

    private static String decode(String value) {
        return URLDecoder.decode(value, StandardCharsets.UTF_8);
    }

    @Override public int getOrder() { return Ordered.LOWEST_PRECEDENCE; }
}
