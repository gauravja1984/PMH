package com.pmh.platform.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.pmh.platform.api.ProblemAdvice;
import java.time.Duration;
import java.util.Collection;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.context.annotation.*;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.*;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;

@Configuration
@EnableMethodSecurity
@ConditionalOnWebApplication
public class SecurityConfiguration {
    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, ObjectMapper mapper) throws Exception {
        var unauthorized = (org.springframework.security.web.AuthenticationEntryPoint) (request, response, ex) -> {
            response.setStatus(401);
            response.setHeader("WWW-Authenticate", "Bearer");
            response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
            mapper.writeValue(response.getOutputStream(), ProblemAdvice.problem(401, "Authentication required", request));
        };
        var denied = (org.springframework.security.web.access.AccessDeniedHandler) (request, response, ex) -> {
            response.setStatus(403);
            response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
            mapper.writeValue(response.getOutputStream(), ProblemAdvice.problem(403, "Insufficient authority", request));
        };
        http.sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            // Only Authorization bearer tokens are accepted. No auth cookies or server sessions.
            .csrf(c -> c.disable())
            .cors(c -> c.disable())
            .headers(h -> h
                .contentSecurityPolicy(c -> c.policyDirectives("default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'"))
                .referrerPolicy(r -> r.policy(ReferrerPolicyHeaderWriter.ReferrerPolicy.NO_REFERRER))
                .httpStrictTransportSecurity(s -> s.includeSubDomains(true).maxAgeInSeconds(Duration.ofDays(365).toSeconds())))
            .authorizeHttpRequests(a -> a
                .requestMatchers("/healthz", "/v1/platform/status", "/v1/platform/auth-configuration", "/v1/platform/documentation/*",
                        "/actuator/health", "/actuator/health/**", "/openapi.yaml",
                        "/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/swagger-config").permitAll()
                .requestMatchers("/v3/api-docs", "/v3/api-docs/**").hasRole("PLATFORM_ADMIN")
                .requestMatchers("/actuator/**").hasRole("PLATFORM_ADMIN")
                .anyRequest().authenticated())
            .exceptionHandling(e -> e.authenticationEntryPoint(unauthorized).accessDeniedHandler(denied))
            .oauth2ResourceServer(o -> o
                .authenticationEntryPoint(unauthorized).accessDeniedHandler(denied)
                .jwt(j -> j.jwtAuthenticationConverter(authenticationConverter())));
        return http.build();
    }

    private JwtAuthenticationConverter authenticationConverter() {
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(jwt -> {
            List<String> roles = jwt.getClaimAsStringList("roles");
            if (roles == null) return List.of();
            Collection<org.springframework.security.core.GrantedAuthority> authorities = roles.stream()
                    .filter(role -> role.matches("[A-Z_]{1,50}"))
                    .map(role -> (org.springframework.security.core.GrantedAuthority)
                            new SimpleGrantedAuthority("ROLE_" + role)).toList();
            return authorities;
        });
        return converter;
    }

    @Bean
    @Profile("!dev-auth")
    JwtDecoder jwtDecoder(@Value("${pmh.security.issuer:}") String issuer,
            @Value("${pmh.security.audience}") String audience, EntraSettings entra) {
        if (entra.supplied()) {
            if (!entra.enabled()) return token -> { throw new BadJwtException("Entra configuration is invalid"); };
            // Lazy JWKS fetch; never perform discovery against user-controlled URLs.
            NimbusJwtDecoder decoder = NimbusJwtDecoder.withJwkSetUri(entra.jwksUri()).build();
            decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                    validators(entra.issuer(), entra.apiClientId()), new EntraTokenValidator(entra)));
            return decoder;
        }
        if (issuer.isBlank()) return token -> { throw new BadJwtException("Identity provider not configured"); };
        if (!issuer.startsWith("https://")) throw new IllegalStateException("OIDC issuer must use HTTPS");
        NimbusJwtDecoder decoder = JwtDecoders.fromIssuerLocation(issuer);
        decoder.setJwtValidator(validators(issuer, audience));
        return decoder;
    }

    public static OAuth2TokenValidator<Jwt> validators(String issuer, String audience) {
        OAuth2TokenValidator<Jwt> audienceValidator = jwt -> jwt.getAudience().contains(audience)
                ? OAuth2TokenValidatorResult.success()
                : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", "Invalid audience", null));
        OAuth2TokenValidator<Jwt> subjectValidator = jwt ->
                jwt.getSubject() != null && !jwt.getSubject().isBlank() && jwt.getExpiresAt() != null
                ? OAuth2TokenValidatorResult.success()
                : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", "Subject and expiration required", null));
        return new DelegatingOAuth2TokenValidator<>(JwtValidators.createDefaultWithIssuer(issuer),
                audienceValidator, subjectValidator);
    }
}
