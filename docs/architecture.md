# Architecture

## Runtime

- Jira issue panel: Forge UI Kit issue-panel resource.
- Resolver: Forge hosted function.
- Jira context: Jira REST issue fields read by the current user.
- Confluence context: selected numeric page IDs read through Confluence REST.
- Persistence: Forge Key-Value Store, scoped to the app installation.
- Assessment: deterministic local coverage calculation; no external AI dependency.

## Source and evidence semantics

- Jira and Confluence responses are source records.
- Available, unavailable, and missing states are distinct.
- Evidence references are user-supplied URLs and are not fetched or validated.
- Missing evidence is reported as `not-found`, not failed.
- Linked evidence is reported as unverified, not passed.
- Readiness is informational and requires human review.

## MVP boundaries

The MVP does not mutate Jira, fabricate live records, verify external URLs,
automatically infer requirements, or claim autonomous implementation assurance.
