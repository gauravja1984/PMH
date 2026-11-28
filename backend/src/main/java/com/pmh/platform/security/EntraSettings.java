package com.pmh.platform.security;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** Public identifiers only. Invalid/partial configuration never enables authentication. */
@Component
public record EntraSettings(String tenantId, String clientId, String apiClientId, String scope) {
    public EntraSettings(
            @Value("${pmh.security.entra.tenant-id:}") String tenantId,
            @Value("${pmh.security.entra.client-id:}") String clientId,
            @Value("${pmh.security.entra.api-client-id:}") String apiClientId,
            @Value("${pmh.security.entra.scope:}") String scope) {
        this.tenantId = tenantId.trim().toLowerCase(Locale.ROOT);
        this.clientId = clientId.trim().toLowerCase(Locale.ROOT);
        this.apiClientId = apiClientId.trim().toLowerCase(Locale.ROOT);
        this.scope = scope.trim();
    }

    public boolean supplied() {
        return !tenantId.isEmpty() || !clientId.isEmpty() || !apiClientId.isEmpty() || !scope.isEmpty();
    }

    public List<String> errors() {
        var errors = new ArrayList<String>();
        if (!guid(tenantId)) errors.add("PMH_ENTRA_TENANT_ID must be an Entra-issued tenant GUID.");
        if (!guid(clientId)) errors.add("PMH_ENTRA_SPA_CLIENT_ID must be an Entra-issued application GUID.");
        if (!guid(apiClientId)) errors.add("PMH_ENTRA_API_CLIENT_ID must be an Entra-issued application GUID.");
        if (guid(clientId) && clientId.equals(apiClientId)) errors.add("Frontend and API registrations must be separate.");
        if (!scope.matches("api://" + java.util.regex.Pattern.quote(apiClientId) + "/[A-Za-z][A-Za-z0-9._-]{0,79}")) {
            errors.add("PMH_ENTRA_API_SCOPE must be api://<API-client-ID>/<delegated-scope-name>.");
        }
        return List.copyOf(errors);
    }

    private static boolean guid(String value) {
        return value.matches("[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}")
                && !value.equals("00000000-0000-0000-0000-000000000000");
    }

    public boolean enabled() { return supplied() && errors().isEmpty(); }
    public String state() { return !supplied() ? "UNCONFIGURED" : enabled() ? "READY" : "INVALID"; }
    public String authority() { return "https://login.microsoftonline.com/" + tenantId; }
    public String issuer() { return authority() + "/v2.0"; }
    public String jwksUri() { return authority() + "/discovery/v2.0/keys"; }
    public String scopeName() { return scope.substring(scope.lastIndexOf('/') + 1); }
}
