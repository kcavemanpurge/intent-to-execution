# Intent-to-Execution Intelligence

**Status**: Planning
**Created**: 2026-12-10
**Mode**: Planning only

## 1. Executive Summary

Intent-to-Execution Intelligence is a Jira-first Atlassian Forge application for the Codegeist 2026 hackathon. The MVP provides an issue-panel workspace that converts Jira and Confluence context into a structured, auditable planning record: intent, constraints, evidence, decision ledger, assumptions, gaps, and readiness assessment.

The first release must be decision-support only. It must not fabricate live data, silently infer certainty, or present readiness as an execution gate. Users remain responsible for validating conclusions and changing Jira state.

## 2. Goals & MVP Scope

### MVP outcomes
- Add a Jira issue panel entry point for the selected issue.
- Read the issue and relevant Jira/Confluence context with the minimum required scopes.
- Structure context into intent, constraints, evidence, decision ledger, assumptions, open gaps, and readiness.
- Distinguish sourced facts, user-confirmed values, and unresolved questions.
- Persist an app-owned ledger/checkpoint for later review and iteration.
- Keep each assessment explainable by preserving source references and rationale.

### Explicit MVP exclusions
- No fabricated live project data or demo-only substitutions presented as real context.
- No automated Jira status transitions or issue mutations as a readiness gate.
- No autonomous Rovo actions.
- No Bitbucket integration in MVP.
- No external general-purpose AI service unless a separate approved integration phase defines scopes, consent, and data handling.
- No Azure resources or services.

## 3. Architecture & Services

### Application
- Atlassian Forge app with Custom UI or Forge UI Kit, evaluated during implementation based on panel complexity.
- Jira issue-glance or issue-context module rendering the issue panel.
- Forge resolver functions for loading issue context, persisting app state, and producing assessments.
- Jira REST APIs for issue fields and minimal needed metadata.
- Confluence REST APIs for explicitly linked or selected relevant pages.
- Forge storage for app-owned assessment state, evidence references, and decision history.

### Recommended MVP data model
- `Assessment`
  - issue key
  - schema/version
  - creation and update timestamps
  - status: draft, needs-review, ready-for-human-review
- `IntentStatement`
  - normalized goal
  - success criteria
  - provenance
- `Constraint`
  - statement
  - source reference
  - confidence
- `Evidence`
  - source type
  - source identifier and URL
  - excerpt or summary
  - collected timestamp
- `Decision`
  - decision text
  - rationale
  - owner
  - date
  - evidence references
- `ReadinessCheck`
  - dimension
  - score or status
  - rationale
  - blocking gaps
  - source references

## 4. Implementation Plan

**Recommended implementation sequence**

1. Scaffold a minimal Forge app and install the Jira issue-panel module.
2. Define the MVP manifest scopes and restrict them to Jira and Confluence reads needed for the app.
3. Implement a context loader that maps issue fields and selected Confluence pages into source-attributed records.
4. Add an editable intent and constraint model with no silent mutation of Jira issue fields.
5. Implement evidence capture and the decision ledger as human-owned records.
6. Implement a readiness assessment that reports coverage, confidence, and open gaps.
7. Persist versioned app state in Forge storage.
8. Add loading, empty, partial-context, error, and permission-denied states.
9. Test with synthetic Jira/Confluence fixtures and verify that no fixture or demo record leaks into live mode.
10. Complete Atlassian packaging, permissions review, and end-to-end issue-panel validation.

**Milestones**
- M1: Panel shell and permission configuration.
- M2: Jira context ingestion and source attribution.
- M3: Structured intent, constraints, evidence, and ledger.
- M4: Readiness view and gap handling.
- M5: Synthetic integration tests and permission review.

## 5. UI/UX

The issue panel should present a compact, review-first workflow:
- Issue summary and source-status header.
- Intent and success criteria.
- Constraints.
- Evidence and source references.
- Decision ledger.
- Assumptions and open gaps.
- Readiness assessment with per-dimension rationale.
- Explicit refresh/rebuild and save actions.

High-risk or low-confidence information must be visually identified. The interface must not imply that an assessment is authoritative or that missing context is resolved.

## 6. Design System & UI

**Component Library**: Atlassian UI / Forge UI Kit
**Theme**: Atlassian design language, responsive within the Jira issue panel
**Design principles**: compact, audit-friendly, explicit source attribution, low visual noise
**States**: loading, empty, partial context, permission denied, saved, stale, error
**Primary actions**: Refresh context, edit structured fields, save checkpoint, add decision

Use native Jira/Confluence visual conventions and accessible UI primitives. Avoid dashboard-style density that hides source provenance or creates an execution-ready appearance.

## 7. Data, Integration & Security

### Jira
- Request only scopes necessary to read issue fields and project metadata used by the MVP.
- Preserve issue key and stable source identifiers.
- Do not update Jira fields in MVP.

### Confluence
- Read only explicitly linked or user-selected pages until requirements justify broader discovery.
- Store summaries and references rather than duplicating unnecessary page content.
- Surface stale or unavailable pages as gaps.

### Storage
- Store app-owned records in Forge storage.
- Keep assessments versioned.
- Never store credentials or long-lived tokens in app records.
- Treat issue and page content as tenant data.

### Security and governance
- Respect Atlassian authorization and the requesting user's permissions.
- Redact or avoid unnecessary sensitive fields.
- Make source provenance and refresh time visible.
- Document data retention and deletion behavior.
- Add no third-party calls in MVP unless separately approved.

## 8. Testing & Validation

- Manifest validation and minimum-scope review.
- Jira panel rendering in development tenant.
- Jira context extraction tests.
- Confluence linked-page extraction tests.
- Permission and missing-context tests.
- Versioned-persistence tests.
- Readiness calculations with deterministic synthetic fixtures.
- UI tests for loading, empty, partial, stale, permission denied, and save-error states.
- Review tests ensuring no live-data claim or fabricated source is rendered.

## 9. Risks & Mitigations

- **Scope creep:** limit integrations to Jira read plus selected Confluence read in MVP.
- **Fabricated certainty:** require provenance and confidence labels; expose unknowns.
- **Stale context:** show source timestamps and explicit refresh.
- **Over-broad permissions:** begin with the smallest Jira/Confluence scopes and document the justification.
- **Complex UI:** use the issue panel as a focused review workflow rather than a full dashboard.
- **Reliance on external AI:** defer or isolate it; MVP can start from deterministic extraction and human-authored decisions.
- **Misread readiness:** label status as informational and require human review.

## 10. Delivery, Demo & Acceptance

### Demo acceptance
- Open the app from a Jira issue panel.
- Show issue context and an explicitly linked Confluence page or clearly marked no-page state.
- Create and edit structured intent and constraints.
- Capture sourced evidence and a decision-ledger entry.
- Run a readiness assessment that lists coverage, confidence, and gaps.
- Persist and reopen the assessment.
- Demonstrate a missing-permission or unavailable-source state without fabrication.

### Deliverables
- Forge manifest and panel implementation.
- Source/context adapter for Jira and selected Confluence content.
- Structured assessment and ledger schema.
- Readiness view.
- Synthetic test fixtures and test results.
- Scope and privacy rationale.

## 11. Next Implementation Step

Create the isolated directory and initialize a minimal Atlassian Forge project there. Configure only the Jira issue-panel module first, then add the smallest read scopes required for Jira issue context. Validate the panel in a development Jira site before implementing extraction or readiness logic.
