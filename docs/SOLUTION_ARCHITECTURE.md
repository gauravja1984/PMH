# Solution architecture

## Topology

```mermaid
flowchart LR
  Portal[Future banking host portal] --> Angular[Angular standalone shell]
  Angular -->|HTTPS JSON /api/v1| API[Spring Boot modular monolith]
  IdP[Enterprise OIDC provider] -->|issuer / JWKS / audience| API
  API --> PG[(PostgreSQL)]
  Flyway[Explicit development migration / external release job] --> PG
  API -. future ports .-> DMS[Document repository]
  API -. transactional outbox .-> Broker[Enterprise broker adapter]
```

The initial deployment is a modular monolith, not distributed microservices.
Features own their domain and persistence. A future extraction replaces adapters,
not core rule logic. There is no runtime dependency on Replit services.

## Dependency direction

`web/infrastructure -> application -> domain`.
Domain code must not import Spring, Angular, JPA, HTTP or broker libraries.
Application ports describe persistence, messaging, identity, clock and document storage.
Infrastructure adapters implement them. Web controllers validate records and invoke services.
ArchUnit checks enforce the domain boundary.

Backend root `com.pmh`: `platform/{api,application,domain,infrastructure,security}`,
then future sibling contexts `masterdata`, `configuration`, `documents`, `covenants`,
`monitoring`, `workflow`, `reporting`, `integration`. Do not create business implementation
classes until their approved phase. No entity serialization from controllers.

Angular: shell + `core` for API/identity/errors, `shared` for tokens/components,
lazy foundation pages, and future independently owned feature route trees.
See MICRO_FRONTEND_GUIDE for planned host/remote contracts and verification limits.

## Persistence and consistency

One PostgreSQL database; explicit ownership by bounded context. Foreign keys protect
invariants within the monolith; externally visible IDs are UUIDs. `NUMERIC(19,4)` for
money, `NUMERIC(24,10)` for financial ratios/inputs. Optimistic version columns protect
concurrent updates. JPA `ddl-auto=validate`; Flyway owns DDL. No Hibernate generation.

Future cross-context asynchronous work uses a transactional outbox with unique event
IDs, at-least-once delivery, consumer deduplication, bounded retries and dead-letter
handling. Phase 0 establishes the storage/port; no broker worker is claimed implemented.

## Operations

Stateless API, bounded Hikari connection pool, JSON structured logs, correlation IDs,
Actuator health/readiness/liveness and metrics. No secrets or request bodies in logs.
Production needs TLS ingress, approved IdP, vault, database least privilege/encryption,
central logs/traces, alerting, restore rehearsal, retention and vulnerability management.
Running a preview is not evidence of production readiness.
