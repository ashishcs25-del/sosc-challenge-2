import Link from "next/link";
import { Suspense } from "react";
import { AlertIcon, RepositoryIcon } from "@/components/icons";
import { RepoSearchForm } from "@/components/repo-search-form";
import { RepositoryView } from "@/components/repository-view";
import { parseRepoUrl } from "@/lib/github/parse-repo-url";
import {
  getRepositoryStructure,
  type RepositoryLookupError,
} from "@/lib/repo/get-repository-structure";

const EXAMPLE_REPOSITORIES = [
  { label: "octocat/Hello-World", url: "https://github.com/octocat/Hello-World" },
  { label: "expressjs/express", url: "https://github.com/expressjs/express" },
] as const;

function ExampleRepositories() {
  return (
    <div className="text-center">
      <p className="text-xs font-medium tracking-wide text-zinc-500 dark:text-zinc-400">
        Or try an example
      </p>
      <div className="mt-2.5 flex flex-wrap justify-center gap-2">
        {EXAMPLE_REPOSITORIES.map((example) => (
          <Link
            key={example.url}
            href={`/?repo=${encodeURIComponent(example.url)}`}
            prefetch={false}
            className="rounded-full border border-zinc-200 bg-white px-3.5 py-1.5 text-sm font-medium text-zinc-700 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-100"
          >
            {example.label}
          </Link>
        ))}
      </div>
    </div>
  );
}

function formatUtcTime(isoDate: string): string | null {
  const date = new Date(isoDate);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(date);
}

function describeLoadError(error: RepositoryLookupError): string {
  switch (error.code) {
    case "not-found":
      return "We couldn't find that public repository. Check the URL, or make sure the repository is public.";
    case "private":
      return "Only public repositories are supported. This repository is private or isn't available without signing in.";
    case "empty":
      return "This repository is empty, so there are no folders or files to show yet.";
    case "rate-limit": {
      const retryTime = error.retryAt ? formatUtcTime(error.retryAt) : null;
      return retryTime
        ? `GitHub's request limit has been reached. Please try again after ${retryTime}.`
        : "GitHub's request limit has been reached. Please wait a few minutes and try again.";
    }
    case "invalid-response":
      return "GitHub returned a response we didn't understand. Please try again in a moment.";
    case "unavailable":
      return "GitHub couldn't load this repository right now. Check your connection and try again.";
  }

  return "GitHub couldn't load this repository right now. Please try again.";
}

async function RepoLookup({
  searchParams,
}: {
  searchParams: PageProps<"/">["searchParams"];
}) {
  const params = await searchParams;
  const rawRepo = typeof params.repo === "string" ? params.repo : "";

  if (!rawRepo.trim()) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <RepoSearchForm defaultValue="" />
        <section className="rounded-2xl border border-dashed border-zinc-300 bg-white/60 p-5 text-sm leading-6 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-400">
          <h2 className="font-medium text-zinc-900 dark:text-zinc-100">What you&apos;ll see</h2>
          <p className="mt-1">
            We&apos;ll load the repository&apos;s default branch, summarize what the project is
            about, and explain its folders and files with rule-based clues. For very large
            repositories, we&apos;ll show only the top level and say so instead of pretending the
            list is complete.
          </p>
        </section>
        <ExampleRepositories />
      </div>
    );
  }

  const parsed = parseRepoUrl(rawRepo);

  if (!parsed.ok) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <RepoSearchForm defaultValue={rawRepo} error={parsed.message} />
        <ExampleRepositories />
      </div>
    );
  }

  const result = await getRepositoryStructure(parsed.owner, parsed.repo);

  if (!result.ok) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <RepoSearchForm defaultValue={rawRepo} />
        <div
          role="alert"
          className="flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-950 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-100"
        >
          <AlertIcon className="mt-0.5 h-5 w-5 shrink-0 text-red-600 dark:text-red-400" />
          <div>
            <p className="font-semibold">We couldn&apos;t load that repository</p>
            <p className="mt-1 leading-6 text-red-900 dark:text-red-200">
              {describeLoadError(result.error)}
            </p>
          </div>
        </div>
        <ExampleRepositories />
      </div>
    );
  }

  return (
    <>
      <div className="mx-auto max-w-2xl">
        <RepoSearchForm defaultValue={rawRepo} />
      </div>
      <div className="mt-8">
        <RepositoryView repository={result.repository} />
      </div>
    </>
  );
}

function RepoLookupFallback() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <RepoSearchForm defaultValue="" />
      <div
        role="status"
        aria-live="polite"
        className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
      >
        <div aria-hidden="true" className="space-y-3 motion-safe:animate-pulse">
          <div className="h-3 w-24 rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-5 w-2/3 rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-4 w-full rounded bg-zinc-100 dark:bg-zinc-800/70" />
          <div className="h-4 w-4/5 rounded bg-zinc-100 dark:bg-zinc-800/70" />
        </div>
        <span className="sr-only">Loading repository structure…</span>
      </div>
    </div>
  );
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <div className="relative isolate flex min-h-full flex-col overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 -z-10 h-96 bg-linear-to-b from-emerald-50/90 via-white to-zinc-50 dark:from-emerald-950/25 dark:via-zinc-950 dark:to-zinc-950"
      />

      <header className="mx-auto flex w-full max-w-4xl items-center px-6 pt-6 sm:px-8 sm:pt-8">
        <Link
          href="/"
          className="group inline-flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:ring-offset-4 focus-visible:ring-offset-zinc-50 dark:focus-visible:ring-offset-zinc-950"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-600/20 transition-colors group-hover:bg-emerald-700">
            <RepositoryIcon className="h-5 w-5" />
          </span>
          <span className="text-sm font-semibold tracking-tight text-zinc-900 transition-colors group-hover:text-emerald-700 dark:text-zinc-100 dark:group-hover:text-emerald-400">
            Codebase Navigator
          </span>
        </Link>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-6 pt-12 pb-20 sm:px-8 sm:pt-16">
        <section className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold tracking-[0.18em] text-emerald-700 uppercase dark:text-emerald-400">
            GitHub structure explorer
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-balance text-zinc-950 sm:text-5xl dark:text-white">
            See how a repository is put together.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-pretty text-zinc-600 sm:text-lg dark:text-zinc-400">
            Paste a public GitHub URL to get a plain-language overview of its folders and files. No
            cloning, tokens, or setup required.
          </p>
        </section>

        <div className="mt-9">
          <Suspense fallback={<RepoLookupFallback />}>
            <RepoLookup searchParams={searchParams} />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
