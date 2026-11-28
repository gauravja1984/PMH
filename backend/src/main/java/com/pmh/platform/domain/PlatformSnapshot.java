package com.pmh.platform.domain;

import java.time.Instant;

public record PlatformSnapshot(String application, String phase, Instant checkedAt,
        String database, int migrations, String backend, String securityMode,
        boolean businessModulesEnabled) {}
