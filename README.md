# Codebase Navigator

Codebase Navigator helps beginner developers understand unfamiliar public GitHub repositories. Paste a public GitHub repository URL and it loads the default branch from the GitHub REST API, shows a plain-language overview, and explains the folders and files using deterministic rules.

## What is implemented so far

- GitHub repository URL input and strict server-side validation with beginner-friendly error messages.
- Public repository lookup using GitHub's REST API: repository metadata, README, and recursive default-branch tree.
- A repository overview built from the GitHub description, the first introductory paragraph of the README, and the top-level file structure. When there is not enough information for a summary, it says so.
- Rule-based explanations for every folder and file using names, extensions, locations, and nearby files. Each explanation is labeled **Likely**, **Educated guess**, or **Not enough info**; no AI API is used.
- Collapsible folder/file view with explanations visible in the tree, plus a default-branch label, folder/file counts, and file sizes.
- Selecting a file or folder opens a persistent detail panel with its name, type, full path, explanation, and (for folders) the number of files and subfolders it contains. The panel can be closed or updated by selecting another item.
- Hovering or focusing any folder or file shows a compact explanation panel. Keyboard users can expand folders, select items, close the detail panel, and return focus to the tree.
- A responsive layout that stacks the tree and detail panel on smaller screens.
- A bounded structure view: repositories with very large or GitHub-truncated trees show a clearly labeled top-level listing instead of an incomplete or huge tree.
- Friendly messages for invalid URLs, missing/private repositories, empty repositories, rate limits, timeouts, and unexpected responses.
- Server-side caching with Next.js Cache Components (`"use cache"` and `cacheLife("hours")`).

README content is used only to extract the opening project summary; folder and file explanations do not read source file contents.

## Getting started

Requires Node.js 22.18 or newer (developed on Node 24).

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Optional: GitHub token

Without a token, GitHub allows roughly 60 API requests per hour per IP address. To raise that limit for local development or deployment, create `.env.local` and add a server-only token:

```bash
GITHUB_TOKEN=github_pat_your_token_here
```

Do not prefix it with `NEXT_PUBLIC_`. The token is only read by the server-side GitHub client.

## Checks

```bash
npm run lint
npx tsc --noEmit
npm test
npm run build
```

Tests use Node's built-in test runner and cover URL validation, tree building and folder content counts, README decoding and summary extraction, folder/file explanation rules (including uncertainty cases), and overview generation.

## Current limitations

- Public repositories only.
- Only the repository's default branch is loaded. URLs pointing to a specific branch, folder, or file are rejected with an explanation.
- Very large repositories (over 1,500 tree entries) or trees that GitHub marks as truncated fall back to a complete top-level folder/file listing. The app says so clearly; folder contents and their counts are not loaded in that fallback, and lazy loading from GitHub is not implemented yet.
- Explanations come from heuristics rather than reading source files, so they can be incomplete or wrong for unusually named folders and files. The confidence labels and legend make that uncertainty visible.
- The README summary is extracted from the first plain-language intro paragraph; READMEs with no clear intro fall back to the repository description.
- Next.js' default cache is in memory per server instance. A multi-instance deployment would need a shared cache handler for cross-instance caching.
