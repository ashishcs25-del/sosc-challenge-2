import assert from "node:assert/strict";
import test from "node:test";
import { decodeReadmePayload, extractReadmeSummary } from "../lib/repo/readme.ts";

test("decodes a base64 README payload and respects the size limit", () => {
  const markdown = "# Demo\n\nA small demo project.";
  const payload = {
    path: "README.md",
    encoding: "base64",
    content: Buffer.from(markdown, "utf8").toString("base64"),
  };

  assert.deepEqual(decodeReadmePayload(payload), { path: "README.md", markdown });
  assert.deepEqual(decodeReadmePayload(payload, 10), {
    path: "README.md",
    markdown: markdown.slice(0, 10),
  });
});

test("rejects unexpected README payload shapes without throwing", () => {
  assert.equal(decodeReadmePayload(null), null);
  assert.equal(decodeReadmePayload({ path: "README.md", encoding: "utf-8", content: "abc" }), null);
  assert.equal(decodeReadmePayload({ path: "README.md", encoding: "base64", content: "   " }), null);
  assert.equal(decodeReadmePayload({ path: "", encoding: "base64", content: "YWJj" }), null);
});

test("extracts the README introduction without badge or Markdown noise", () => {
  const markdown = [
    "# Demo",
    "",
    "[![Build](https://example.com/badge.svg)](https://example.com/ci)",
    "![Logo](./logo.png)",
    "",
    "**Demo** is a [small](https://example.com) tool that turns `notes`",
    "into a searchable list. It runs locally &amp; stores data in SQLite.",
    "",
    "## Installation",
    "",
    "Run the installer before using the tool.",
  ].join("\n");

  assert.equal(
    extractReadmeSummary(markdown),
    "Demo is a small tool that turns notes into a searchable list. It runs locally & stores data in SQLite.",
  );
});

test("skips installation sections, lists, tables, and code blocks", () => {
  const markdown = [
    "# Tool",
    "",
    "## Installation",
    "",
    "```bash",
    "This is inside a code block, not a summary.",
    "```",
    "",
    "- Install the package first",
    "- Then run the command",
    "",
    "| Option | Meaning |",
    "| --- | --- |",
    "| --help | Shows help |",
    "",
    "## About",
    "",
    "Tool is a command-line helper for organizing bookmarks.",
  ].join("\n");

  assert.equal(
    extractReadmeSummary(markdown),
    "Tool is a command-line helper for organizing bookmarks.",
  );
});

test("returns null when the README has no clear introduction", () => {
  const markdown = [
    "# Tool",
    "",
    "## Usage",
    "",
    "Run the thing to get started.",
    "- One",
    "- Two",
  ].join("\n");

  assert.equal(extractReadmeSummary(markdown), null);
  assert.equal(extractReadmeSummary("[![Only a badge](https://example.com/b.svg)]"), null);
  assert.equal(extractReadmeSummary(""), null);
});

test("shortens long introductions at a sentence or word boundary", () => {
  const longSentence = `${"word ".repeat(100).trim()}`;
  const shortenedWords = extractReadmeSummary(longSentence);

  assert.ok(shortenedWords);
  assert.equal(shortenedWords.endsWith("…"), true);
  assert.ok(shortenedWords.length <= 361);
  assert.match(shortenedWords, /^word( word)*…$/);

  const firstSentenceText =
    "This project manages a small collection of personal notes and turns them into a searchable list that you can open in any modern web browser, even when you are offline and away from your usual computer.";
  const shortenedSentence = extractReadmeSummary(`${firstSentenceText} ${"detail ".repeat(60)}`);

  assert.equal(shortenedSentence, firstSentenceText);
});
