# SchemaSentinel

**AI release intelligence for database changes.**

SchemaSentinel is an agentic release-risk assistant for GitLab merge requests. It reviews database-related changes before merge and detects risks that often break SQL Server/DACPAC deployments late in the release cycle.

This project is built  targeting the **GitLab MCP** track.

## Problem

Application code can pass review while database delivery risks remain hidden until CI/CD or deployment time.

Common failure patterns include:

- SQL files added but missing from `.sqlproj`
- DACPAC build errors such as SQL71501 and SQL70001
- possible data-loss deployment blocks
- INSERT/SELECT column mismatch errors such as Msg 213 and Msg 121
- direct-to-dev or branch-policy bypasses
- missing deployment notes or rollback plans

SchemaSentinel catches these risks before merge.

## What It Does

Given a GitLab merge request, SchemaSentinel can:

1. Inspect MR metadata, labels, branch details, and pipeline status.
2. Analyze database release-risk signals.
3. Generate a release decision:
   - `READY`
   - `REVIEW_REQUIRED`
   - `HOLD`
4. Produce a GitLab-ready MR comment.
5. Create blocker issues when action mode is enabled.
6. Keep final release approval under human control.

## Why GitLab MCP

GitLab MCP is the action layer for SchemaSentinel.

The intended MCP integration provides access to:

- merge request metadata
- changed files
- labels
- pipeline status
- merge request comments
- issue creation for blockers

Demo mode currently uses a GitLab-shaped payload in `config/demo.gitlab.mr.json`.

## Architecture

```text
GitLab Merge Request
        ↓
GitLab MCP Server
        ↓
SchemaSentinel Agent
        ↓
Deterministic DB Release Risk Engine
        ↓
Release Decision + MR Comment + Blocker Issue
        ↓
Human Reviewer 

## Demo Target Repository

SchemaSentinel is demonstrated against a synthetic enterprise-style SQL Server database project:

https://github.com/techiechap/schema-sentinel-enterprise-db

The demo repository intentionally includes safe release-risk patterns:

- SQL migration file exists on disk but is missing from `.sqlproj`
- a trigger branch adds a new SQL file without adding it to `.sqlproj`
- a parallel refactor branch modifies Payment-related stored procedure logic
- simulated SQL71501 / DACPAC failure evidence
- missing deployment and rollback evidence
- failed pipeline signal

Demo branches:

- `feature/payment-risk-score`
- `feature/payment-audit-trigger`
- `feature/reconcile-payment-refactor`

No real client names, schemas, data, code, wiki notes, or confidential content are included.

## Local Development

Install dependencies:

```bash
npm install

## Live Demo

Hosted Cloud Run app:

https://schema-sentinel-895558058426.us-central1.run.app

Useful endpoints:

- `GET /`
- `GET /api/health`
- `POST /api/review`
- `POST /demo/review`

## GitLab Demo Repositories

SchemaSentinel app repository:

https://gitlab.com/techiechap/schema-sentinel-gitlab-mcp

Synthetic enterprise database target repository:

https://gitlab.com/techiechap/schema-sentinel-enterprise-db

## GitLab Demo Merge Requests

Primary demo MR:

- `feature/payment-risk-score → main`
- Purpose: demonstrates `.sqlproj` drift, missing migration include, SQL71501/DACPAC-style release risk, and incomplete rollback evidence.

Supporting open MRs:

- `feature/payment-audit-trigger → main`
- Purpose: demonstrates another SQL file added without `.sqlproj` inclusion.

- `feature/reconcile-payment-refactor → main`
- Purpose: demonstrates parallel Payment-related database changes and object-collision risk.

These merge requests are intentionally left open for demo purposes.