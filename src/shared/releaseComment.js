export function renderReleaseComment({ mr, scored, actionsTaken = [] }) {
  const decision =
    scored.riskScore >= 70 ? "HOLD" :
    scored.riskScore >= 35 ? "REVIEW_REQUIRED" :
    "READY";

  const topSignals = (scored.signals || []).slice(0, 8);
  const topActions = (scored.nextActions || []).slice(0, 6);

  const lines = [];

  lines.push(`## 🏁 SchemaSentinel Release Review — MR !${mr.iid}`);
  lines.push("");
  lines.push(`**Decision:** ${decision}`);
  lines.push(`**Risk Score:** ${scored.riskScore}/100`);
  lines.push(`**Pipeline Status:** ${mr.pipeline?.status || "unknown"}`);
  lines.push("");

  lines.push("### Top Release Risk Signals");
  if (!topSignals.length) {
    lines.push("- No major release risks detected.");
  } else {
    for (const s of topSignals) {
      lines.push(`- **${String(s.severity).toUpperCase()}** \`${s.key}\`: ${s.reason}`);
    }
  }

  if ((scored.signals || []).length > topSignals.length) {
    lines.push(`- Additional signals detected: ${(scored.signals || []).length - topSignals.length}`);
  }

  lines.push("");
  lines.push("### Recommended Next Actions");
  if (!topActions.length) {
    lines.push("- No next actions required.");
  } else {
    for (const action of topActions) {
      lines.push(`- ${action}`);
    }
  }

  if ((scored.nextActions || []).length > topActions.length) {
    lines.push(`- Plus ${(scored.nextActions || []).length - topActions.length} additional hygiene actions.`);
  }

  lines.push("");
  lines.push("### Human Control");
  lines.push("SchemaSentinel does not auto-merge or approve production release. Final approval remains with the human reviewer.");

  if (actionsTaken.length) {
    lines.push("");
    lines.push("### Actions Taken");
    for (const action of actionsTaken) {
      lines.push(`- ${action}`);
    }
  }

  return {
    decision,
    body: lines.join("\n")
  };
}
