# Document rules specification — planned Phase 3

Phase 0 implements no document business screens, uploads or obligations.
Separate document rule, obligation, instance/version and review.
Types/templates are configurable, never Java enums restricting bank additions.

Configuration covers applicability, mandatory status, reporting period, frequency,
anchor, due offset, calendar/business days, grace/expiry, owner/reviewer and approvals.
Anchors: fiscal/quarter/month end, facility effective/maturity, document expiry,
last accepted date, credit approval and contractual date. Calendar versions handle
weekends, holidays, leap dates and following/preceding business-day adjustment.
Generated schedule keys guarantee idempotency across retries and concurrent jobs.

Lifecycle: Generated, Requested, Pending Submission, Received, Under Review,
Additional Information Required, Rejected, Accepted, Completed, Overdue, Waived,
Cancelled, Superseded. Receiving bytes does not fulfill an obligation.
Independent review decision links the evidence satisfying the requirement.
Rejection requires reason; resubmission adds versions, never overwrites.

Local development storage adapter and enterprise DMS port are Phase 3 deliverables;
bytes never go into relational records. Authorization, quarantine, anti-malware, checksums,
MIME validation, size limits and retained review history are mandatory acceptance tests.
