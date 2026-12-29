import { cacheLife } from "next/cache";
import {
  GitHubApiError,
  githubGetJson,
  type GitHubErrorCode,
} from "../github/client";
import {
  buildTree,
  countTree,
  type RawTreeEntry,
  type TreeCounts,
  type TreeItem,
} from "./build-tree";
import { decodeReadmePayload, type RepositoryReadme } from "./readme";

export interface RepositoryStructure {
  owner: string;
  name: string;
  fullName: string;
  description: string | null;
  htmlUrl: string;
  defaultBranch: string;
  language: string | null;
  /** Decoded README text when GitHub provides one; otherwise null. */
  readme: RepositoryReadme | null;
  tree: TreeItem[];
  counts: TreeCounts;
  /**
   * True when the full tree was too large, so only top-level folders and files
   * were loaded. Callers must not present this as the complete structure.
   */
  topLevelOnly: boolean;
}

// A full tree rendered on the server is intentionally bounded for this slice.
// Larger or truncated trees fall back to a complete top-level listing instead
// of sending a huge or misleading partial tree to the browser.
const FULL_TREE_ENTRY_LIMIT = 1500;

export interface RepositoryLookupError {
  code: GitHubErrorCode;
  /** ISO timestamp for when a rate limit is expected to reset, when known. */
  retryAt: string | null;
}

export type RepositoryLookupResult =
  | { ok: true; repository: RepositoryStructure }
  | { ok: false; error: RepositoryLookupError };

interface RepositoryMetadata {
  owner: string;
  name: string;
  fullName: string;
  description: string | null;
  htmlUrl: string;
  defaultBranch: string;
  language: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invalidResponse(): GitHubApiError {
  return new GitHubApiError("invalid-response", "GitHub returned repository data in an unexpected shape.");
}

function parseMetadata(raw: unknown): RepositoryMetadata {
  if (
    !isRecord(raw) ||
    !isRecord(raw.owner) ||
    typeof raw.owner.login !== "string" ||
    typeof raw.name !== "string" ||
    typeof raw.full_name !== "string" ||
    typeof raw.html_url !== "string" ||
    typeof raw.default_branch !== "string" ||
    typeof raw.private !== "boolean"
  ) {
    throw invalidResponse();
  }

  if (raw.private) {
    throw new GitHubApiError("private", "Only public repositories are supported.");
  }

  if (
    !raw.owner.login.trim() ||
    !raw.name.trim() ||
    !raw.full_name.trim() ||
    !raw.default_branch.trim() ||
    !raw.html_url.startsWith("https://github.com/")
  ) {
    throw invalidResponse();
  }

  return {
    owner: raw.owner.login,
    name: raw.name,
    fullName: raw.full_name,
    description: typeof raw.description === "string" ? raw.description : null,
    htmlUrl: raw.html_url,
    defaultBranch: raw.default_branch,
    language: typeof raw.language === "string" ? raw.language : null,
  };
}

function parseTreeResponse(raw: unknown): { entries: RawTreeEntry[]; truncated: boolean } {
  if (!isRecord(raw) || !Array.isArray(raw.tree) || typeof raw.truncated !== "boolean") {
    throw invalidResponse();
  }

  const entries: RawTreeEntry[] = [];

  for (const entry of raw.tree) {
    if (!isRecord(entry) || typeof entry.path !== "string" || typeof entry.type !== "string") {
      continue;
    }

    const size =
      typeof entry.size === "number" && Number.isFinite(entry.size) ? entry.size : undefined;

    entries.push({ path: entry.path, type: entry.type, size });
  }

  return { entries, truncated: raw.truncated };
}

function parseTopLevelContents(raw: unknown): RawTreeEntry[] {
  if (!Array.isArray(raw)) {
    throw invalidResponse();
  }

  const entries: RawTreeEntry[] = [];

  for (const item of raw) {
    if (
      !isRecord(item) ||
      typeof item.path !== "string" ||
      typeof item.type !== "string"
    ) {
      continue;
    }

    if (item.type !== "dir" && item.type !== "file" && item.type !== "symlink") {
      continue;
    }

    entries.push({
      path: item.path,
      type: item.type === "dir" ? "tree" : "blob",
      size:
        typeof item.size === "number" && Number.isFinite(item.size) ? item.size : undefined,
    });
  }

  return entries;
}

async function loadReadme(
  repoApiPath: string,
  defaultBranch: string,
): Promise<RepositoryReadme | null> {
  try {
    const raw = await githubGetJson(
      `${repoApiPath}/readme?ref=${encodeURIComponent(defaultBranch)}`,
    );
    return decodeReadmePayload(raw);
  } catch (error) {
    if (error instanceof GitHubApiError) {
      // The README is optional. A missing or temporarily unavailable README
      // should not hide the repository structure that was already loaded.
      return null;
    }

    throw error;
  }
}

/**
 * Cached implementation. It receives lowercase owner/repo names so URLs that
 * differ only by casing share one cache entry. Display casing always comes
 * from GitHub's canonical metadata.
 *
 * Expected GitHub failures are returned as serializable values rather than
 * thrown: errors thrown inside a cached function lose their custom class and
 * properties when they cross the cache serialization boundary.
 *
 * Successful lookups are cached for the "hours" profile. Failures use a short
 * cache lifetime so a temporary rate limit or network problem can recover.
 */
async function getCachedRepositoryStructure(
  owner: string,
  repo: string,
): Promise<RepositoryLookupResult> {
  "use cache";

  try {
    const ownerPath = encodeURIComponent(owner);
    const repoPath = encodeURIComponent(repo);
    const repoApiPath = `/repos/${ownerPath}/${repoPath}`;

    const metadata = parseMetadata(await githubGetJson(repoApiPath));
    const treePath = `${repoApiPath}/git/trees/${encodeURIComponent(metadata.defaultBranch)}?recursive=1`;
    const { entries, truncated } = parseTreeResponse(await githubGetJson(treePath));

    let tree: TreeItem[];
    let topLevelOnly = false;

    if (truncated || entries.length > FULL_TREE_ENTRY_LIMIT) {
      const encodedRef = encodeURIComponent(metadata.defaultBranch);
      const topLevel = parseTopLevelContents(
        await githubGetJson(`${repoApiPath}/contents?ref=${encodedRef}`),
      );
      tree = buildTree(topLevel);
      topLevelOnly = true;
    } else {
      tree = buildTree(entries);
    }

    const readme = await loadReadme(repoApiPath, metadata.defaultBranch);

    cacheLife("hours");

    return {
      ok: true,
      repository: {
        owner: metadata.owner,
        name: metadata.name,
        fullName: metadata.fullName,
        description: metadata.description,
        htmlUrl: metadata.htmlUrl,
        defaultBranch: metadata.defaultBranch,
        language: metadata.language,
        readme,
        tree,
        counts: countTree(tree),
        topLevelOnly,
      },
    };
  } catch (error) {
    if (error instanceof GitHubApiError) {
      cacheLife({ stale: 1, revalidate: 30, expire: 60 });

      return {
        ok: false,
        error: {
          code: error.code,
          retryAt: error.retryAt ? error.retryAt.toISOString() : null,
        },
      };
    }

    // Unexpected bugs should not be disguised as GitHub failures.
    throw error;
  }
}

/**
 * Loads a public repository's metadata and its default-branch tree.
 * Expected failures are returned as values; unexpected failures throw.
 */
export async function getRepositoryStructure(
  owner: string,
  repo: string,
): Promise<RepositoryLookupResult> {
  return getCachedRepositoryStructure(owner.toLowerCase(), repo.toLowerCase());
}
