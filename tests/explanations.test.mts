import assert from "node:assert/strict";
import test from "node:test";
import type { TreeItem } from "../lib/repo/build-tree.ts";
import {
  explainDirectory,
  explainFile,
  explainTreeItem,
} from "../lib/repo/explanations.ts";

function file(path: string, size = 10): TreeItem {
  return {
    name: path.split("/").at(-1) ?? path,
    path,
    kind: "file",
    size,
    children: [],
  };
}

function dir(path: string, children: TreeItem[] = []): TreeItem {
  return {
    name: path.split("/").at(-1) ?? path,
    path,
    kind: "directory",
    size: null,
    children,
  };
}

test("recognizes common folder names as likely roles", () => {
  const src = explainDirectory(dir("src"));
  assert.equal(src.confidence, "likely");
  assert.match(src.text, /source code/i);

  const tests = explainDirectory(dir("tests"));
  assert.equal(tests.confidence, "likely");
  assert.match(tests.text, /automated tests/i);

  const workflows = explainDirectory(dir(".github/workflows"));
  assert.equal(workflows.confidence, "likely");
  assert.match(workflows.text, /GitHub Actions workflows/i);

  const packages = explainDirectory(dir("packages"));
  assert.equal(packages.confidence, "likely");
  assert.match(packages.text, /monorepo/i);
});

test("uses contents to confirm an App Router folder and flags uncertainty otherwise", () => {
  const router = explainDirectory(
    dir("app", [file("app/page.tsx"), file("app/layout.tsx"), file("app/about/page.tsx")]),
  );
  assert.equal(router.confidence, "likely");
  assert.match(router.text, /Next\.js App Router/);
  assert.match(router.text, /page\.tsx/);

  const ambiguous = explainDirectory(dir("app", [file("app/notes.md")]));
  assert.equal(ambiguous.confidence, "guess");
  assert.match(ambiguous.text, /educated guess/i);

  const unloaded = explainDirectory(dir("app"), { contentsAvailable: false });
  assert.equal(unloaded.confidence, "guess");
  assert.match(unloaded.text, /contents were not loaded/i);
});

test("checks hook file names before calling a hooks folder a custom-hook folder", () => {
  const hooks = explainDirectory(dir("hooks", [file("hooks/useAuth.ts")]));
  assert.equal(hooks.confidence, "likely");
  assert.match(hooks.text, /Custom hook files/);
  assert.match(hooks.text, /useAuth\.ts/);

  const noHooks = explainDirectory(dir("hooks", [file("hooks/auth.ts")]));
  assert.equal(noHooks.confidence, "guess");
  assert.match(noHooks.text, /educated guess/i);
});

test("infers unknown folder purposes from contents only as an educated guess", () => {
  const docsLike = explainDirectory(
    dir("handbook", [file("handbook/intro.md"), file("handbook/setup.md")]),
  );
  assert.equal(docsLike.confidence, "guess");
  assert.match(docsLike.text, /documentation-style/i);
  assert.match(docsLike.text, /\.md/);
  assert.match(docsLike.text, /educated guess/i);

  const codeLike = explainDirectory(dir("widgets", [file("widgets/a.ts"), file("widgets/b.ts")]));
  assert.equal(codeLike.confidence, "guess");
  assert.match(codeLike.text, /source-code/i);

  const mixed = explainDirectory(
    dir("mystery", [file("mystery/a.ts"), file("mystery/b.png")]),
  );
  assert.equal(mixed.confidence, "unknown");
  assert.match(mixed.text, /not enough information/i);
});

test("does not invent a purpose for empty, unloaded, or unclear folders", () => {
  const empty = explainDirectory(dir("quux"));
  assert.equal(empty.confidence, "unknown");
  assert.match(empty.text, /not enough information/i);

  const unloaded = explainDirectory(dir("quux"), { contentsAvailable: false });
  assert.equal(unloaded.confidence, "unknown");
  assert.match(unloaded.text, /not loaded/i);
  assert.match(unloaded.text, /quux/);
});

test("explains well-known project files from their names", () => {
  const cases: Array<[string, RegExp]> = [
    ["README.md", /introduces the project/i],
    ["package.json", /package manifest/i],
    ["LICENSE", /license file/i],
    ["Dockerfile.dev", /Dockerfile/i],
    ["tsconfig.json", /TypeScript configuration/i],
    ["next.config.ts", /Next\.js configuration/i],
    [".env.example", /example environment file/i],
    [".github/workflows/ci.yml", /GitHub Actions workflow/i],
  ];

  for (const [path, expected] of cases) {
    const explanation = explainFile(file(path));
    assert.equal(explanation.confidence, "likely", path);
    assert.match(explanation.text, expected, path);
  }
});

test("uses extension and location for source, style, test, and config files", () => {
  const entry = explainFile(file("src/index.ts"));
  assert.equal(entry.confidence, "guess");
  assert.match(entry.text, /entry-point/i);
  assert.match(entry.text, /educated guess/i);

  const component = explainFile(file("src/components/Button.tsx"));
  assert.equal(component.confidence, "likely");
  assert.match(component.text, /TypeScript/i);
  assert.match(component.text, /user interface/i);

  const testFile = explainFile(file("tests/format.test.ts"));
  assert.equal(testFile.confidence, "likely");
  assert.match(testFile.text, /test file/i);

  const config = explainFile(file("config/settings.json"));
  assert.equal(config.confidence, "likely");
  assert.match(config.text, /configuration file/i);

  const doc = explainFile(file("docs/guide.md"));
  assert.equal(doc.confidence, "likely");
  assert.match(doc.text, /documentation file/i);

  const migration = explainFile(file("migrations/001_create_users.sql"));
  assert.equal(migration.confidence, "likely");
  assert.match(migration.text, /migration/i);

  const unknownFolderFile = explainFile(file("docs/blob.xyz"));
  assert.equal(unknownFolderFile.confidence, "guess");
  assert.match(unknownFolderFile.text, /docs folder/i);
  assert.match(unknownFolderFile.text, /educated guess/i);
});

test("marks weaker extension-based inferences as guesses and gives up when evidence is missing", () => {
  const notes = explainFile(file("notes.txt"));
  assert.equal(notes.confidence, "guess");
  assert.match(notes.text, /plain-text/i);
  assert.match(notes.text, /educated guess/i);

  const data = explainFile(file("settings.yaml"));
  assert.equal(data.confidence, "guess");
  assert.match(data.text, /educated guess/i);

  const mystery = explainFile(file("mystery.xyz"));
  assert.equal(mystery.confidence, "unknown");
  assert.match(mystery.text, /not enough information/i);
  assert.match(mystery.text, /\.xyz/);

  const noExtension = explainFile(file("mystery"));
  assert.equal(noExtension.confidence, "unknown");
  assert.match(noExtension.text, /not enough information/i);
});

test("explains files and folders through the same shared entry point", () => {
  assert.deepEqual(explainTreeItem(dir("src")), explainDirectory(dir("src")));
  assert.deepEqual(explainTreeItem(file("package.json")), explainFile(file("package.json")));

  const unloaded = dir("mystery");
  assert.deepEqual(
    explainTreeItem(unloaded, { contentsAvailable: false }),
    explainDirectory(unloaded, { contentsAvailable: false }),
  );
});
