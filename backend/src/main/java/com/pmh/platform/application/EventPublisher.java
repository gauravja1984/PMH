package com.pmh.platform.application;

import java.time.Instant;
import java.util.UUID;

/** Implementations must write to the transactional outbox, not publish before commit. */
public interface EventPublisher {
    record Event(UUID id, UUID aggregateId, String aggregateType, String type,
                 int schemaVersion, String jsonPayload, String correlationId, Instant occurredAt) {}
    void enqueue(Event event);
}
