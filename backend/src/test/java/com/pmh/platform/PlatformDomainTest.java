package com.pmh.platform;

import com.pmh.platform.application.*;
import com.pmh.platform.domain.*;
import com.pmh.platform.infrastructure.DevelopmentDatabaseEnvironment;
import com.pmh.platform.security.DevelopmentAuthenticationAdapter;
import java.time.*;
import java.util.*;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class PlatformDomainTest {
    @Test void statusUsesProbeAndUtcClock() {
        PlatformProbe probe = mock(PlatformProbe.class);
        when(probe.successfulMigrations()).thenReturn(1);
        Instant now = Instant.parse("2026-11-28T00:00:00Z");
        var status = new PlatformStatusService(probe, Clock.fixed(now, ZoneOffset.UTC), "FAIL_CLOSED").snapshot();
        assertThat(status.checkedAt()).isEqualTo(now);
        assertThat(status.migrations()).isEqualTo(1);
        assertThat(status.businessModulesEnabled()).isFalse();
        verify(probe).successfulMigrations();
    }
    @Test void dependencyFailureDoesNotPretendHealthy() {
        PlatformProbe probe = () -> { throw new IllegalStateException("unavailable"); };
        assertThatThrownBy(() -> new PlatformStatusService(probe, Clock.systemUTC(), "FAIL_CLOSED").snapshot())
                .isInstanceOf(IllegalStateException.class);
    }
    @Test void dataScopeRequiresBothDimensionsAndIsImmutable() {
        UUID portfolio = UUID.randomUUID();
        Set<UUID> input = new HashSet<>(Set.of(portfolio));
        var scope = new AccessScope(input, Set.of("MID_MARKET"));
        input.clear();
        assertThat(scope.permits(portfolio, "MID_MARKET")).isTrue();
        assertThat(scope.permits(portfolio, "EMM")).isFalse();
        assertThat(scope.permits(UUID.randomUUID(), "MID_MARKET")).isFalse();
        assertThatThrownBy(() -> scope.portfolioIds().clear()).isInstanceOf(UnsupportedOperationException.class);
    }
    @Test void makerCannotBeOwnChecker() {
        assertThat(SeparationOfDuties.mayApprove("maker", "maker")).isFalse();
        assertThat(SeparationOfDuties.mayApprove("", "checker")).isFalse();
        assertThat(SeparationOfDuties.mayApprove(null, "checker")).isFalse();
        assertThat(SeparationOfDuties.mayApprove("maker", "checker")).isTrue();
    }
    @Test void bridgeParsesEncodedFixtureWithoutLeakingIt() {
        var config = DevelopmentDatabaseEnvironment.parse("postgresql://fixture:synthetic%40value@localhost:5432/fixture?sslmode=require");
        assertThat(config.get("spring.datasource.username")).isEqualTo("fixture");
        assertThat(config.get("spring.datasource.password")).isEqualTo("synthetic@value");
        assertThat(config.get("spring.datasource.url")).isEqualTo(
                "jdbc:postgresql://localhost:5432/fixture?sslmode=require&currentSchema=pmh");
        assertThatThrownBy(() -> DevelopmentDatabaseEnvironment.parse("not valid"))
                .hasMessage("Invalid development database configuration");
    }
    @Test void developmentIdpCannotBeRemote() {
        DevelopmentAuthenticationAdapter.requireLoopback("http://127.0.0.1:9000/jwks");
        assertThatThrownBy(() -> DevelopmentAuthenticationAdapter.requireLoopback("https://external.invalid/jwks"))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
