import { AlertIcon } from "./icons";

interface RepoSearchFormProps {
  defaultValue: string;
  error?: string;
}

export function RepoSearchForm({ defaultValue, error }: RepoSearchFormProps) {
  const errorId = "repo-url-error";
  const hintId = "repo-url-hint";
  const describedBy = error ? `${errorId} ${hintId}` : hintId;

  return (
    <form
      action="/"
      method="get"
      className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm shadow-zinc-900/[0.03] sm:p-5 dark:border-zinc-800 dark:bg-zinc-900 dark:shadow-black/20"
    >
      <label
        htmlFor="repo-url"
        className="block text-sm font-medium text-zinc-900 dark:text-zinc-100"
      >
        GitHub repository URL
      </label>

      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <input
          key={defaultValue}
          id="repo-url"
          name="repo"
          type="text"
          inputMode="url"
          autoComplete="url"
          autoCapitalize="none"
          spellCheck={false}
          defaultValue={defaultValue}
          placeholder="https://github.com/owner/repository"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="h-12 min-w-0 flex-1 rounded-xl border border-zinc-300 bg-white px-4 text-sm text-zinc-950 shadow-sm outline-none transition placeholder:text-zinc-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/25 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:border-emerald-400 dark:focus:ring-emerald-400/25"
        />
        <button
          type="submit"
          className="h-12 shrink-0 cursor-pointer rounded-xl bg-zinc-900 px-5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 dark:focus-visible:ring-emerald-400 dark:focus-visible:ring-offset-zinc-900"
        >
          Load repository
        </button>
      </div>

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="mt-3 flex items-start gap-2 text-sm leading-6 text-red-700 dark:text-red-400"
        >
          <AlertIcon className="mt-1 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}

      <p id={hintId} className="mt-3 text-xs leading-5 text-zinc-500 dark:text-zinc-400">
        Public repositories only. We&apos;ll load the default branch. Example:{" "}
        <span className="font-mono text-zinc-600 dark:text-zinc-300">
          https://github.com/owner/repo
        </span>
      </p>
    </form>
  );
}
