package com.pmh.platform.api;

import java.time.Instant;

public record PlatformStatusResponse(String application, String phase, Instant checkedAt,
        String database, int migrations, String backend, String securityMode,
        boolean businessModulesEnabled) {}
