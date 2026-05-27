# SchemaSentinel – SQL Delivery Risk Signals (Demo Output)

## Signals Detected

- **churn (HIGH)**: Status changed 4 times (threshold = 3)
- **handoff (MEDIUM)**: Assignee changed 2 times (threshold = 2)

### SQL Project Risks
- **sqlproj_missing_entry (HIGH)**: 4 SQL files added but not included in `.sqlproj`
- **sqlproj_inclusion_drift (HIGH)**: 85 SQL scripts exist on disk but are not included in `.sqlproj`
- **sqlproj_merge_conflict_risk (MEDIUM)**: Multiple developers adding `<Build Include>` entries in parallel

### Schema & Build Errors
- **sql71501_unresolved_ref (HIGH)**: Unresolved or ambiguous object reference
- **sql70001_invalid_statement (MEDIUM)**: Invalid SQL statement detected
- **dacpac_data_loss_block (HIGH)**: Deployment blocked due to possible data loss
- **insert_column_mismatch_213 (HIGH)**: INSERT column list mismatch
- **insert_select_mismatch_121 (HIGH)**: INSERT/SELECT count mismatch

## Recommended Next Actions

SchemaSentinel provides prescriptive actions, including:
- Add missing SQL files to `.sqlproj`
- Rebuild SQLProj locally to validate DACPAC
- Resolve cross-branch object collisions before merge
- Assign a single DRI for SQL object ownership
- Add deployment and rollback steps to the Jira ticket
- Add pipeline gate to fail builds when SQLProj drift is detected

This output is designed to appear directly inside Jira, before CI/CD execution.
