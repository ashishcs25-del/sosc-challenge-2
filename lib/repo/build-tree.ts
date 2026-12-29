export type TreeItemKind = "file" | "directory";

export interface TreeItem {
  name: string;
  /** Full path from the repository root, using forward slashes. */
  path: string;
  kind: TreeItemKind;
  /** File size in bytes when GitHub reports it; null for folders. */
  size: number | null;
  /** Sorted children for folders; always empty for files. */
  children: TreeItem[];
}

export interface RawTreeEntry {
  path: string;
  type: string;
  size?: number;
}

export interface TreeCounts {
  files: number;
  directories: number;
}

interface MutableItem {
  name: string;
  path: string;
  kind: TreeItemKind;
  size: number | null;
  children: Map<string, MutableItem>;
}

function isValidPath(path: string): boolean {
  if (!path) {
    return false;
  }

  const segments = path.split("/");
  return segments.every((segment) => segment.length > 0 && segment !== "." && segment !== "..");
}

function createItem(name: string, path: string, kind: TreeItemKind, size: number | null): MutableItem {
  return { name, path, kind, size, children: new Map() };
}

function compareItems(a: TreeItem, b: TreeItem): number {
  if (a.kind !== b.kind) {
    return a.kind === "directory" ? -1 : 1;
  }

  const aLower = a.name.toLowerCase();
  const bLower = b.name.toLowerCase();

  if (aLower < bLower) return -1;
  if (aLower > bLower) return 1;
  if (a.name < b.name) return -1;
  if (a.name > b.name) return 1;
  return 0;
}

function toTreeItems(nodes: Map<string, MutableItem>): TreeItem[] {
  const items: TreeItem[] = [];

  for (const node of nodes.values()) {
    const children = node.kind === "directory" ? toTreeItems(node.children) : [];

    items.push({
      name: node.name,
      path: node.path,
      kind: node.kind,
      size: node.size,
      children,
    });
  }

  return items.sort(compareItems);
}

/**
 * Converts GitHub's flat list of paths into a sorted folder/file hierarchy.
 * Directories are listed before files. Submodule ("commit") entries and
 * malformed paths are skipped rather than guessed at.
 */
export function buildTree(entries: RawTreeEntry[]): TreeItem[] {
  const root = new Map<string, MutableItem>();

  for (const entry of entries) {
    if (entry.type !== "blob" && entry.type !== "tree") {
      continue;
    }

    if (typeof entry.path !== "string" || !isValidPath(entry.path)) {
      continue;
    }

    const segments = entry.path.split("/");
    let currentLevel = root;

    for (let index = 0; index < segments.length; index += 1) {
      const name = segments[index];
      const path = segments.slice(0, index + 1).join("/");
      const isLeaf = index === segments.length - 1;
      const kind: TreeItemKind = isLeaf && entry.type === "blob" ? "file" : "directory";
      const size =
        kind === "file" && typeof entry.size === "number" && Number.isFinite(entry.size) && entry.size >= 0
          ? entry.size
          : null;

      let item = currentLevel.get(name);

      if (!item) {
        item = createItem(name, path, kind, size);
        currentLevel.set(name, item);
      } else if (!isLeaf && item.kind !== "directory") {
        // A valid Git tree cannot have a file and folder at the same path.
        // Prefer the folder structure and keep going instead of crashing.
        item.kind = "directory";
        item.size = null;
      }

      currentLevel = item.children;
    }
  }

  return toTreeItems(root);
}

export function countTree(items: TreeItem[]): TreeCounts {
  let files = 0;
  let directories = 0;
  const stack = [...items];

  while (stack.length > 0) {
    const item = stack.pop();

    if (!item) {
      continue;
    }

    if (item.kind === "file") {
      files += 1;
    } else {
      directories += 1;
      stack.push(...item.children);
    }
  }

  return { files, directories };
}

export interface DirectoryContentCounts {
  files: number;
  subfolders: number;
}

/**
 * Counts every file and nested folder inside a folder. The folder itself is
 * not included. Callers must not use this when folder contents were not
 * loaded, such as top-level folders in the large-repository fallback.
 */
export function countDirectoryContents(directory: TreeItem): DirectoryContentCounts {
  let files = 0;
  let subfolders = 0;
  const stack = [...directory.children];

  while (stack.length > 0) {
    const item = stack.pop();

    if (!item) {
      continue;
    }

    if (item.kind === "file") {
      files += 1;
    } else {
      subfolders += 1;
      stack.push(...item.children);
    }
  }

  return { files, subfolders };
}
