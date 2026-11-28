package com.pmh.platform;

import com.nimbusds.jose.*;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.*;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.*;
import com.pmh.platform.security.SecurityConfiguration;
import java.time.Instant;
import java.util.Date;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.*;
import static org.assertj.core.api.Assertions.*;

class JwtValidationTest {
    private static final String ISSUER = "https://identity.example.test/pmh";
    private final RSAKey key;
    private final NimbusJwtDecoder decoder;

    JwtValidationTest() throws Exception {
        key = new RSAKeyGenerator(2048).keyID("test-only").generate();
        decoder = NimbusJwtDecoder.withPublicKey(key.toRSAPublicKey()).build();
        decoder.setJwtValidator(SecurityConfiguration.validators(ISSUER, "pmh-api"));
    }
    private String token(String issuer, String audience, Instant expiration, RSAKey signingKey) throws Exception {
        var claims = new JWTClaimsSet.Builder().subject("synthetic-developer").issuer(issuer)
                .audience(audience).issueTime(Date.from(Instant.now().minusSeconds(30)))
                .expirationTime(Date.from(expiration)).build();
        SignedJWT token = new SignedJWT(new JWSHeader.Builder(JWSAlgorithm.RS256).keyID("test-only").build(), claims);
        token.sign(new RSASSASigner(signingKey));
        return token.serialize();
    }
    @Test void acceptsValidSignedAudienceScopedJwt() throws Exception {
        assertThat(decoder.decode(token(ISSUER, "pmh-api", Instant.now().plusSeconds(300), key)).getSubject())
                .isEqualTo("synthetic-developer");
    }
    @Test void rejectsWrongAudience() {
        assertThatThrownBy(() -> decoder.decode(token(ISSUER, "other-api", Instant.now().plusSeconds(300), key)))
                .isInstanceOf(JwtException.class);
    }
    @Test void rejectsWrongIssuer() {
        assertThatThrownBy(() -> decoder.decode(token("https://wrong.invalid", "pmh-api", Instant.now().plusSeconds(300), key)))
                .isInstanceOf(JwtException.class);
    }
    @Test void rejectsExpiredToken() {
        assertThatThrownBy(() -> decoder.decode(token(ISSUER, "pmh-api", Instant.now().minusSeconds(600), key)))
                .isInstanceOf(JwtException.class);
    }
    @Test void rejectsWrongSignatureAndMalformedTokens() throws Exception {
        RSAKey other = new RSAKeyGenerator(2048).generate();
        assertThatThrownBy(() -> decoder.decode(token(ISSUER, "pmh-api", Instant.now().plusSeconds(300), other)))
                .isInstanceOf(JwtException.class);
        assertThatThrownBy(() -> decoder.decode("not-a-jwt")).isInstanceOf(JwtException.class);
    }
    @Test void rejectsMissingExpirationAndFutureNotBefore() {
        var missingExpiry = Jwt.withTokenValue("fixture").header("alg", "RS256")
                .subject("synthetic").issuer(ISSUER).audience(java.util.List.of("pmh-api")).build();
        assertThat(SecurityConfiguration.validators(ISSUER, "pmh-api").validate(missingExpiry).hasErrors()).isTrue();
        var future = Jwt.withTokenValue("fixture").header("alg", "RS256")
                .subject("synthetic").issuer(ISSUER).audience(java.util.List.of("pmh-api"))
                .notBefore(Instant.now().plusSeconds(600)).expiresAt(Instant.now().plusSeconds(1200)).build();
        assertThat(SecurityConfiguration.validators(ISSUER, "pmh-api").validate(future).hasErrors()).isTrue();
    }
}
