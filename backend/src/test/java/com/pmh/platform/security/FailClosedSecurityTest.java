package com.pmh.platform.security;

import com.pmh.platform.infrastructure.DevelopmentDatabaseEnvironment;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.security.oauth2.jwt.JwtException;
import static org.assertj.core.api.Assertions.*;

class FailClosedSecurityTest {
    @Test void unconfiguredIdentityRejectsEveryToken() {
        var decoder = new SecurityConfiguration().jwtDecoder("", "pmh-api", new EntraSettings("", "", "", ""));
        assertThatThrownBy(() -> decoder.decode("unsigned-or-unconfigured"))
                .isInstanceOf(JwtException.class);
    }
    @Test void enterpriseIssuerCannotUsePlainHttp() {
        assertThatThrownBy(() -> new SecurityConfiguration().jwtDecoder("http://identity.invalid", "pmh-api", new EntraSettings("", "", "", "")))
                .isInstanceOf(IllegalStateException.class).hasMessage("OIDC issuer must use HTTPS");
    }
    @Test void developmentProfilesCannotBeCombinedWithProduction() {
        MockEnvironment env = new MockEnvironment();
        env.setActiveProfiles("production", "dev-auth");
        assertThatThrownBy(() -> new DevelopmentDatabaseEnvironment().postProcessEnvironment(env, null))
                .isInstanceOf(IllegalStateException.class);
    }
}
