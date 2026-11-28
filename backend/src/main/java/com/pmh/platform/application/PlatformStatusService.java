package com.pmh.platform.application;

import com.pmh.platform.domain.PlatformSnapshot;
import java.time.Clock;

public final class PlatformStatusService {
    private final PlatformProbe probe;
    private final Clock clock;
    private final String securityMode;

    public PlatformStatusService(PlatformProbe probe, Clock clock, String securityMode) {
        this.probe = probe;
        this.clock = clock;
        this.securityMode = securityMode;
    }

    public PlatformSnapshot snapshot() {
        return new PlatformSnapshot("Portfolio Monitoring Hub", "PHASE_0", clock.instant(),
                "UP", probe.successfulMigrations(), "Java 21 · Spring Boot", securityMode, false);
    }
}
