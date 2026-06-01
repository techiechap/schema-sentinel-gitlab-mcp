import express from "express";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { postGitLabMergeRequestComment, createGitLabBlockerIssue } from "../adapters/gitlabApiAdapter.js";
import { scoreIssueFromData } from "../shared/scoring.js";
import { renderReleaseComment } from "../shared/releaseComment.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const demoPayload = JSON.parse(
  fs.readFileSync(path.join(__dirname, "../../config/demo.gitlab.mr.json"), "utf8")
);

const app = express();
app.use(express.json());

app.get("/healthz", (_req, res) => {
  res.json({
    ok: true,
    service: "schema-sentinel",
    status: "running",
    version: "0.1.0"
  });
});

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    service: "schema-sentinel",
    status: "running",
    version: "0.1.0"
  });
});

app.get("/", (_req, res) => {
  const mr = demoPayload.mergeRequest;

  res.type("html").send(pageShell(`
    <section class="hero">
      <div>
        <p class="eyebrow">GitLab Track · DB Release Risk Agent</p>
        <h1>🏁 SchemaSentinel</h1>
        <p class="subtitle">
          An AI release engineer that reviews GitLab merge requests for SQLProj, DACPAC,
          database migration, and release-readiness risk before bad changes hit production.
        </p>
      </div>
    </section>

    <section class="grid">
      <div class="card">
        <h2>Demo Merge Request</h2>
        <div class="kv"><span>Project</span><strong>${escapeHtml(demoPayload.project)}</strong></div>
        <div class="kv"><span>MR</span><strong>!${escapeHtml(String(mr.iid))} — ${escapeHtml(mr.title)}</strong></div>
        <div class="kv"><span>Branch</span><strong>${escapeHtml(mr.sourceBranch)} → ${escapeHtml(mr.targetBranch)}</strong></div>
        <div class="kv"><span>Pipeline</span><strong class="bad">${escapeHtml(mr.pipeline?.status || "unknown")}</strong></div>
        <div class="kv"><span>Labels</span><strong>${escapeHtml((mr.labels || []).join(", ") || "none")}</strong></div>

        <form method="POST" action="/demo/review">
          <button type="submit">Run SchemaSentinel Review</button>
        </form>
      </div>

      <div class="card">
        <h2>What SchemaSentinel Checks</h2>
        <ul>
          <li>SQL files added but missing from <code>.sqlproj</code></li>
          <li>DACPAC failure patterns like SQL71501, SQL70001, Msg 213/121</li>
          <li>Possible data-loss deployment blocks</li>
          <li>Direct-to-dev or branch-policy bypass risk</li>
          <li>Missing deployment notes and rollback plan</li>
        </ul>
      </div>
    </section>
  `));
});

app.post("/demo/review", (_req, res) => {
  const review = buildReview(demoPayload, {
    actionsTaken: [
      "Prepared GitLab MR comment",
      "Identified release blockers",
      "Recommended DBA and DevSecOps review before merge"
    ]
  });

  res.type("html").send(pageShell(`
    <section class="hero">
      <p class="eyebrow">SchemaSentinel Review Result</p>
      <h1>🏁 Release Decision: <span class="${review.decision === "HOLD" ? "bad" : "good"}">${escapeHtml(review.decision)}</span></h1>
      <p class="subtitle">
        SchemaSentinel reviewed MR !${escapeHtml(String(demoPayload.mergeRequest.iid))}
        and generated a release-readiness decision with evidence.
      </p>
    </section>

    <section class="score-row">
      <div class="metric">
        <span>Decision</span>
        <strong class="${review.decision === "HOLD" ? "bad" : "good"}">${escapeHtml(review.decision)}</strong>
      </div>
      <div class="metric">
        <span>Risk Score</span>
        <strong>${escapeHtml(String(review.riskScore))}/100</strong>
      </div>
      <div class="metric">
        <span>Pipeline</span>
        <strong class="bad">${escapeHtml(demoPayload.mergeRequest.pipeline?.status || "unknown")}</strong>
      </div>
      <div class="metric">
        <span>Signals</span>
        <strong>${escapeHtml(String(review.signals.length))}</strong>
      </div>
    </section>

    <section class="grid">
      <div class="card">
        <h2>Top Risk Signals</h2>
        <ul>
          ${review.signals.slice(0, 8).map(s => `
            <li><strong>${escapeHtml(String(s.severity).toUpperCase())}</strong> · <code>${escapeHtml(s.key)}</code><br/>
              ${escapeHtml(s.reason)}
            </li>
          `).join("")}
        </ul>
      </div>

      <div class="card">
        <h2>Top Next Actions</h2>
        <ul>
          ${review.nextActions.slice(0, 6).map(a => `<li>${escapeHtml(a)}</li>`).join("")}
        </ul>
      </div>
    </section>

    <section class="card">
      <h2>Generated GitLab MR Comment</h2>
      <pre>${escapeHtml(review.comment)}</pre>
    </section>

    <p><a href="/">← Back to demo</a></p>
  `));
});

