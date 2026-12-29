import type { RepositoryStructure } from "@/lib/repo/get-repository-structure";
import { pluralize } from "@/lib/format";
import { RepositoryExplorer } from "./repository-explorer";
import { RepositoryOverview } from "./repository-overview";
import { AlertIcon } from "./icons";

export function RepositoryView({ repository }: { repository: RepositoryStructure }) {
  const showInteractionHint = repository.tree.length > 0;
  const folderCount = repository.topLevelOnly
    ? pluralize(repository.counts.directories, "top-level folder", "top-level folders")
    : pluralize(repository.counts.directories, "folder", "folders");
  const fileCount = repository.topLevelOnly
    ? pluralize(repository.counts.files, "top-level file", "top-level files")
    : pluralize(repository.counts.files, "file", "files");

  return (
    <article className="overflow-clip rounded-2xl border border-zinc-200 bg-white shadow-sm shadow-zinc-900/[0.03] dark:border-zinc-800 dark:bg-zinc-900 dark:shadow-black/20">
      <header className="border-b border-zinc-200 p-6 sm:p-7 dark:border-zinc-800">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-[0.16em] text-emerald-700 uppercase dark:text-emerald-400">
              Repository explorer
            </p>
            <h2 className="mt-1.5 text-2xl font-semibold tracking-tight break-words text-zinc-950 dark:text-white">
              {repository.fullName}
            </h2>
            {repository.description ? (
              <p className="mt-2 max-w-2xl text-sm leading-6 break-words text-zinc-600 dark:text-zinc-400">
                {repository.description}
              </p>
            ) : (
              <p className="mt-2 text-sm text-zinc-500 italic dark:text-zinc-400">
                No description provided.
              </p>
            )}
          </div>

          <a
            href={repository.htmlUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-zinc-600 dark:hover:bg-zinc-800"
          >
            View on GitHub
            <span aria-hidden="true">↗</span>
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800/60 dark:text-zinc-300">
            <span className="text-zinc-500 dark:text-zinc-400">Branch</span>
            <span className="font-mono font-medium text-zinc-800 dark:text-zinc-100">
              {repository.defaultBranch}
            </span>
          </span>

          {repository.language ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800/60 dark:text-zinc-300">
              <span className="text-zinc-500 dark:text-zinc-400">Main language</span>
              <span className="font-medium text-zinc-800 dark:text-zinc-100">
                {repository.language}
              </span>
            </span>
          ) : null}

          <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800/60 dark:text-zinc-300">
            {folderCount}
          </span>
          <span className="inline-flex items-center rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800/60 dark:text-zinc-300">
            {fileCount}
          </span>
        </div>

        {repository.topLevelOnly ? (
          <div
            role="status"
            className="mt-5 flex gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800/70 dark:bg-amber-950/30 dark:text-amber-100"
          >
            <AlertIcon className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <p className="font-semibold">Only the top level is shown.</p>
              <p className="mt-0.5 leading-6 text-amber-900 dark:text-amber-200">
                This repository is too large for a full tree here, or GitHub limited how much it
                returned. The items below are the repository&apos;s top-level folders and files;
                folders may contain more. View the repository on GitHub to explore them.
              </p>
            </div>
          </div>
        ) : null}
      </header>

      <RepositoryOverview repository={repository} />

      <section aria-labelledby="folders-and-files-heading" className="p-6 sm:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h3
            id="folders-and-files-heading"
            className="text-sm font-semibold text-zinc-900 dark:text-zinc-100"
          >
            Folders and files
          </h3>
          {showInteractionHint ? (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Select an item for details, or hover for a quick explanation.
            </p>
          ) : null}
        </div>

        {repository.tree.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-zinc-300 p-4 text-sm text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">
            No files were found on the default branch.
          </p>
        ) : (
          <RepositoryExplorer
            key={`${repository.fullName}@${repository.defaultBranch}`}
            items={repository.tree}
            topLevelOnly={repository.topLevelOnly}
          />
        )}
      </section>
    </article>
  );
}
