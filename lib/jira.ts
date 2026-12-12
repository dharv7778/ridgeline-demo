// Server only: reads the Jira API token. Never import this from a client component.

const TIMEOUT_MS = 8000;

export type JiraResult = { ok: true; key: string } | { ok: false; status: number };

// Creates a Jira Service Management request in the configured service desk.
// Auth: Basic email:api_token. Returns the issue key (e.g. SUP-12).
export async function createServiceRequest(
  summary: string,
  description: string
): Promise<JiraResult> {
  const {
    JIRA_BASE_URL,
    JIRA_EMAIL,
    JIRA_API_TOKEN,
    JIRA_SERVICE_DESK_ID,
    JIRA_REQUEST_TYPE_ID
  } = process.env;

  if (
    !JIRA_BASE_URL ||
    !JIRA_EMAIL ||
    !JIRA_API_TOKEN ||
    !JIRA_SERVICE_DESK_ID ||
    !JIRA_REQUEST_TYPE_ID
  ) {
    console.error('Jira: missing configuration');
    return { ok: false, status: 0 };
  }

  const auth = Buffer.from(`${JIRA_EMAIL}:${JIRA_API_TOKEN}`).toString('base64');

  try {
    const res = await fetch(
      `${JIRA_BASE_URL.replace(/\/+$/, '')}/rest/servicedeskapi/request`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          Accept: 'application/json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          serviceDeskId: JIRA_SERVICE_DESK_ID,
          requestTypeId: JIRA_REQUEST_TYPE_ID,
          requestFieldValues: { summary, description }
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS)
      }
    );

    if (!res.ok) {
      // Status only: no headers, token or request body in logs.
      console.error(`Jira: create request failed with HTTP ${res.status}`);
      return { ok: false, status: res.status };
    }

    const body = await res.json().catch(() => null);
    const key = typeof body?.issueKey === 'string' ? body.issueKey : null;
    if (!key) {
      console.error('Jira: response had no issueKey');
      return { ok: false, status: res.status };
    }
    return { ok: true, key };
  } catch (err) {
    const reason = err instanceof Error ? err.name : 'unknown';
    console.error(`Jira: request did not complete (${reason})`);
    return { ok: false, status: 0 };
  }
}
