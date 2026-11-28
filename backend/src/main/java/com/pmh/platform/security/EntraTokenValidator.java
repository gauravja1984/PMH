package com.pmh.platform.security;

import java.util.Arrays;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;

/** Restricts Entra authentication to delegated API access from this tenant and frontend. */
public final class EntraTokenValidator implements OAuth2TokenValidator<Jwt> {
    private final EntraSettings settings;

    public EntraTokenValidator(EntraSettings settings) { this.settings = settings; }

    @Override
    public OAuth2TokenValidatorResult validate(Jwt token) {
        String scopes = token.getClaimAsString("scp");
        boolean valid = "2.0".equals(token.getClaimAsString("ver"))
                && settings.tenantId().equals(token.getClaimAsString("tid"))
                && settings.clientId().equals(token.getClaimAsString("azp"))
                && scopes != null && Arrays.asList(scopes.split(" +")).contains(settings.scopeName());
        return valid ? OAuth2TokenValidatorResult.success()
                : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token",
                        "Delegated PMH access token required", null));
    }
}