app.post("/api/review", async (req, res) => {
  const payload = req.body?.project ? req.body : demoPayload;
  const takeAction = req.body?.takeAction === true;

  const actionsTaken = takeAction
    ? [
        "Prepared GitLab MR comment",
        "Identified release blockers",
        "Tagged release owner for human approval"
      ]
    : [];

  const review = buildReview(payload, { actionsTaken });

  let externalAction = null;

  if (takeAction && req.body?.actionProvider === "gitlab") {
    const projectId = req.body?.projectId || process.env.GITLAB_PROJECT_ID || payload.project;
    const mrIid = req.body?.mrIid || process.env.GITLAB_MR_IID || payload.mergeRequest.iid;

    try {
      const commentResult = await postGitLabMergeRequestComment({
        projectId,
        mrIid,
        body: review.comment
      });

      const issueResult = await createGitLabBlockerIssue({
        projectId,
        title: `[SchemaSentinel] Release blocker for MR !${mrIid}: ${review.decision}`,
        description: review.comment
      });

      externalAction = {
        provider: "gitlab",
        projectId,
        mrIid,
        commentResult,
        issueResult
      };

      if (commentResult.ok) {
        actionsTaken.push(`Posted GitLab MR comment to !${mrIid}`);
      } else {
        actionsTaken.push(`GitLab MR comment failed: ${commentResult.status || "unknown"}`);
      }

      if (issueResult.ok) {
        actionsTaken.push(`Created GitLab blocker issue: ${issueResult.issueUrl}`);
      } else {
        actionsTaken.push(`GitLab issue creation failed: ${issueResult.status || "unknown"}`);
      }
    } catch (err) {
      externalAction = {
        provider: "gitlab",
        ok: false,
        error: err.message
      };

      actionsTaken.push(`GitLab action failed: ${err.message}`);
    }
  } else if (takeAction) {
    actionsTaken.push("Simulated GitLab MR comment");
    actionsTaken.push("Simulated blocker issue creation");
  }

  res.json({
    project: payload.project,
    mergeRequest: payload.mergeRequest,
    decision: review.decision,
    riskScore: review.riskScore,
    signals: review.signals,
    nextActions: review.nextActions,
    actionsTaken,
    externalAction,
    comment: review.comment
  });
});

function buildReview(payload, { actionsTaken = [] } = {}) {
  const scored = scoreIssueFromData(
    payload.issueLikeMetrics,
    { rules: payload.rules },
    { rules: payload.rules }
  );

  const result = renderReleaseComment({
    mr: payload.mergeRequest,
    scored,
    actionsTaken
  });

  return {
    decision: result.decision,
    riskScore: scored.riskScore,
    signals: scored.signals || [],
    nextActions: scored.nextActions || [],
    comment: result.body
  };
}

function pageShell(content) {
  return `
    <html>
      <head>
        <title>SchemaSentinel</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            margin: 0;
            background: #f6f7f9;
            color: #17202a;
          }
          main {
            max-width: 1120px;
            margin: 0 auto;
            padding: 40px 24px;
          }
          .hero {
            background: #111827;
            color: white;
            border-radius: 18px;
            padding: 32px;
            margin-bottom: 24px;
          }
          .eyebrow {
            text-transform: uppercase;
            letter-spacing: 0.08em;
            font-size: 12px;
            color: #93c5fd;
            font-weight: 700;
          }
          h1 {
            margin: 8px 0 12px;
            font-size: 36px;
          }
          h2 {
            margin-top: 0;
          }
          .subtitle {
            font-size: 18px;
            line-height: 1.5;
            max-width: 850px;
            color: #d1d5db;
          }
          .grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 20px;
          }
          .card, .metric {
            background: white;
            border: 1px solid #e5e7eb;
            border-radius: 16px;
            padding: 24px;
            box-shadow: 0 8px 20px rgba(15, 23, 42, 0.06);
          }
          .score-row {
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 16px;
            margin-bottom: 20px;
          }
          .metric span, .kv span {
            display: block;
            color: #6b7280;
            font-size: 13px;
            margin-bottom: 6px;
          }
          .metric strong {
            font-size: 24px;
          }
          .kv {
            margin: 16px 0;
          }
          .bad {
            color: #dc2626;
          }
          .good {
            color: #16a34a;
          }
          button {
            margin-top: 18px;
            padding: 12px 18px;
            border: 0;
            border-radius: 10px;
            background: #2563eb;
            color: white;
            font-weight: 700;
            font-size: 15px;
            cursor: pointer;
          }
          button:hover {
            background: #1d4ed8;
          }
          li {
            margin-bottom: 12px;
            line-height: 1.4;
          }
          code {
            background: #eef2ff;
            padding: 2px 6px;
            border-radius: 6px;
          }
          pre {
            white-space: pre-wrap;
            background: #0f172a;
            color: #e5e7eb;
            border-radius: 14px;
            padding: 20px;
            overflow-x: auto;
          }
          a {
            color: #2563eb;
            font-weight: 700;
            text-decoration: none;
          }
          @media (max-width: 800px) {
            .grid, .score-row {
              grid-template-columns: 1fr;
            }
          }
        </style>
      </head>
      <body>
        <main>${content}</main>
      </body>
    </html>
  `;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

const port = process.env.PORT || 8080;

app.listen(port, () => {
  console.log(`SchemaSentinel Agent running on http://localhost:${port}`);
});
