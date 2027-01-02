# Automatic assessment inbox

Shared results are saved through `/.netlify/functions/assessment-capture`, persisted in the site's `assessment-outbox-v1` Netlify Blobs store, and forwarded to the protected command center. `assessment-delivery` retries queued deliveries every five minutes. Retries retain each immutable result identifier; retakes get a new identifier. This flow does not send email, change marketing preferences, or replace the existing email/HubSpot/form integrations.

The receiving inbox is at https://command.theathletecheck.com/. Its result API uses the existing roster code for access. Raw answers and versioned results are retained; scores are calculated again on the server. Existing browser-local profiles remain in Legacy Profiles with their original scoring models.

Runtime configuration: `ASSESSMENT_INGEST_TOKEN` is a server-only secret scoped to production; `ASSESSMENT_KIND` and `ASSESSMENT_ALLOWED_ORIGINS` identify this site's assessment. Preview and branch deployments intentionally have no production intake token. Never place the token in public files or Git. Install pinned dependencies using the package lock.

Current versions: `athlete-check-8-v1` (0–100), `identity-gain-40-v1` (0–1000, rounded per-domain contributions), `cadet-readiness-8-v1` (0–100 and 3 pillar scores), and `college-reflection-8-v2` (qualitative). College reflection sharing is optional and off by default; no answers are transmitted when it is unchecked.

Model changes must use a new version identifier and must not reinterpret saved legacy results. The source for the shared definitions is `netlify/lib/assessment-models.mjs`.
