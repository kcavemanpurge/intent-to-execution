# Intent-to-Execution Intelligence

An Atlassian Forge Jira issue-panel starter for the Codegeist 2026 hackathon. It connects a Jira issue to a human-maintained intent, success criteria, evidence references, and a decision ledger, then reports evidence coverage without treating missing evidence as failure.

## Current vertical slice

- Reads the open Jira issue's summary, description, status, and labels as the current user.
- Optionally retrieves explicitly supplied Confluence page IDs and presents unavailable pages without fabricating content.
- Saves an app-owned, versioned assessment in Forge storage.
- Shows criteria with no references as `not-found`, and criteria with references as `evidence-linked-unverified`.
- Does not claim to verify a link, infer that missing evidence means failure, or change Jira issue data.
- Does not yet retrieve Confluence pages. Jira + selected Confluence context remains the next integration phase.

## Setup

1. Install Node.js 24 and the Forge CLI.
2. Log in to Forge with an Atlassian developer account.
3. Replace the placeholder `app.id` in `manifest.yml` with an app ID registered in your Forge developer space.
4. Run `npm install`, `npm test`, and `forge lint`.
5. Install the app in a Jira development site using the Forge CLI, then test it on a Jira issue.

The Forge app ID placeholder is intentionally not registered. Deployment requires an Atlassian developer account and a real app ID; no Atlassian credentials are stored in this project.

## Jira and Confluence input

Open an issue panel and enter Confluence numeric page IDs in the Evidence phase.
Pages are fetched only for IDs the user supplies. A permission, missing-page, or network
failure is rendered as unavailable context; it is never presented as page content.

## Evidence input format

Enter one reference per line:

```text
1 | https://example.atlassian.net/wiki/...? | Relevant design decision
2 | https://example.atlassian.net/browse/ABC-123 | Related test task
```

The number refers to the success-criteria line number. References are recorded but not fetched or verified in this starter.

## Project plan

See [`.azure/project-plan.md`](.azure/project-plan.md) for the approved MVP scope and implementation sequence.
