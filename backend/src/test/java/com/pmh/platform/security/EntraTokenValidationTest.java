package com.pmh.platform.security;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import java.time.Instant;
import java.util.Date;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.jwt.*;
import static org.assertj.core.api.Assertions.*;

class EntraTokenValidationTest {
    private final EntraSettings settings = EntraSettingsTest.valid();
    private final RSAKey key;
    private final NimbusJwtDecoder decoder;

    EntraTokenValidationTest() throws Exception {
        key = new RSAKeyGenerator(2048).keyID("synthetic-entra-only").generate();
        decoder = NimbusJwtDecoder.withPublicKey(key.toRSAPublicKey()).build();
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                SecurityConfiguration.validators(settings.issuer(), settings.apiClientId()),
                new EntraTokenValidator(settings)));
    }

    private String token(Map<String, Object> overrides, RSAKey signingKey) throws Exception {
        var claims = new JWTClaimsSet.Builder().issuer(settings.issuer()).subject("synthetic-subject")
                .audience(settings.apiClientId()).issueTime(Date.from(Instant.now().minusSeconds(10)))
                .expirationTime(Date.from(Instant.now().plusSeconds(300)))
                .claim("tid", settings.tenantId()).claim("ver", "2.0")
                .claim("azp", settings.clientId()).claim("scp", settings.scopeName());
        overrides.forEach(claims::claim);
        var jwt = new SignedJWT(new JWSHeader.Builder(JWSAlgorithm.RS256).keyID(key.getKeyID()).build(), claims.build());
        jwt.sign(new RSASSASigner(signingKey));
        return jwt.serialize();
    }

    @Test void acceptsSignedDelegatedApiToken() throws Exception {
        assertThat(decoder.decode(token(Map.of("roles", java.util.List.of("PLATFORM_ADMIN")), key)).getSubject())
                .isEqualTo("synthetic-subject");
    }

    static java.util.stream.Stream<Map<String, Object>> invalidClaims() {
        return java.util.stream.Stream.of(
                Map.of("tid", EntraSettingsTest.SPA),
                Map.of("azp", EntraSettingsTest.API),
                Map.of("ver", "1.0"),
                Map.of("scp", "access_as_user_extra"),
                Map.of("scp", ""),
                Map.of("aud", "00000003-0000-0000-c000-000000000000"),
                Map.of("aud", EntraSettingsTest.SPA),
                Map.of("iss", "https://login.microsoftonline.com/common/v2.0"),
                Map.of("exp", Date.from(Instant.now().minusSeconds(600))),
                Map.of("nbf", Date.from(Instant.now().plusSeconds(600))));
    }

    @ParameterizedTest @MethodSource("invalidClaims")
    void rejectsIncorrectTenantClientVersionScopeAudienceIssuerOrTime(Map<String, Object> overrides) {
        assertThatThrownBy(() -> decoder.decode(token(overrides, key))).isInstanceOf(JwtException.class);
    }

    @Test void rejectsForgedSignature() throws Exception {
        RSAKey other = new RSAKeyGenerator(2048).generate();
        assertThatThrownBy(() -> decoder.decode(token(Map.of(), other))).isInstanceOf(JwtException.class);
    }

    @Test void rejectsAppOnlyAndIdTokensWithoutDelegatedScope() {
        Jwt appOnly = Jwt.withTokenValue("synthetic").header("alg", "RS256").subject("synthetic")
                .claim("tid", settings.tenantId()).claim("azp", settings.clientId())
                .claim("ver", "2.0").claim("roles", java.util.List.of("PLATFORM_ADMIN")).build();
        assertThat(new EntraTokenValidator(settings).validate(appOnly).hasErrors()).isTrue();
    }
}
