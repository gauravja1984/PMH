package com.pmh.platform.api;

import com.pmh.platform.security.EntraSettings;
import java.util.List;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AuthConfigurationController {
    private final EntraSettings settings;

    public AuthConfigurationController(EntraSettings settings) { this.settings = settings; }

    public record AuthConfiguration(String provider, String state, boolean enabled, String tenantId,
            String clientId, String authority, String scope, List<String> errors) {}

    @GetMapping("/v1/platform/auth-configuration")
    ResponseEntity<AuthConfiguration> configuration() {
        boolean enabled = settings.enabled();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new AuthConfiguration(
                "MICROSOFT_ENTRA", settings.state(), enabled, enabled ? settings.tenantId() : "",
                enabled ? settings.clientId() : "", enabled ? settings.authority() : "",
                enabled ? settings.scope() : "", settings.errors()));
    }
}
