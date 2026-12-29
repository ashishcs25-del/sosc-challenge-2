import type { TreeItem } from "./build-tree.ts";
import { explainDirectory, explainFile, type ItemExplanation } from "./explanations.ts";
import { extractReadmeSummary, type RepositoryReadme } from "./readme.ts";

export type OverviewSummarySource = "readme" | "description" | "none";

export interface OverviewArea {
  name: string;
  path: string;
  kind: "directory" | "file";
  explanation: ItemExplanation;
}

export interface RepositoryOverview {
  summary: {
    text: string;
    source: OverviewSummarySource;
  };
  organization: {
    intro: string;
    areas: OverviewArea[];
    note: string | null;
  };
}

export interface OverviewInput {
  description: string | null;
  readme: RepositoryReadme | null;
  tree: TreeItem[];
  topLevelOnly: boolean;
}

const MAX_OVERVIEW_FOLDERS = 6;
const MAX_OVERVIEW_FILES = 4;

const KEY_ROOT_FILE_PATTERNS: RegExp[] = [
  /^readme($|\.)/i,
  /^(package\.json|pyproject\.toml|requirements\.txt|go\.mod|cargo\.toml|gemfile|composer\.json|pom\.xml|build\.gradle(\.kts)?|pubspec\.yaml)$/i,
  /^(dockerfile|docker-compose\.ya?ml|compose\.ya?ml)$/i,
  /^(licen[cs]e|copying)(\.[a-z0-9]+)?$/i,
  /^(tsconfig\.json|jsconfig\.json)$/i,
  /^(next|vite|webpack|eslint|prettier|jest|vitest|playwright|cypress)\.config\./i,
  /^(makefile|\.gitignore)$/i,
];

function keyFilePriority(name: string): number {
  for (let index = 0; index < KEY_ROOT_FILE_PATTERNS.length; index += 1) {
    if (KEY_ROOT_FILE_PATTERNS[index].test(name)) {
      return index;
    }
  }

  return -1;
}

function pluralize(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

function describeTopLevel(folders: number, files: number): string {
  if (folders > 0 && files > 0) {
    return `${pluralize(folders, "top-level folder", "top-level folders")} and ${pluralize(files, "top-level file", "top-level files")}`;
  }

  if (folders > 0) {
    return `${pluralize(folders, "top-level folder", "top-level folders")} and no top-level files`;
  }

  if (files > 0) {
    return `no top-level folders and ${pluralize(files, "top-level file", "top-level files")}`;
  }

  return "no top-level folders or files";
}

function buildOrganization(tree: TreeItem[], topLevelOnly: boolean): RepositoryOverview["organization"] {
  const topFolders = tree.filter((item) => item.kind === "directory");
  const rootFiles = tree.filter((item) => item.kind === "file");

  let intro = "No folders or files were found on the default branch.";

  if (tree.length > 0) {
    const counts = describeTopLevel(topFolders.length, rootFiles.length);

    intro = topLevelOnly
      ? `Only the top level was loaded, so this is the layout at that level: ${counts}.`
      : `At the top level, this repository has ${counts}. The main folders and a few notable root files are described below.`;
  }

  const areas: OverviewArea[] = topFolders.slice(0, MAX_OVERVIEW_FOLDERS).map((item) => ({
    name: item.name,
    path: item.path,
    kind: "directory",
    explanation: explainDirectory(item, { contentsAvailable: !topLevelOnly }),
  }));

  const keyFiles = rootFiles
    .map((item, originalIndex) => ({ item, originalIndex, priority: keyFilePriority(item.name) }))
    .filter((entry) => entry.priority >= 0)
    .sort((a, b) => a.priority - b.priority || a.originalIndex - b.originalIndex)
    .slice(0, MAX_OVERVIEW_FILES)
    .map((entry) => entry.item);

  for (const item of keyFiles) {
    areas.push({
      name: item.name,
      path: item.path,
      kind: "file",
      explanation: explainFile(item),
    });
  }

  const omittedCount = tree.length - areas.length;
  const note =
    omittedCount > 0
      ? `The folder and file tree below lists the remaining ${pluralize(omittedCount, "top-level item", "top-level items")}.`
      : null;

  return { intro, areas, note };
}

/**
 * Builds a deterministic, non-AI overview from three sources: the repository
 * description, the README introduction, and the repository's top-level tree.
 * When no source supports a project summary, it says so instead of guessing.
 */
export function buildRepositoryOverview(input: OverviewInput): RepositoryOverview {
  const readmeSummary = input.readme ? extractReadmeSummary(input.readme.markdown) : null;
  const description = input.description?.trim() ?? "";

  let summary: RepositoryOverview["summary"];

  if (readmeSummary) {
    summary = { text: readmeSummary, source: "readme" };
  } else if (description) {
    summary = { text: description, source: "description" };
  } else {
    summary = {
      text: "There is not enough information in the repository description or README introduction to summarize what this project does. The folders and files below may still help you explore it.",
      source: "none",
    };
  }

  return {
    summary,
    organization: buildOrganization(input.tree, input.topLevelOnly),
  };
}
