# SchemaSentinel (Forge + Jira + Rovo)

Maintainer: Ashish Dhawale <ashish.specialist@gmail.com>

## What it is
SchemaSentinel adds:
- A **Jira Issue Panel** that provides deterministic “risk + next action” analysis.
- A **Rovo Agent** that can call a Forge **Action** to analyze an issue.

## Requirements met
- Built on Atlassian Forge
- Integrates with Jira (issue panel)
- Uses Rovo agent + action modules (bonus eligible)

## Quickstart
1) Install Forge CLI and login
   - `npm i -g @forge/cli@latest`
   - `forge login`

2) Bootstrap
   - `make bootstrap`

3) Register + Deploy + Install
   - `forge register` (if needed)
   - `make deploy`
   - `make install`

4) View in Jira Issue
- Open an issue → Apps / Issue panel button → **SchemaSentinel**

## Demo mode
Use demo issue keys:
- DEMO-1 (high risk)
- DEMO-2 (low risk)

## Sharing / installation link
Enable sharing in the Developer Console to generate an installation link for judges. :contentReference[oaicite:3]{index=3}
## Submission Notes for Judges

This repository contains a demo version of SchemaSentinel.
The included configuration and sample data illustrate how the agent
detects delivery risks (e.g. SQLProj drift, object collisions, churn)
and produces actionable guidance inside Jira.
This demo shows how SchemaSentinel analyzes:
- Jira issue history
- SQL project structure
- Common DACPAC and SQL deployment failure patterns
The demo is intentionally lightweight and focuses on clarity of signals
rather than full CI/CD integration.
The result is a concise, actionable risk summary designed to run
*before* Azure DevOps build and release stages.
