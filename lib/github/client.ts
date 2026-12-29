const GITHUB_API_BASE = "https://api.github.com";
const GITHUB_API_VERSION = "2022-11-28";
const REQUEST_TIMEOUT_MS = 10_000;

export type GitHubErrorCode =
  | "not-found"
  | "private"
  | "empty"
  | "rate-limit"
  | "unavailable"
  | "invalid-response";

export class GitHubApiError extends Error {
  readonly code: GitHubErrorCode;
  readonly status: number | null;
  readonly retryAt: Date | null;

  constructor(
    code: GitHubErrorCode,
    message: string,
    options: { status?: number; retryAt?: Date | null } = {},
  ) {
    super(message);
    this.name = "GitHubApiError";
    this.code = code;
    this.status = options.status ?? null;
    this.retryAt = options.retryAt ?? null;
  }
}

function buildHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": GITHUB_API_VERSION,
    "User-Agent": "codebase-navigator",
  };

  // The token is optional. When present it must stay on the server.
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
}

function getRetryAt(response: Response): Date | null {
  const retryAfter = response.headers.get("retry-after");

  if (retryAfter) {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds) && seconds >= 0) {
      return new Date(Date.now() + seconds * 1000);
    }

    const retryDate = Date.parse(retryAfter);
    if (!Number.isNaN(retryDate)) {
      return new Date(retryDate);
    }
  }

  const reset = response.headers.get("x-ratelimit-reset");
  if (reset) {
    const epochSeconds = Number(reset);
    if (Number.isFinite(epochSeconds) && epochSeconds > 0) {
      return new Date(epochSeconds * 1000);
    }
  }

  return null;
}

async function toGitHubError(response: Response): Promise<GitHubApiError> {
  let responseBody = "";
  try {
    responseBody = await response.text();
  } catch {
    // The status code and headers are still enough to classify the error.
  }

  if (response.status === 403 || response.status === 429) {
    const remaining = response.headers.get("x-ratelimit-remaining");
    const isRateLimited =
      response.status === 429 ||
      remaining === "0" ||
      response.headers.has("retry-after") ||
      /rate limit/i.test(responseBody);

    if (isRateLimited) {
      return new GitHubApiError("rate-limit", "GitHub's API request limit was reached.", {
        status: response.status,
        retryAt: getRetryAt(response),
      });
    }
  }

  if (response.status === 404) {
    return new GitHubApiError("not-found", "GitHub could not find this repository.", {
      status: response.status,
    });
  }

  if (response.status === 409) {
    return new GitHubApiError("empty", "This repository does not have any commits yet.", {
      status: response.status,
    });
  }

  return new GitHubApiError("unavailable", `GitHub request failed with status ${response.status}.`, {
    status: response.status,
  });
}

async function fetchGitHub(path: string): Promise<Response> {
  const url = `${GITHUB_API_BASE}${path}`;

  try {
    return await fetch(url, {
      method: "GET",
      headers: buildHeaders(),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (error) {
    const timedOut = error instanceof DOMException && error.name === "TimeoutError";

    throw new GitHubApiError(
      "unavailable",
      timedOut ? "GitHub did not respond before the request timed out." : "Could not connect to GitHub.",
    );
  }
}

/**
 * Performs a GET request against the fixed GitHub API host and returns parsed
 * JSON. The caller is responsible for validating the shape of the response.
 */
export async function githubGetJson(path: string): Promise<unknown> {
  const response = await fetchGitHub(path);

  if (!response.ok) {
    throw await toGitHubError(response);
  }

  try {
    return (await response.json()) as unknown;
  } catch {
    throw new GitHubApiError("invalid-response", "GitHub returned a response that was not valid JSON.");
  }
}
