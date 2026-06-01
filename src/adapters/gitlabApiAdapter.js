function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is required`);
  }
  return value;
}

export async function postGitLabMergeRequestComment({ projectId, mrIid, body }) {
  const token = requireEnv("GITLAB_TOKEN");
  const host = process.env.GITLAB_HOST || "https://gitlab.com";

  const encodedProjectId = encodeURIComponent(projectId);
  const url = `${host}/api/v4/projects/${encodedProjectId}/merge_requests/${mrIid}/notes`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "PRIVATE-TOKEN": token,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ body })
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    return {
      ok: false,
      status: response.status,
      error: data
    };
  }

  return {
    ok: true,
    noteId: data.id,
    noteUrl: data.web_url || null,
    body: data.body
  };
}

export async function createGitLabBlockerIssue({ projectId, title, description }) {
  const token = requireEnv("GITLAB_TOKEN");
  const host = process.env.GITLAB_HOST || "https://gitlab.com";

  const encodedProjectId = encodeURIComponent(projectId);
  const url = `${host}/api/v4/projects/${encodedProjectId}/issues`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "PRIVATE-TOKEN": token,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      title,
      description,
      labels: "schema-sentinel,release-risk,database-change"
    })
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    return {
      ok: false,
      status: response.status,
      error: data
    };
  }

  return {
    ok: true,
    issueIid: data.iid,
    issueUrl: data.web_url
  };
}
