import assert from "node:assert/strict";
import test from "node:test";
import {
  buildTree,
  countDirectoryContents,
  countTree,
  type RawTreeEntry,
  type TreeItem,
} from "../lib/repo/build-tree.ts";

function names(items: TreeItem[]): string[] {
  return items.map((item) => item.name);
}

test("builds a nested tree with folders before files, sorted case-insensitively", () => {
  const entries: RawTreeEntry[] = [
    { path: "README.md", type: "blob", size: 120 },
    { path: "src", type: "tree" },
    { path: "src/components", type: "tree" },
    { path: "src/components/Button.tsx", type: "blob", size: 500 },
    { path: "src/index.ts", type: "blob", size: 42 },
    { path: "src/README.md", type: "blob", size: 10 },
    { path: "docs/guide.md", type: "blob", size: 30 },
    { path: "Zebra.txt", type: "blob", size: 1 },
    { path: "alpha", type: "blob", size: 0 },
    { path: "vendor/submodule", type: "commit" },
  ];

  const tree = buildTree(entries);

  assert.deepEqual(names(tree), ["docs", "src", "alpha", "README.md", "Zebra.txt"]);
  assert.deepEqual(names(tree[0].children), ["guide.md"]);

  const src = tree[1];
  assert.equal(src.kind, "directory");
  assert.deepEqual(names(src.children), ["components", "index.ts", "README.md"]);
  assert.deepEqual(names(src.children[0].children), ["Button.tsx"]);

  assert.deepEqual(src.children[0].children[0], {
    name: "Button.tsx",
    path: "src/components/Button.tsx",
    kind: "file",
    size: 500,
    children: [],
  });

  assert.deepEqual(countTree(tree), { files: 7, directories: 3 });
});

test("returns an empty list for an empty repository", () => {
  assert.deepEqual(buildTree([]), []);
  assert.deepEqual(countTree([]), { files: 0, directories: 0 });
});

test("skips malformed paths and unknown entry types instead of guessing", () => {
  const entries = [
    { path: "", type: "blob" },
    { path: "/leading-slash", type: "blob" },
    { path: "double//slash", type: "blob" },
    { path: "trailing/", type: "blob" },
    { path: "../outside", type: "blob" },
    { path: "a/./b", type: "blob" },
    { path: 123, type: "blob" },
    { path: "secret", type: "unknown" },
    { path: "ok.txt", type: "blob", size: 5 },
  ] as unknown as RawTreeEntry[];

  const tree = buildTree(entries);

  assert.deepEqual(names(tree), ["ok.txt"]);
  assert.deepEqual(tree[0], {
    name: "ok.txt",
    path: "ok.txt",
    kind: "file",
    size: 5,
    children: [],
  });
});

test("handles duplicate entries and invalid file sizes", () => {
  const tree = buildTree([
    { path: "docs/readme.md", type: "blob", size: 10 },
    { path: "docs/readme.md", type: "blob", size: 12 },
    { path: "docs", type: "tree" },
    { path: "big.bin", type: "blob", size: -1 },
    { path: "odd.bin", type: "blob", size: Number.NaN },
    { path: "missing-size.txt", type: "blob" },
  ]);

  assert.deepEqual(names(tree), ["docs", "big.bin", "missing-size.txt", "odd.bin"]);

  const docs = tree[0];
  assert.deepEqual(names(docs.children), ["readme.md"]);
  assert.equal(docs.children[0].size, 10);

  const files = tree.slice(1);
  assert.deepEqual(
    files.map((file) => file.size),
    [null, null, null],
  );
});

test("keeps a folder when a file path and folder path conflict", () => {
  // This should not happen in a real Git tree, but external data is untrusted.
  const tree = buildTree([
    { path: "thing", type: "blob", size: 3 },
    { path: "thing/inside.txt", type: "blob", size: 4 },
  ]);

  assert.equal(tree.length, 1);
  assert.equal(tree[0].kind, "directory");
  assert.equal(tree[0].size, null);
  assert.deepEqual(names(tree[0].children), ["inside.txt"]);
});

test("counts files and subfolders inside a folder at every depth", () => {
  const tree = buildTree([
    { path: "src/index.ts", type: "blob", size: 10 },
    { path: "src/components", type: "tree" },
    { path: "src/components/Button.tsx", type: "blob", size: 20 },
    { path: "src/components/forms", type: "tree" },
    { path: "src/components/forms/Input.tsx", type: "blob", size: 30 },
    { path: "empty", type: "tree" },
  ]);

  const src = tree.find((item) => item.name === "src");
  const empty = tree.find((item) => item.name === "empty");

  assert.ok(src);
  assert.ok(empty);
  assert.deepEqual(countDirectoryContents(src), { files: 3, subfolders: 2 });
  assert.deepEqual(countDirectoryContents(src.children[0]), { files: 2, subfolders: 1 });
  assert.deepEqual(countDirectoryContents(empty), { files: 0, subfolders: 0 });
});
