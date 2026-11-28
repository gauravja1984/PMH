package com.pmh.platform.domain;

import java.util.Set;
import java.util.UUID;

/** Future repositories must apply both dimensions in SQL; this is not a substitute for query scoping. */
public record AccessScope(Set<UUID> portfolioIds, Set<String> businessLines) {
    public AccessScope {
        portfolioIds = Set.copyOf(portfolioIds);
        businessLines = Set.copyOf(businessLines);
    }
    public boolean permits(UUID portfolioId, String businessLine) {
        return portfolioIds.contains(portfolioId) && businessLines.contains(businessLine);
    }
}
