/**
 * GitLab MCP Adapter
 *
 * This file defines the integration boundary between SchemaSentinel and GitLab MCP.
 * Demo mode currently uses config/demo.gitlab.mr.json.
 *
 * Production mode should replace demo payload loading with MCP tool calls for:
 * - merge request metadata
 * - changed files
 * - labels
 * - pipeline status
 * - MR comments
 * - blocker issue creation
 */

export async function getMergeRequestContext({ projectId, mrIid }) {
  throw new Error(
    `GitLab MCP adapter not wired yet for projectId=${projectId}, mrIid=${mrIid}`
  );
}

export async function postMergeRequestComment({ projectId, mrIid, body }) {
  throw new Error(
    `GitLab MCP post comment not wired yet for projectId=${projectId}, mrIid=${mrIid}`
  );
}

export async function createBlockerIssue({ projectId, title, description }) {
  throw new Error(
    `GitLab MCP create issue not wired yet for projectId=${projectId}`
  );
}
