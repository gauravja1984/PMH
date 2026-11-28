package com.pmh.platform;

import com.pmh.platform.infrastructure.DevelopmentDatabaseEnvironment;
import java.sql.*;
import java.util.*;
import javax.sql.DataSource;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.doReturn;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class PlatformIntegrationTest {
    private static final String SCHEMA = "pmh_test_" + UUID.randomUUID().toString().replace("-", "");
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired Flyway flyway;
    @Autowired DataSource dataSource;
    @MockitoBean JwtDecoder decoder;

    @DynamicPropertySource
    static void database(DynamicPropertyRegistry registry) {
        String jdbcUrl = System.getenv("PMH_TEST_JDBC_URL");
        Map<String, Object> bridge;
        if (jdbcUrl != null) {
            bridge = Map.of("spring.datasource.url", jdbcUrl,
                    "spring.datasource.username", System.getenv().getOrDefault("PMH_DB_USERNAME", "pmh"),
                    "spring.datasource.password", System.getenv().getOrDefault("PMH_DB_PASSWORD", ""));
        } else {
            String raw = System.getenv("DATABASE_URL");
            if (raw == null) throw new IllegalStateException("Real PostgreSQL is required; set PMH_TEST_JDBC_URL or development DATABASE_URL");
            bridge = DevelopmentDatabaseEnvironment.parse(raw);
        }
        String url = bridge.get("spring.datasource.url").toString().replaceAll("([?&])currentSchema=[^&]*", "$1")
                .replace("?&", "?").replaceAll("[?&]$", "");
        registry.add("spring.datasource.url", () -> url + (url.contains("?") ? "&" : "?") + "currentSchema=" + SCHEMA);
        registry.add("spring.datasource.username", () -> bridge.get("spring.datasource.username"));
        registry.add("spring.datasource.password", () -> bridge.getOrDefault("spring.datasource.password", ""));
        registry.add("spring.jpa.properties.hibernate.default_schema", () -> SCHEMA);
        registry.add("spring.flyway.enabled", () -> true);
        registry.add("spring.flyway.schemas", () -> SCHEMA);
        registry.add("spring.flyway.default-schema", () -> SCHEMA);
        registry.add("logging.level.root", () -> "ERROR");
        registry.add("spring.main.banner-mode", () -> "off");
        registry.add("pmh.security.issuer", () -> "");
        registry.add("pmh.security.entra.tenant-id", () -> "");
        registry.add("pmh.security.entra.client-id", () -> "");
        registry.add("pmh.security.entra.api-client-id", () -> "");
        registry.add("pmh.security.entra.scope", () -> "");
    }

    @BeforeEach void rejectUnverifiedBearer() {
        when(decoder.decode(anyString())).thenThrow(new BadJwtException("Rejected test token"));
    }
    @Test void publicAuthConfigurationContainsNoTokensOrSecretsAndIsNotCached() throws Exception {
        mvc.perform(get("/v1/platform/auth-configuration"))
                .andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.provider").value("MICROSOFT_ENTRA"))
                .andExpect(jsonPath("$.state").value("UNCONFIGURED"))
                .andExpect(jsonPath("$.enabled").value(false))
                .andExpect(jsonPath("$.clientId").value(""))
                .andExpect(jsonPath("$.authority").value(""))
                .andExpect(jsonPath("$.errors").isArray())
                .andExpect(jsonPath("$.accessToken").doesNotExist())
                .andExpect(jsonPath("$.clientSecret").doesNotExist());
    }
    @AfterAll void cleanupOnlyOwnedTestSchema() throws Exception {
        if (!SCHEMA.matches("pmh_test_[a-f0-9]{32}")) throw new IllegalStateException("Invalid test schema");
        try (Connection connection = dataSource.getConnection(); Statement statement = connection.createStatement()) {
            statement.execute("DROP SCHEMA " + SCHEMA + " CASCADE");
        }
    }
    @Test void liveStatusUsesActualPostgresAndMigrations() throws Exception {
        mvc.perform(get("/v1/platform/status"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.database").value("UP"))
                .andExpect(jsonPath("$.migrations").value(1))
                .andExpect(jsonPath("$.businessModulesEnabled").value(false));
    }
    @Test void migrationIsRepeatableAndValidates() {
        flyway.validate();
        assertThat(flyway.migrate().migrationsExecuted).isZero();
    }
    @Test void anonymousContextIs401ProblemWithCorrelation() throws Exception {
        mvc.perform(get("/v1/platform/context").header("X-Correlation-ID", "foundation-test"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith("application/problem+json"))
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.correlationId").value("foundation-test"))
                .andExpect(header().string("X-Correlation-ID", "foundation-test"));
    }
    @Test void malformedTokenRejected() throws Exception {
        mvc.perform(get("/v1/platform/context").header("Authorization", "Bearer invalid"))
                .andExpect(status().isUnauthorized());
    }
    @Test void authenticatedContextReturnsValidatedSubject() throws Exception {
        mvc.perform(get("/v1/platform/context").with(jwt().jwt(j -> j.subject("synthetic-checker"))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.subject").value("synthetic-checker"));
    }
    @Test void lowPrivilegeCannotUseDiagnosticsOrMetrics() throws Exception {
        mvc.perform(post("/v1/platform/diagnostics").with(jwt()).contentType("application/json").content("{\"label\":\"probe\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(get("/actuator/metrics").with(jwt())).andExpect(status().isForbidden());
    }
    @Test void administratorCanValidateButCannotSubmitInvalidInput() throws Exception {
        var admin = jwt().authorities(new SimpleGrantedAuthority("ROLE_PLATFORM_ADMIN"));
        mvc.perform(post("/v1/platform/diagnostics").with(admin).contentType("application/json").content("{\"label\":\"probe\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.label").value("probe"));
        mvc.perform(post("/v1/platform/diagnostics").with(admin).contentType("application/json").content("{\"label\":\" \"}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.detail").value("Request failed validation"));
        mvc.perform(post("/v1/platform/diagnostics").with(admin).contentType("application/json").content("invalid"))
                .andExpect(status().isBadRequest());
    }
    @Test void documentsAreWhitelistedAndContractServed() throws Exception {
        mvc.perform(get("/v1/platform/documentation/README")).andExpect(status().isOk())
                .andExpect(content().string(org.hamcrest.Matchers.containsString("Phase 0")));
        mvc.perform(get("/v1/platform/documentation/SECRET")).andExpect(status().isNotFound());
        mvc.perform(get("/openapi.yaml")).andExpect(status().isOk())
                .andExpect(content().string(org.hamcrest.Matchers.containsString("/v1/platform/context")));
    }
    @Test void swaggerExplorerLoadsStaticAuthoritativeContract() throws Exception {
        mvc.perform(get("/swagger-ui/index.html")).andExpect(status().isOk())
                .andExpect(content().string(org.hamcrest.Matchers.containsString("Swagger UI")));
        mvc.perform(get("/v3/api-docs/swagger-config")).andExpect(status().isOk())
                .andExpect(jsonPath("$.url").value("/api/openapi.yaml"));
        mvc.perform(get("/swagger-ui/swagger-ui.css")).andExpect(status().isOk());
        mvc.perform(get("/v3/api-docs")).andExpect(status().isUnauthorized());
    }
    @Test void publicHealthButPrivateMetricsAndBusinessRoutes() throws Exception {
        mvc.perform(get("/healthz")).andExpect(status().isOk());
        mvc.perform(get("/actuator/health/readiness")).andExpect(status().isOk());
        mvc.perform(get("/actuator/metrics")).andExpect(status().isUnauthorized());
        mvc.perform(get("/v1/relationships")).andExpect(status().isUnauthorized());
    }
    @Test void securityHeadersPresentAndNoSessions() throws Exception {
        mvc.perform(get("/healthz")).andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().exists("Content-Security-Policy"))
                .andExpect(header().doesNotExist("Set-Cookie"));
    }
    @Test void realFilterMapsOnlyAllowlistedRoleSyntax() throws Exception {
        doReturn(Jwt.withTokenValue("fixture-admin")
                .header("alg", "RS256").subject("synthetic-admin").claim("roles", List.of("PLATFORM_ADMIN")).build())
                .when(decoder).decode("fixture-admin");
        mvc.perform(post("/v1/platform/diagnostics").header("Authorization", "Bearer fixture-admin")
                .contentType("application/json").content("{\"label\":\"role-converter-check\"}"))
                .andExpect(status().isOk());
        doReturn(Jwt.withTokenValue("fixture-user")
                .header("alg", "RS256").subject("synthetic-user").claim("roles", List.of("platform_admin")).build())
                .when(decoder).decode("fixture-user");
        mvc.perform(post("/v1/platform/diagnostics").header("Authorization", "Bearer fixture-user")
                .contentType("application/json").content("{\"label\":\"role-converter-check\"}"))
                .andExpect(status().isForbidden());
    }
    @Test void methodMismatchRetains405AndOversizedCorrelationIsReplaced() throws Exception {
        mvc.perform(post("/v1/platform/status").with(jwt()))
                .andExpect(status().isMethodNotAllowed()).andExpect(jsonPath("$.status").value(405));
        mvc.perform(get("/healthz").header("X-Correlation-ID", "x".repeat(200)))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Correlation-ID",
                        org.hamcrest.Matchers.matchesPattern("[a-f0-9-]{36}")));
    }
    @Test void rejectsInvalidOutboxStateAndForeignKey() {
        assertThatThrownBy(() -> jdbc.update("INSERT INTO outbox_event(id,aggregate_id,aggregate_type,event_type,payload,correlation_id,created_by,updated_by,attempts) VALUES(?,?,'platform','test','{}','test','test','test',-1)",
                UUID.randomUUID(), UUID.randomUUID())).isInstanceOf(org.springframework.dao.DataIntegrityViolationException.class);
        assertThatThrownBy(() -> jdbc.update("INSERT INTO consumer_receipt(event_id,consumer_name) VALUES(?,'test')", UUID.randomUUID()))
                .isInstanceOf(org.springframework.dao.DataIntegrityViolationException.class);
    }
    @Test void receiptDeduplicatesAndPreventsOrphanedEvents() {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO outbox_event(id,aggregate_id,aggregate_type,event_type,payload,correlation_id,created_by,updated_by) VALUES(?,?,'platform','test','{}','test','test','test')", id, UUID.randomUUID());
        jdbc.update("INSERT INTO consumer_receipt(event_id,consumer_name) VALUES(?,'test')", id);
        assertThatThrownBy(() -> jdbc.update("INSERT INTO consumer_receipt(event_id,consumer_name) VALUES(?,'test')", id))
                .isInstanceOf(org.springframework.dao.DataIntegrityViolationException.class);
        assertThatThrownBy(() -> jdbc.update("DELETE FROM outbox_event WHERE id=?", id))
                .isInstanceOf(org.springframework.dao.DataIntegrityViolationException.class);
    }
}
