package com.pmh.platform.api;

import com.pmh.platform.application.PlatformStatusService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
public class PlatformController {
    private static final Set<String> DOCUMENTS = Set.of("README", "PRODUCT_REQUIREMENTS",
            "SOLUTION_ARCHITECTURE", "ARCHITECTURE_DECISIONS", "DEVELOPMENT_PLAN", "DEVELOPMENT_STATUS",
            "DATABASE_DESIGN", "ENTITY_RELATIONSHIP_DIAGRAM", "API_SPECIFICATION", "API_INTEGRATION_GUIDE",
            "MICRO_FRONTEND_GUIDE", "RULE_ENGINE_DESIGN", "DOCUMENT_RULES_SPECIFICATION",
            "COVENANT_ENGINE_SPECIFICATION", "SECURITY_DESIGN", "TESTING_STRATEGY",
            "DEPLOYMENT_GUIDE", "KNOWN_ISSUES", "CHANGELOG", "ENTRA_SSO_SETUP");
    private final PlatformStatusService service;
    private final PlatformMapper mapper;

    public PlatformController(PlatformStatusService service, PlatformMapper mapper) {
        this.service = service;
        this.mapper = mapper;
    }

    @GetMapping("/healthz")
    Map<String, String> health() { return Map.of("status", "ok"); }

    @GetMapping("/v1/platform/status")
    PlatformStatusResponse status() {
        try { return mapper.toResponse(service.snapshot()); }
        catch (RuntimeException ignored) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Platform dependency unavailable");
        }
    }

    @GetMapping("/v1/platform/context")
    Map<String, Object> context(Authentication authentication) {
        List<String> roles = authentication.getAuthorities().stream().map(Object::toString).toList();
        return Map.of("subject", authentication.getName(), "roles", roles, "authenticationMode", "OIDC_JWT");
    }

    @GetMapping(value = "/v1/platform/documentation/{name}", produces = MediaType.TEXT_PLAIN_VALUE)
    String documentation(@PathVariable String name) throws IOException {
        if (!DOCUMENTS.contains(name)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Documentation not found");
        ClassPathResource resource = new ClassPathResource("documentation/" + name + ".md");
        if (!resource.exists()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Documentation not found");
        return resource.getContentAsString(StandardCharsets.UTF_8);
    }

    public record DiagnosticInput(@NotBlank @Size(max = 80) String label) {}

    @PostMapping("/v1/platform/diagnostics")
    @PreAuthorize("hasRole('PLATFORM_ADMIN')")
    DiagnosticInput diagnostics(@Valid @RequestBody DiagnosticInput request) { return request; }
}
