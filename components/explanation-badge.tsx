import type { ExplanationConfidence, ItemExplanation } from "@/lib/repo/explanations";

const BADGE_STYLES: Record<ExplanationConfidence, string> = {
  likely:
    "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200",
  guess:
    "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200",
  unknown:
    "border-zinc-200 bg-zinc-100 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
};

const BADGE_LABELS: Record<ExplanationConfidence, string> = {
  likely: "Likely",
  guess: "Educated guess",
  unknown: "Not enough info",
};

const BADGE_TITLES: Record<ExplanationConfidence, string> = {
  likely: "A strong naming or structure convention, but still an inference rather than a guarantee.",
  guess: "A weaker inference from names, locations, or nearby files. Treat it as a guess.",
  unknown: "There was not enough reliable information to explain this item.",
};

export function ExplanationBadge({ confidence }: { confidence: ExplanationConfidence }) {
  return (
    <span
      title={BADGE_TITLES[confidence]}
      className={`inline-flex shrink-0 items-center rounded-full border px-1.5 py-0.5 text-[10px] leading-none font-semibold ${BADGE_STYLES[confidence]}`}
    >
      {BADGE_LABELS[confidence]}
    </span>
  );
}

export function ExplanationLine({
  explanation,
  className,
}: {
  explanation: ItemExplanation;
  className?: string;
}) {
  return (
    <span
      className={`block text-xs leading-5 text-zinc-500 dark:text-zinc-400 ${className ?? ""}`}
    >
      <ExplanationBadge confidence={explanation.confidence} />
      <span className="ml-1.5 align-middle">{explanation.text}</span>
    </span>
  );
}

const LEGEND_ITEMS: Array<{ confidence: ExplanationConfidence; meaning: string }> = [
  { confidence: "likely", meaning: "strong naming or structure convention" },
  { confidence: "guess", meaning: "weaker clue from names, locations, or nearby files" },
  { confidence: "unknown", meaning: "no reliable clue found" },
];

export function ExplanationLegend() {
  return (
    <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-3.5 text-xs leading-5 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950/40 dark:text-zinc-400">
      <p className="font-medium text-zinc-800 dark:text-zinc-200">
        How to read these explanations
      </p>
      <p className="mt-1">
        These are rule-based clues from names, extensions, locations, and nearby files, not a
        guarantee. No AI is used.
      </p>
      <ul className="mt-2 flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:gap-x-4">
        {LEGEND_ITEMS.map((item) => (
          <li key={item.confidence} className="flex items-center gap-1.5">
            <ExplanationBadge confidence={item.confidence} />
            <span>{item.meaning}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
