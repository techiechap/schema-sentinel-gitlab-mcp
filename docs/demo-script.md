# SchemaSentinel — Demo Script

## Problem

Software releases often fail because database delivery risk is discovered too late.

App code may pass review, but SQL Server/DACPAC changes can still break release because of:

- SQL files missing from `.sqlproj`
- DACPAC unresolved references
- possible data-loss deployment blocks
- INSERT/SELECT column mismatch errors
- direct-to-dev branch policy bypasses
- missing deployment notes or rollback plans

## Demo Flow

1. Open the SchemaSentinel homepage.
2. Show the demo GitLab merge request context.
3. Click "Run SchemaSentinel Review."
4. SchemaSentinel reviews the MR-shaped payload.
5. SchemaSentinel returns:
   - release decision
   - risk score
   - top release risk signals
   - recommended next actions
   - generated GitLab MR comment
6. Show `/api/review` action mode, which simulates:
   - posting a GitLab MR comment
   - creating a blocker issue
   - tagging the release owner for human approval

## Partner Integration

This submission targets the GitLab track.

GitLab MCP is the action layer for:

- reading merge request metadata
- inspecting changed files
- checking labels and pipeline status
- posting MR comments
- creating blocker issues

SchemaSentinel keeps humans in control. It does not auto-merge or approve production releases.
