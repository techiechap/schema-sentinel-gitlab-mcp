export function scoreIssueFromData(issue, demoData, { rules }) {
  const signals = [];

  // Keep your existing delivery signals (still valuable)
  addChurn(signals, issue, rules);
  addAging(signals, issue, rules);
  addHandoff(signals, issue, rules);

  // NEW: DB / Branch discipline / SQLProj integrity signals
  addSqlprojMissingEntry(signals, issue, rules);
  addDirectToDev(signals, issue, rules);
  addObjectCollision(signals, issue, rules);
  addMigrationGap(signals, issue, rules);
  addSqlBuildFailurePatterns(signals, issue, rules);
  addSqlprojInclusionDriftCount(signals, issue, rules);

  const riskScore = normalizeScore(signals, rules);
  const nextActions = proposeNextActions(signals);

  return {
    title: issue.fields?.summary ?? issue.summary ?? "Untitled",
    riskScore,
    signals,
    nextActions
  };
}

/* ---------- Signal builders ---------- */

function addChurn(signals, issue, rules) {
  const statusChanges = issue.history?.statusChanges ?? 0;
  if (statusChanges >= rules.churn.statusChangesThreshold) {
    signals.push({
      key: "churn",
      severity: "high",
      reason: `Status changed ${statusChanges} times (thr=${rules.churn.statusChangesThreshold}).`
    });
  }
}

function addAging(signals, issue, rules) {
  const ageDays = issue.metrics?.ageDays ?? 0;
  if (ageDays >= rules.aging.ageDaysThreshold) {
    signals.push({
      key: "aging",
      severity: "medium",
      reason: `Issue age ${ageDays} days (thr=${rules.aging.ageDaysThreshold}).`
    });
  }
}

function addHandoff(signals, issue, rules) {
  const assigneeCount = issue.history?.assigneeChanges ?? 0;
  if (assigneeCount >= rules.handoff.assigneeChangesThreshold) {
    signals.push({
      key: "handoff",
      severity: "medium",
      reason: `Assignee changed ${assigneeCount} times (thr=${rules.handoff.assigneeChangesThreshold}).`
    });
  }
}

/**
 * SQLPROJ_MISSING_ENTRY
 * Trigger when SQL files were added/changed but .sqlproj wasn't updated.
 */
function addSqlprojMissingEntry(signals, issue, rules) {
  const sqlFilesAdded = issue.metrics?.sqlFilesAdded ?? 0;
  const sqlprojUpdated = issue.metrics?.sqlprojUpdated ?? true; // default "true" to avoid false positives
  if (sqlFilesAdded >= rules.db.sqlFilesAddedThreshold && sqlprojUpdated === false) {
    signals.push({
      key: "sqlproj_missing_entry",
      severity: "high",
      reason: `SQL files added (${sqlFilesAdded}) but .sqlproj not updated.`
    });
  }
}

/**
 * DIRECT_TO_DEV
 * Trigger when branch policy was bypassed (commits/merges straight to dev).
 */
function addDirectToDev(signals, issue, rules) {
  const bypassed = issue.metrics?.branchPolicyBypassed ?? false;
  if (bypassed) {
    signals.push({
      key: "direct_to_dev",
      severity: "high",
      reason: "Branch policy bypassed (direct-to-dev merge/commit detected)."
    });
  }
}

/**
 * OBJECT_COLLISION
 * Trigger when the same DB objects are touched across multiple branches/PRs (merge-conflict likely).
 */
function addObjectCollision(signals, issue, rules) {
  const overlap = issue.metrics?.objectsTouchedOverlap ?? false;
  const overlapCount = issue.metrics?.objectsOverlapCount ?? 0;
  if (overlap && overlapCount >= rules.db.objectsOverlapThreshold) {
    signals.push({
      key: "object_collision",
      severity: "medium",
      reason: `DB object overlap detected across branches (count=${overlapCount}).`
    });
  }
}

function addSqlprojInclusionDriftCount(signals, issue, rules) {
  const missing = issue.metrics?.missingFromSqlprojCount ?? 0;

  if (missing >= rules.hygiene.missingFromSqlprojThreshold) {
    signals.push({
      key: "sqlproj_inclusion_drift",
      severity: missing >= rules.hygiene.missingFromSqlprojHigh ? "high" : "medium",
      reason: `${missing} SQL scripts exist on disk but are not included in .sqlproj (build drift risk).`
    });
  }
}

/**
 * MIGRATION_GAP
 * Trigger when schema change exists but no deployment/rollback notes exist.
 */
function addMigrationGap(signals, issue, rules) {
  const schemaChange = issue.metrics?.schemaChange ?? false;
  const hasDeployNotes = issue.metrics?.hasDeployNotes ?? false;
  const hasRollbackPlan = issue.metrics?.hasRollbackPlan ?? false;

  if (schemaChange && (!hasDeployNotes || !hasRollbackPlan)) {
    signals.push({
      key: "migration_gap",
      severity: "medium",
      reason: `Schema change without ${!hasDeployNotes ? "deployment notes" : ""}${!hasDeployNotes && !hasRollbackPlan ? " and " : ""}${!hasRollbackPlan ? "rollback plan" : ""}.`
    });
  }
}

