package com.pmh.platform.infrastructure;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

/** Append-only infrastructure record; no business write endpoint is exposed. */
@Entity
@Table(name = "audit_event")
public class AuditEventEntity {
    @Id private UUID id;
    @Column(nullable = false, length = 128) private String actor;
    @Column(nullable = false, length = 100) private String action;
    @Column(nullable = false, length = 100) private String aggregateType;
    @Column(nullable = false) private UUID aggregateId;
    @Column(nullable = false, length = 64) private String correlationId;
    @Column(nullable = false) private Instant occurredAt;
    @Column(nullable = false, length = 80) private String sourceSystem;
    @Column(columnDefinition = "text") private String changeSummary;
    protected AuditEventEntity() {}
}
