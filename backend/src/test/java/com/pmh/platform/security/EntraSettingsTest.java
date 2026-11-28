package com.pmh.platform.security;

import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.JwtException;
import static org.assertj.core.api.Assertions.*;

class EntraSettingsTest {
    static final String TENANT = "11111111-1111-4111-8111-111111111111";
    static final String SPA = "22222222-2222-4222-8222-222222222222";
    static final String API = "33333333-3333-4333-8333-333333333333";
    static EntraSettings valid() { return new EntraSettings(TENANT, SPA, API, "api://" + API + "/access_as_user"); }

    @Test void absentConfigurationIsExplicitlyDisabled() {
        var settings = new EntraSettings("", "", "", "");
        assertThat(settings.state()).isEqualTo("UNCONFIGURED");
        assertThat(settings.enabled()).isFalse();
    }

    @Test void placeholderValuesFailClosedEvenWithLegacyIssuerPresent() {
        var settings = new EntraSettings("PMH_TENANT", "PMH_WEB", "PMH_API", "PMH_SCOPE");
        assertThat(settings.state()).isEqualTo("INVALID");
        assertThat(settings.errors()).hasSize(4);
        var decoder = new SecurityConfiguration().jwtDecoder("https://identity.example.test", "pmh-api", settings);
        assertThatThrownBy(() -> decoder.decode("not-a-real-token")).isInstanceOf(JwtException.class);
    }

    @Test void validIdentifiersPinMicrosoftTenantAuthorityAndApiScope() {
        var settings = valid();
        assertThat(settings.enabled()).isTrue();
        assertThat(settings.errors()).isEmpty();
        assertThat(settings.issuer()).isEqualTo("https://login.microsoftonline.com/" + TENANT + "/v2.0");
        assertThat(settings.jwksUri()).isEqualTo("https://login.microsoftonline.com/" + TENANT + "/discovery/v2.0/keys");
        assertThat(settings.scopeName()).isEqualTo("access_as_user");
        // Decoder construction is offline; actual requests retrieve JWKS lazily from Microsoft only.
        assertThat(new SecurityConfiguration().jwtDecoder("", "", settings)).isNotNull();
    }

    @Test void requiresSeparateRegistrationsAndScopeForThisApiOnly() {
        assertThat(new EntraSettings(TENANT, API, API, valid().scope()).enabled()).isFalse();
        for (String scope : new String[] {"https://graph.microsoft.com/User.Read", "api://" + SPA + "/access_as_user",
                "api://" + API + "/.default", "api://" + API + "/access_as_user extra"}) {
            assertThat(new EntraSettings(TENANT, SPA, API, scope).enabled()).isFalse();
        }
        assertThat(new EntraSettings("00000000-0000-0000-0000-000000000000", SPA, API, valid().scope()).enabled()).isFalse();
    }

    @Test void developmentFixtureCannotOverrideEntraSettings() {
        assertThatThrownBy(() -> new DevelopmentAuthenticationAdapter().developmentJwtDecoder(
                "http://localhost:9999", "test", "http://localhost:9999/keys", valid()))
                .isInstanceOf(IllegalStateException.class).hasMessageContaining("cannot be combined");
    }
}