function addSqlBuildFailurePatterns(signals, issue, rules) {
  const errs = issue.metrics?.sqlErrors || [];
  const textBlob = (issue.metrics?.notes || "").toLowerCase();

  // SQL71501 unresolved/ambiguous reference (missing column/table)
  if (errs.includes("SQL71501") || textBlob.includes("sql71501")) {
    signals.push({
      key: "sql71501_unresolved_ref",
      severity: "high",
      reason:
        "SQL71501 unresolved/ambiguous reference detected (often missing column/table or history mismatch)."
    });
  }

  // SQL70001 invalid statement in proc file
  if (errs.includes("SQL70001") || textBlob.includes("sql70001")) {
    signals.push({
      key: "sql70001_invalid_statement",
      severity: "medium",
      reason:
        "SQL70001 invalid statement detected (often stray GO/SET/options outside CREATE PROC)."
    });
  }

  // Data-loss block (BlockOnPossibleDataLoss)
  if (
    textBlob.includes("blockonpossibledataloss") ||
    textBlob.includes("terminating because data loss") ||
    textBlob.includes("rows were detected")
  ) {
    signals.push({
      key: "dacpac_data_loss_block",
      severity: "high",
      reason:
        "DACPAC blocked due to possible data loss (drops/alter with existing data)."
    });
  }

  // Msg 213 / Msg 121 insert/select mismatch
  if (textBlob.includes("msg 213") || textBlob.includes("column name or number of supplied values")) {
    signals.push({
      key: "insert_column_mismatch_213",
      severity: "high",
      reason:
        "Msg 213 insert column mismatch (INSERT list doesn’t match table definition)."
    });
  }
  if (textBlob.includes("msg 121") || textBlob.includes("select list contains more items")) {
    signals.push({
      key: "insert_select_mismatch_121",
      severity: "high",
      reason:
        "Msg 121 INSERT/SELECT mismatch (SELECT items don’t match INSERT list)."
    });
  }



  // .sqlproj conflicts / discipline
  if (textBlob.includes(".sqlproj") && textBlob.includes("merge conflict")) {
    signals.push({
      key: "sqlproj_merge_conflict_risk",
      severity: "medium",
      reason:
        ".sqlproj merge conflict pattern detected (multiple devs adding Build Include lines without pulling latest)."
    });
  }
}




/* ---------- Scoring + Actions ---------- */

function normalizeScore(signals, rules) {
  const weights = rules.weights || {};
  let score = 0;
  for (const s of signals) score += weights[s.key] ?? 10;
  return Math.min(100, score);
}

function proposeNextActions(signals) {
  const actions = [];
  const keys = new Set(signals.map((s) => s.key));

  // DB / branch discipline actions (your differentiator)
  if (keys.has("sqlproj_missing_entry")) {
    actions.push("Add new/changed .sql files into the .sqlproj (fix missing ItemGroup entries).");
    actions.push("Rebuild SQLProj locally and confirm it produces expected DACPAC artifacts.");
  }
  if (keys.has("direct_to_dev")) {
    actions.push("Recreate a feature branch from dev; cherry-pick only clean commits; open PR.");
    actions.push("Document why policy was bypassed + add reviewer sign-off note.");
  }
  if (keys.has("object_collision")) {
    actions.push("Compare DB objects against other branches; resolve collisions before merge.");
    actions.push("Coordinate DRI for the object set (1 owner) to avoid ping-pong merges.");
  }
  if (keys.has("migration_gap")) {
    actions.push("Add deployment steps + rollback plan in ticket/Confluence before merging.");
  }
  if (keys.has("sql71501_unresolved_ref")) {
  actions.push("Verify missing column/table exists in BOTH base and History scripts; rebuild SQLProj.");
  actions.push("Search procs for ambiguous refs; ensure schema-qualified names; fix dependency order.");
}

if (keys.has("dacpac_data_loss_block")) {
  actions.push("Confirm if drop is intended. If not, correct scripts to avoid drop.");
  actions.push("If safe in stage only, set release param /p:BlockOnPossibleDataLoss=False (stage env).");
}

if (keys.has("insert_column_mismatch_213")) {
  actions.push("Make INSERT column list exactly match temp table definition (names + count).");
}
if (keys.has("insert_select_mismatch_121")) {
  actions.push("Make SELECT list exactly match INSERT list (same count + ordering).");
}

if (keys.has("sql70001_invalid_statement")) {
  actions.push("Clean top of proc file: remove stray GO/SET lines outside CREATE PROC; validate syntax.");
}

if (keys.has("sqlproj_merge_conflict_risk")) {
  actions.push("Pull latest dev before adding new SQL scripts; avoid parallel edits to .sqlproj.");
  actions.push("Prefer one owner/DRI to add new <Build Include=...> entries; rebase early.");
}
  if (keys.has("sqlproj_inclusion_drift")) {
  actions.push("Run SQLProj hygiene audit (disk vs .sqlproj includes) and add missing <Build Include=...> entries.");
  actions.push("Add a pipeline gate: fail build if missing_from_sqlproj.txt > 0.");
  actions.push("Process fix: require pull/rebase before adding new SQL scripts; assign one DRI for .sqlproj edits.");
}


  // Keep your general delivery actions too
  if (keys.has("churn")) actions.push("Lock acceptance criteria + single DRI for next 24h.");
  if (keys.has("handoff")) actions.push("Run a 10-min handoff huddle; assign single DRI.");
  if (keys.has("aging")) actions.push("Split into 2–3 smaller tasks; remove blockers explicitly.");

  if (!actions.length) actions.push("No major risk flags. Proceed; add a short status note.");
  return actions;
}

export function formatSummary(scored) {
  const top = scored.signals
    .slice(0, 5)
    .map((s) => `- ${s.key.toUpperCase()}: ${s.reason}`)
    .join("\n");

  const next = scored.nextActions.map((a) => `- ${a}`).join("\n");

  return `Risk score: ${scored.riskScore}/100\n\nSignals:\n${top}\n\nNext actions:\n${next}`;
}
