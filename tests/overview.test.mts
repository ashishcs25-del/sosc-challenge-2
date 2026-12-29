import assert from "node:assert/strict";
import test from "node:test";
import type { TreeItem } from "../lib/repo/build-tree.ts";
import { buildRepositoryOverview } from "../lib/repo/overview.ts";

function file(path: string): TreeItem {
  return { name: path, path, kind: "file", size: 20, children: [] };
}

function dir(path: string, children: TreeItem[] = []): TreeItem {
  return { name: path, path, kind: "directory", size: null, children };
}

const README = {
  path: "README.md",
  markdown: [
    "# Demo",
    "",
    "[![Build](https://example.com/badge.svg)](https://example.com/ci)",
    "",
    "Demo helps people organize **bookmarks** into searchable collections.",
    "",
    "## Installation",
    "",
    "Run the installer before using the tool.",
  ].join("\n"),
};

test("prefers the README introduction for the project summary", () => {
  const overview = buildRepositoryOverview({
    description: "Short GitHub description",
    readme: README,
    tree: [file("README.md")],
    topLevelOnly: false,
  });

  assert.deepEqual(overview.summary, {
    source: "readme",
    text: "Demo helps people organize bookmarks into searchable collections.",
  });
});

test("falls back to the description, then an honest no-summary message", () => {
  const noIntroReadme = {
    path: "README.md",
    markdown: "# Tool\n\n## Installation\n\nRun the installer before using the tool.",
  };

  assert.deepEqual(
    buildRepositoryOverview({
      description: "  A command-line bookmark organizer.  ",
      readme: noIntroReadme,
      tree: [],
      topLevelOnly: false,
    }).summary,
    { source: "description", text: "A command-line bookmark organizer." },
  );

  const empty = buildRepositoryOverview({
    description: null,
    readme: null,
    tree: [],
    topLevelOnly: false,
  });

  assert.equal(empty.summary.source, "none");
  assert.match(empty.summary.text, /not enough information/i);
  assert.match(empty.organization.intro, /No folders or files/i);
});

test("highlights main folders and notable root files without listing everything", () => {
  const tree = [
    dir("packages"),
    dir("config"),
    dir("public"),
    dir("scripts"),
    dir("docs"),
    dir("tests"),
    dir("src"),
    file("foo.xyz"),
    file("LICENSE"),
    file("Dockerfile"),
    file("package.json"),
    file("README.md"),
  ];

  const overview = buildRepositoryOverview({
    description: null,
    readme: README,
    tree,
    topLevelOnly: false,
  });

  assert.match(overview.organization.intro, /7 top-level folders/);
  assert.match(overview.organization.intro, /5 top-level files/);
  assert.deepEqual(
    overview.organization.areas.map((area) => area.name),
    ["packages", "config", "public", "scripts", "docs", "tests", "README.md", "package.json", "Dockerfile", "LICENSE"],
  );
  assert.equal(overview.organization.areas[0].explanation.confidence, "likely");
  assert.match(overview.organization.areas[6].explanation.text, /README/i);
  assert.match(overview.organization.note ?? "", /remaining 2 top-level items/i);
});

test("describes a repository with only root files and no omitted-item note", () => {
  const overview = buildRepositoryOverview({
    description: "A tiny example repository.",
    readme: null,
    tree: [file("README.md")],
    topLevelOnly: false,
  });

  assert.match(overview.organization.intro, /no top-level folders and 1 top-level file/);
  assert.deepEqual(overview.organization.areas.map((area) => area.name), ["README.md"]);
  assert.equal(overview.organization.note, null);
});

test("is explicit when only top-level folders were loaded", () => {
  const overview = buildRepositoryOverview({
    description: "A large app.",
    readme: null,
    tree: [dir("app"), dir("src"), dir("mystery")],
    topLevelOnly: true,
  });

  assert.match(overview.organization.intro, /Only the top level was loaded/);
  assert.match(overview.organization.intro, /3 top-level folders and no top-level files/);

  const app = overview.organization.areas.find((area) => area.name === "app");
  const mystery = overview.organization.areas.find((area) => area.name === "mystery");

  assert.equal(app?.explanation.confidence, "guess");
  assert.match(app?.explanation.text ?? "", /not loaded/i);
  assert.equal(mystery?.explanation.confidence, "unknown");
  assert.match(mystery?.explanation.text ?? "", /not loaded/i);
  assert.equal(overview.organization.note, null);
});
