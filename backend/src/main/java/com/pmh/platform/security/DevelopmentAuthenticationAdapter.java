package com.pmh.platform.security;

import java.net.URI;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.context.annotation.*;
import org.springframework.security.oauth2.jwt.*;

/**
 * Explicit local-development IdP adapter, never an unsigned-token or header bypass.
 * The developer runs a separate OIDC/JWKS fixture on loopback.
 */
@Configuration
@Profile("dev-auth")
@ConditionalOnWebApplication
public class DevelopmentAuthenticationAdapter {
    @Bean
    JwtDecoder developmentJwtDecoder(@Value("${pmh.security.issuer}") String issuer,
            @Value("${pmh.security.audience}") String audience,
            @Value("${PMH_DEV_JWKS_URI}") String jwksUri, EntraSettings entra) {
        if (entra.supplied()) throw new IllegalStateException("dev-auth cannot be combined with Entra settings");
        requireLoopback(issuer);
        requireLoopback(jwksUri);
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withJwkSetUri(jwksUri).build();
        decoder.setJwtValidator(SecurityConfiguration.validators(issuer, audience));
        return decoder;
    }

    public static void requireLoopback(String raw) {
        URI uri = URI.create(raw);
        if (!"http".equals(uri.getScheme())
                || !java.util.Set.of("127.0.0.1", "localhost", "[::1]").contains(uri.getHost())) {
            throw new IllegalArgumentException("Development identity endpoints must use loopback HTTP");
        }
    }
}
