package com.pmh.platform;

import java.util.*;
import org.junit.jupiter.api.Test;
import org.yaml.snakeyaml.Yaml;
import static org.assertj.core.api.Assertions.*;

/** Contract structure checks complement executable MockMvc response/security tests. */
class ApiContractTest {
    @Test @SuppressWarnings("unchecked")
    void publishedContractMatchesFoundationOperationsAndRequiredRecordFields() throws Exception {
        try (var input = getClass().getResourceAsStream("/static/openapi.yaml")) {
            assertThat(input).isNotNull();
            Map<String, Object> spec = new Yaml().load(input);
            assertThat(spec.get("openapi")).isEqualTo("3.1.0");
            var paths = (Map<String, Object>) spec.get("paths");
            assertThat(paths.keySet()).containsExactlyInAnyOrder(
                    "/healthz", "/v1/platform/status", "/v1/platform/context",
                    "/v1/platform/documentation/{name}", "/v1/platform/diagnostics", "/v1/platform/auth-configuration");
            var authConfig = (Map<String, Object>) ((Map<String, Object>) paths.get("/v1/platform/auth-configuration")).get("get");
            assertThat((List<?>) authConfig.get("security")).isEmpty();
            var context = (Map<String, Object>) ((Map<String, Object>) paths.get("/v1/platform/context")).get("get");
            assertThat((List<?>) context.get("security")).hasSize(1);
            var components = (Map<String, Object>) spec.get("components");
            var schemas = (Map<String, Object>) components.get("schemas");
            var status = (Map<String, Object>) schemas.get("PlatformStatus");
            assertThat((List<String>) status.get("required")).containsExactlyInAnyOrder(
                    "application", "phase", "checkedAt", "database", "migrations",
                    "backend", "securityMode", "businessModulesEnabled");
            var problem = (Map<String, Object>) schemas.get("Problem");
            assertThat((List<String>) problem.get("required")).contains(
                    "status", "detail", "instance", "correlationId");
        }
    }
}
