export type RepoUrlParseResult =
  | {
      ok: true;
      owner: string;
      repo: string;
      canonicalUrl: string;
    }
  | {
      ok: false;
      message: string;
    };

const EXAMPLE_URL = "https://github.com/owner/repo";
const MAX_INPUT_LENGTH = 2048;

// GitHub usernames and organization names: 1-39 letters, numbers, or single
// hyphens, and they cannot begin or end with a hyphen.
const OWNER_PATTERN = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;

// Repository names may contain letters, numbers, dots, underscores, and hyphens.
const REPO_PATTERN = /^[A-Za-z0-9._-]{1,100}$/;

function invalid(message: string): RepoUrlParseResult {
  return { ok: false, message };
}

function decodeSegment(segment: string): string | null {
  try {
    return decodeURIComponent(segment);
  } catch {
    return null;
  }
}

/**
 * Accepts a public GitHub repository home URL, such as
 * https://github.com/owner/repo. Query strings, hashes, trailing slashes, and a
 * trailing ".git" are ignored. Links to branches, folders, or files are
 * rejected because this MVP currently loads the repository's default branch.
 */
export function parseRepoUrl(input: string): RepoUrlParseResult {
  const raw = input.trim();

  if (!raw) {
    return invalid("Enter a GitHub repository URL.");
  }

  if (raw.length > MAX_INPUT_LENGTH) {
    return invalid(`That URL is too long. Use a URL like ${EXAMPLE_URL}.`);
  }

  // Allow the common "github.com/owner/repo" form without a scheme.
  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw);
  const candidate = hasScheme ? raw : `https://${raw}`;

  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return invalid(`Enter a valid GitHub repository URL, such as ${EXAMPLE_URL}.`);
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return invalid(`Use a web URL like ${EXAMPLE_URL}.`);
  }

  if (url.username || url.password) {
    return invalid("Remove the username or password from the URL and try again.");
  }

  const hostname = url.hostname.toLowerCase();
  if (hostname !== "github.com" && hostname !== "www.github.com") {
    return invalid(`Only GitHub repository URLs are supported. Use a URL like ${EXAMPLE_URL}.`);
  }

  const rawSegments = url.pathname.split("/").filter(Boolean);

  if (rawSegments.length === 0) {
    return invalid(`Include an owner and a repository name, such as ${EXAMPLE_URL}.`);
  }

  const segments = rawSegments.map(decodeSegment);
  if (segments.some((segment) => segment === null)) {
    return invalid("That URL contains an invalid encoded character. Check the URL and try again.");
  }

  if (segments.length > 2) {
    return invalid(
      `Use the repository's main page, like ${EXAMPLE_URL}. Links to branches, folders, or files aren't supported yet.`,
    );
  }

  if (segments.length < 2) {
    return invalid(`Include both an owner and a repository name, such as ${EXAMPLE_URL}.`);
  }

  const [owner, rawRepo] = segments as [string, string];
  const repo = rawRepo.endsWith(".git") ? rawRepo.slice(0, -4) : rawRepo;

  if (!OWNER_PATTERN.test(owner)) {
    return invalid(
      "That owner name doesn't look valid. GitHub owner names use letters, numbers, and single hyphens.",
    );
  }

  if (!REPO_PATTERN.test(repo) || repo === "." || repo === "..") {
    return invalid(
      "That repository name doesn't look valid. GitHub repository names use letters, numbers, dots, underscores, and hyphens.",
    );
  }

  return {
    ok: true,
    owner,
    repo,
    canonicalUrl: `https://github.com/${owner}/${repo}`,
  };
}
