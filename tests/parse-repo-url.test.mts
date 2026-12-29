import assert from "node:assert/strict";
import test from "node:test";
import { parseRepoUrl } from "../lib/github/parse-repo-url.ts";

test("parses a standard GitHub repository URL", () => {
  assert.deepEqual(parseRepoUrl("https://github.com/facebook/react"), {
    ok: true,
    owner: "facebook",
    repo: "react",
    canonicalUrl: "https://github.com/facebook/react",
  });
});

test("normalizes common variations of a repository URL", () => {
  const expected = {
    ok: true,
    owner: "vercel",
    repo: "next.js",
    canonicalUrl: "https://github.com/vercel/next.js",
  };

  assert.deepEqual(parseRepoUrl("  https://www.github.com/vercel/next.js/  "), expected);
  assert.deepEqual(parseRepoUrl("http://github.com/vercel/next.js.git"), expected);
  assert.deepEqual(parseRepoUrl("github.com/vercel/next.js?tab=readme-ov-file#readme"), expected);
});

test("preserves owner and repository casing for display", () => {
  assert.deepEqual(parseRepoUrl("https://github.com/OctoCat/Hello-World"), {
    ok: true,
    owner: "OctoCat",
    repo: "Hello-World",
    canonicalUrl: "https://github.com/OctoCat/Hello-World",
  });
});

test("rejects empty input", () => {
  const result = parseRepoUrl("   ");

  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.message, "Enter a GitHub repository URL.");
  }
});

test("rejects non-GitHub hosts, including lookalike hosts", () => {
  for (const input of [
    "https://gitlab.com/owner/repo",
    "https://github.com.evil.example/owner/repo",
    "https://notgithub.com/owner/repo",
    "not a url",
  ]) {
    const result = parseRepoUrl(input);
    assert.equal(result.ok, false, input);
  }
});

test("rejects links to branches, folders, or files", () => {
  for (const input of [
    "https://github.com/owner/repo/tree/main/src",
    "https://github.com/owner/repo/blob/main/README.md",
    "https://github.com/owner/repo/issues",
  ]) {
    const result = parseRepoUrl(input);

    assert.equal(result.ok, false, input);
    if (!result.ok) {
      assert.match(result.message, /main page/i);
    }
  }
});

test("rejects URLs missing an owner or repository name", () => {
  for (const input of ["https://github.com", "https://github.com/owner"]) {
    const result = parseRepoUrl(input);

    assert.equal(result.ok, false, input);
    if (!result.ok) {
      assert.match(result.message, /owner and a repository name/i);
    }
  }
});

test("rejects invalid owner and repository names", () => {
  for (const input of [
    "https://github.com/-owner/repo",
    "https://github.com/owner-/repo",
    "https://github.com/owner/repo%2Fname",
    "https://github.com/owner/-bad%20repo",
    "https://github.com/owner/..",
    "https://github.com/owner/.git",
    `https://github.com/${"a".repeat(40)}/repo`,
  ]) {
    const result = parseRepoUrl(input);

    assert.equal(result.ok, false, input);
    if (!result.ok) {
      assert.match(result.message, /name|URL/i);
    }
  }
});

test("rejects credentials, non-web schemes, and oversized input", () => {
  for (const input of [
    "https://user:secret@github.com/owner/repo",
    "ftp://github.com/owner/repo",
    "git@github.com:owner/repo.git",
    `https://github.com/owner/${"a".repeat(2100)}`,
  ]) {
    const result = parseRepoUrl(input);
    assert.equal(result.ok, false, input);
  }
});
