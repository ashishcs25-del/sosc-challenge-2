import type { RepositoryStructure } from "@/lib/repo/get-repository-structure";
import { buildRepositoryOverview } from "@/lib/repo/overview";
import { ExplanationBadge, ExplanationLegend } from "./explanation-badge";

export function RepositoryOverview({ repository }: { repository: RepositoryStructure }) {
  const overview = buildRepositoryOverview({
    description: repository.description,
    readme: repository.readme,
    tree: repository.tree,
    topLevelOnly: repository.topLevelOnly,
  });

  const summaryCaption =
    overview.summary.source === "readme"
      ? `Based on the introduction in ${repository.readme?.path ?? "the README"}.`
      : overview.summary.source === "description"
        ? "Based on the GitHub repository description."
        : null;

  return (
    <section
      aria-labelledby="repository-overview-heading"
      className="border-b border-zinc-200 p-6 sm:p-7 dark:border-zinc-800"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3
          id="repository-overview-heading"
          className="text-sm font-semibold text-zinc-900 dark:text-zinc-100"
        >
          Repository overview
        </h3>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Generated from the description, README, and file structure.
        </p>
      </div>

      <div className="mt-5 space-y-6">
        <div>
          <h4 className="text-xs font-semibold tracking-[0.12em] text-zinc-500 uppercase dark:text-zinc-400">
            What this project is
          </h4>
          <p className="mt-2 max-w-3xl text-sm leading-6 break-words text-zinc-700 dark:text-zinc-300">
            {overview.summary.text}
          </p>
          {summaryCaption ? (
            <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">{summaryCaption}</p>
          ) : null}
        </div>

        <div>
          <h4 className="text-xs font-semibold tracking-[0.12em] text-zinc-500 uppercase dark:text-zinc-400">
            How it&apos;s organized
          </h4>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-700 dark:text-zinc-300">
            {overview.organization.intro}
          </p>

          {overview.organization.areas.length > 0 ? (
            <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {overview.organization.areas.map((area) => (
                <li
                  key={area.path}
                  className="rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-3 dark:border-zinc-800 dark:bg-zinc-950/40"
                >
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-mono text-xs font-semibold break-all text-zinc-900 dark:text-zinc-100">
                      {area.name}
                      {area.kind === "directory" ? "/" : ""}
                    </span>
                    <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                      {area.kind === "directory" ? "Folder" : "File"}
                    </span>
                    <ExplanationBadge confidence={area.explanation.confidence} />
                  </div>
                  <p className="mt-1.5 text-xs leading-5 text-zinc-600 dark:text-zinc-400">
                    {area.explanation.text}
                  </p>
                </li>
              ))}
            </ul>
          ) : null}

          {overview.organization.note ? (
            <p className="mt-3 text-xs leading-5 text-zinc-500 dark:text-zinc-400">
              {overview.organization.note}
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-5">
        <ExplanationLegend />
      </div>
    </section>
  );
}
