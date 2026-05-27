# SchemaSentinel

**AI release intelligence for database changes.**

SchemaSentinel is an agentic release-risk assistant for GitLab merge requests. It reviews database-related changes before merge and detects risks that often break SQL Server/DACPAC deployments late in the release cycle.

This project is built for the **Building Agents for Real-World Challenges** hackathon, targeting the **GitLab MCP** track.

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
