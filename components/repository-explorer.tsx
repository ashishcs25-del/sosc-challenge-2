"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FocusEvent,
  type ReactNode,
} from "react";
import {
  countDirectoryContents,
  type DirectoryContentCounts,
  type TreeItem,
} from "@/lib/repo/build-tree";
import { explainTreeItem, type ItemExplanation } from "@/lib/repo/explanations";
import { formatFileSize, pluralize } from "@/lib/format";
import { ExplanationBadge, ExplanationLine } from "./explanation-badge";
import { ChevronRightIcon, CloseIcon, FileIcon, FolderIcon } from "./icons";

const HOVER_CARD_ID = "item-hover-card";
const DETAILS_PANEL_ID = "item-details-panel";

interface HoveredItem {
  item: TreeItem;
  explanation: ItemExplanation;
  top: number;
  left: number;
  width: number;
}

function getHoverPosition(element: HTMLElement): Pick<HoveredItem, "top" | "left" | "width"> {
  const margin = 8;
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const rect = element.getBoundingClientRect();
  const width = Math.min(320, Math.max(160, viewportWidth - margin * 2));
  const left = Math.min(
    Math.max(margin, rect.left),
    Math.max(margin, viewportWidth - width - margin),
  );
  const estimatedHeight = 150;
  const belowTop = rect.bottom + margin;
  const fitsBelow = belowTop + estimatedHeight <= viewportHeight;

  return {
    top: fitsBelow ? belowTop : Math.max(margin, rect.top - estimatedHeight - margin),
    left,
    width,
  };
}

function typeLabel(item: TreeItem): string {
  return item.kind === "directory" ? "Folder" : "File";
}

function describeDirectoryCounts(counts: DirectoryContentCounts): string {
  return `${pluralize(counts.files, "file", "files")} and ${pluralize(counts.subfolders, "subfolder", "subfolders")}`;
}

function HoverCard({
  hovered,
  topLevelOnly,
}: {
  hovered: HoveredItem;
  topLevelOnly: boolean;
}) {
  const isFolder = hovered.item.kind === "directory";
  const counts = isFolder && !topLevelOnly ? countDirectoryContents(hovered.item) : null;

  return (
    <div
      id={HOVER_CARD_ID}
      role="tooltip"
      className="pointer-events-none fixed z-50 rounded-xl border border-zinc-200 bg-white p-3 shadow-lg shadow-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-900 dark:shadow-black/40"
      style={{ top: hovered.top, left: hovered.left, width: hovered.width }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-1.5">
          {isFolder ? (
            <FolderIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <FileIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400 dark:text-zinc-500" />
          )}
          <div className="min-w-0">
            <p className="text-xs font-semibold break-all text-zinc-900 dark:text-zinc-100">
              {hovered.item.name}
            </p>
            <p className="mt-0.5 text-[11px] leading-4 text-zinc-500 dark:text-zinc-400">
              {isFolder
                ? counts
                  ? `Folder · ${describeDirectoryCounts(counts)}`
                  : "Folder · contents not loaded"
                : "File"}
            </p>
          </div>
        </div>
        <ExplanationBadge confidence={hovered.explanation.confidence} />
      </div>
      <p className="mt-2 text-xs leading-5 text-zinc-600 dark:text-zinc-300">
        {hovered.explanation.text}
      </p>
    </div>
  );
}

function DetailPanel({
  item,
  explanation,
  topLevelOnly,
  onClose,
}: {
  item: TreeItem | null;
  explanation: ItemExplanation | null;
  topLevelOnly: boolean;
  onClose: () => void;
}) {
  const isFolder = item?.kind === "directory";
  const counts = item && isFolder && !topLevelOnly ? countDirectoryContents(item) : null;

  return (
    <aside
      id={DETAILS_PANEL_ID}
      aria-labelledby="item-details-heading"
      onKeyDown={(event) => {
        if (item && event.key === "Escape") {
          event.preventDefault();
          onClose();
        }
      }}
      className={`min-w-0 rounded-2xl border border-zinc-200 bg-zinc-50/70 dark:border-zinc-800 dark:bg-zinc-950/40 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:overflow-y-auto ${
        item
          ? "max-lg:fixed max-lg:inset-x-4 max-lg:bottom-4 max-lg:z-40 max-lg:max-h-[min(60vh,32rem)] max-lg:overflow-y-auto max-lg:bg-zinc-50 max-lg:shadow-xl max-lg:shadow-zinc-950/15 max-lg:dark:bg-zinc-950"
          : ""
      }`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
        <h4
          id="item-details-heading"
          className="text-xs font-semibold tracking-[0.12em] text-zinc-500 uppercase dark:text-zinc-400"
        >
          Item details
        </h4>
        {item ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details panel"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-200/70 hover:text-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {item && explanation ? (
        <div aria-live="polite" className="p-4">
          <div className="flex items-start gap-2.5">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                isFolder
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
              }`}
            >
              {isFolder ? (
                <FolderIcon className="h-4 w-4" />
              ) : (
                <FileIcon className="h-4 w-4" />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Name</p>
              <p className="mt-0.5 text-sm font-semibold break-all text-zinc-900 dark:text-zinc-100">
                {item.name}
              </p>
            </div>
          </div>

          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-[11px] font-medium tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
                Type
              </dt>
              <dd className="mt-0.5 flex items-center gap-1.5 text-zinc-800 dark:text-zinc-200">
                {isFolder ? (
                  <FolderIcon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <FileIcon className="h-4 w-4 text-zinc-400 dark:text-zinc-500" />
                )}
                {typeLabel(item)}
              </dd>
            </div>

            <div>
              <dt className="text-[11px] font-medium tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
                Full path
              </dt>
              <dd className="mt-0.5 font-mono text-xs leading-5 break-all text-zinc-700 dark:text-zinc-300">
                {item.path}
              </dd>
            </div>

            {isFolder ? (
              <div>
                <dt className="text-[11px] font-medium tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
                  Contents
                </dt>
                <dd className="mt-1">
                  {counts ? (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-lg border border-zinc-200 bg-white px-2.5 py-2 dark:border-zinc-700 dark:bg-zinc-900">
                          <span className="block text-base font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                            {counts.files}
                          </span>
                          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                            {counts.files === 1 ? "File" : "Files"}
                          </span>
                        </div>
                        <div className="rounded-lg border border-zinc-200 bg-white px-2.5 py-2 dark:border-zinc-700 dark:bg-zinc-900">
                          <span className="block text-base font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                            {counts.subfolders}
                          </span>
                          <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                            {counts.subfolders === 1 ? "Subfolder" : "Subfolders"}
                          </span>
                        </div>
                      </div>
                      <p className="mt-1.5 text-[11px] leading-4 text-zinc-500 dark:text-zinc-400">
                        Includes nested contents.
                      </p>
                    </>
                  ) : (
                    <p className="text-xs leading-5 text-zinc-500 dark:text-zinc-400">
                      Not available because folder contents were not loaded for this large
                      repository.
                    </p>
                  )}
                </dd>
              </div>
            ) : item.size !== null ? (
              <div>
                <dt className="text-[11px] font-medium tracking-wide text-zinc-500 uppercase dark:text-zinc-400">
                  Size
                </dt>
                <dd className="mt-0.5 tabular-nums text-zinc-800 dark:text-zinc-200">
                  {formatFileSize(item.size)}
                </dd>
              </div>
            ) : null}
          </dl>

          <div className="mt-4 border-t border-zinc-200 pt-4 dark:border-zinc-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h5 className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                Explanation
              </h5>
              <ExplanationBadge confidence={explanation.confidence} />
            </div>
            <p className="mt-2 text-sm leading-6 break-words text-zinc-600 dark:text-zinc-300">
              {explanation.text}
            </p>
            <p className="mt-2 text-[11px] leading-5 text-zinc-500 dark:text-zinc-400">
              Rule-based clue from names, locations, or nearby files — not a guarantee.
            </p>
          </div>
        </div>
      ) : (
        <div className="p-4">
          <p className="text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            Select a file or folder in the tree to see its name, type, full path, and explanation.
          </p>
          <p className="mt-2 text-xs leading-5 text-zinc-500 dark:text-zinc-400">
            Hover or focus an item for a quick explanation. For folders, details include the number
            of files and subfolders.
          </p>
        </div>
      )}
    </aside>
  );
}

interface TreeRowsProps {
  items: TreeItem[];
  depth: number;
  topLevelOnly: boolean;
  expandedPaths: ReadonlySet<string>;
  selectedPath: string | null;
  hoveredPath: string | null;
  explanationByPath: ReadonlyMap<string, ItemExplanation>;
  onToggle: (path: string) => void;
  onSelect: (item: TreeItem, trigger: HTMLButtonElement) => void;
  onHover: (item: TreeItem, explanation: ItemExplanation, element: HTMLElement) => void;
  onHoverEnd: (path: string) => void;
}

function TreeRows({
  items,
  depth,
  topLevelOnly,
  expandedPaths,
  selectedPath,
  hoveredPath,
  explanationByPath,
  onToggle,
  onSelect,
  onHover,
  onHoverEnd,
}: TreeRowsProps): ReactNode {
  return (
    <ul
      className={
        depth === 0
          ? "space-y-1"
          : "mt-1 ml-4 space-y-1 border-l border-zinc-200 pl-2.5 dark:border-zinc-800"
      }
    >
      {items.map((item) => {
        const explanation = explanationByPath.get(item.path);
        if (!explanation) return null;

        const isFolder = item.kind === "directory";
        const canExpand = isFolder && !topLevelOnly && item.children.length > 0;
        const isExpanded = canExpand && expandedPaths.has(item.path);
        const isSelected = selectedPath === item.path;
        const childrenId = `folder-children-${encodeURIComponent(item.path)}`;
        const meta = isFolder
          ? topLevelOnly
            ? "Folder"
            : pluralize(item.children.length, "item", "items")
          : item.size !== null
            ? formatFileSize(item.size)
            : null;

        const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
          const nextTarget = event.relatedTarget as Node | null;
          if (!nextTarget || !event.currentTarget.contains(nextTarget)) {
            onHoverEnd(item.path);
          }
        };

        return (
          <li key={item.path}>
            <div
              data-item-row
              onMouseEnter={(event) => onHover(item, explanation, event.currentTarget)}
              onMouseLeave={() => onHoverEnd(item.path)}
              onFocus={(event) => onHover(item, explanation, event.currentTarget)}
              onBlur={handleBlur}
              onKeyDown={(event) => {
                if (event.key === "Escape") onHoverEnd(item.path);
              }}
              className={`flex items-start gap-0.5 rounded-lg px-1.5 py-1.5 transition-colors ${
                isSelected
                  ? "bg-emerald-50 ring-1 ring-emerald-300 ring-inset dark:bg-emerald-950/40 dark:ring-emerald-800"
                  : "hover:bg-zinc-100 dark:hover:bg-zinc-800/70"
              }`}
            >
              {canExpand ? (
                <button
                  type="button"
                  onClick={() => onToggle(item.path)}
                  aria-expanded={isExpanded}
                  aria-controls={childrenId}
                  aria-label={`${isExpanded ? "Collapse" : "Expand"} folder ${item.name}`}
                  aria-describedby={hoveredPath === item.path ? HOVER_CARD_ID : undefined}
                  className="mt-0.5 inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-200/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 dark:text-zinc-400 dark:hover:bg-zinc-700/70"
                >
                  <ChevronRightIcon
                    className={`h-4 w-4 transition-transform ${isExpanded ? "rotate-90" : ""}`}
                  />
                </button>
              ) : (
                <span aria-hidden="true" className="mt-0.5 h-6 w-6 shrink-0" />
              )}

              <button
                type="button"
                onClick={(event) => onSelect(item, event.currentTarget)}
                aria-current={isSelected ? "true" : undefined}
                aria-controls={DETAILS_PANEL_ID}
                aria-describedby={hoveredPath === item.path ? HOVER_CARD_ID : undefined}
                className="flex min-w-0 flex-1 cursor-pointer items-start gap-2 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
              >
                <span className="sr-only">
                  Show details for {typeLabel(item).toLowerCase()}{" "}
                </span>
                {isFolder ? (
                  <FolderIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <FileIcon className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400 dark:text-zinc-500" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span
                      className={`min-w-0 break-all font-medium ${
                        isFolder
                          ? "text-zinc-800 dark:text-zinc-200"
                          : "text-zinc-700 dark:text-zinc-300"
                      }`}
                    >
                      {item.name}
                    </span>
                    {meta ? (
                      <span className="shrink-0 text-xs tabular-nums text-zinc-400 dark:text-zinc-500">
                        {meta}
                      </span>
                    ) : null}
                  </span>
                  <ExplanationLine explanation={explanation} className="mt-0.5" />
                </span>
              </button>
            </div>

            {canExpand ? (
              <div id={childrenId} hidden={!isExpanded}>
                {isExpanded ? (
                  <TreeRows
                    items={item.children}
                    depth={depth + 1}
                    topLevelOnly={topLevelOnly}
                    expandedPaths={expandedPaths}
                    selectedPath={selectedPath}
                    hoveredPath={hoveredPath}
                    explanationByPath={explanationByPath}
                    onToggle={onToggle}
                    onSelect={onSelect}
                    onHover={onHover}
                    onHoverEnd={onHoverEnd}
                  />
                ) : null}
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export function RepositoryExplorer({
  items,
  topLevelOnly,
}: {
  items: TreeItem[];
  topLevelOnly: boolean;
}) {
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(() => new Set());
  const [hovered, setHovered] = useState<HoveredItem | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

  const { itemByPath, explanationByPath } = useMemo(() => {
    const itemMap = new Map<string, TreeItem>();
    const explanationMap = new Map<string, ItemExplanation>();

    const visit = (entries: TreeItem[]) => {
      for (const entry of entries) {
        itemMap.set(entry.path, entry);
        explanationMap.set(
          entry.path,
          explainTreeItem(entry, { contentsAvailable: !topLevelOnly }),
        );
        if (entry.children.length > 0) visit(entry.children);
      }
    };

    visit(items);

    return { itemByPath: itemMap, explanationByPath: explanationMap };
  }, [items, topLevelOnly]);

  useEffect(() => {
    if (!hovered) return;

    const hide = () => setHovered(null);
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);

    return () => {
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, [hovered]);

  const selectedItem = selectedPath ? (itemByPath.get(selectedPath) ?? null) : null;
  const selectedExplanation = selectedItem
    ? (explanationByPath.get(selectedItem.path) ?? null)
    : null;

  const toggleExpanded = (path: string) => {
    setHovered(null);
    setExpandedPaths((current) => {
      const next = new Set(current);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const selectItem = (item: TreeItem, trigger: HTMLButtonElement) => {
    lastTriggerRef.current = trigger;
    setSelectedPath(item.path);
    setHovered(null);

    if (item.kind === "directory" && !topLevelOnly && item.children.length > 0) {
      setExpandedPaths((current) => {
        if (current.has(item.path)) return current;
        const next = new Set(current);
        next.add(item.path);
        return next;
      });
    }
  };

  const showHover = (item: TreeItem, explanation: ItemExplanation, element: HTMLElement) => {
    setHovered({ item, explanation, ...getHoverPosition(element) });
  };

  const hideHover = (path: string) => {
    setHovered((current) => (current?.item.path === path ? null : current));
  };

  const closeDetails = () => {
    setSelectedPath(null);
    setHovered(null);

    const trigger = lastTriggerRef.current;
    window.requestAnimationFrame(() => {
      if (trigger?.isConnected) {
        trigger.focus();
      } else {
        document.querySelector<HTMLButtonElement>("[data-item-row] button")?.focus();
      }
    });
  };

  return (
    <>
      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-start">
        <div className="min-w-0">
          <TreeRows
            items={items}
            depth={0}
            topLevelOnly={topLevelOnly}
            expandedPaths={expandedPaths}
            selectedPath={selectedPath}
            hoveredPath={hovered?.item.path ?? null}
            explanationByPath={explanationByPath}
            onToggle={toggleExpanded}
            onSelect={selectItem}
            onHover={showHover}
            onHoverEnd={hideHover}
          />
        </div>

        <DetailPanel
          item={selectedItem}
          explanation={selectedExplanation}
          topLevelOnly={topLevelOnly}
          onClose={closeDetails}
        />
      </div>

      {hovered ? <HoverCard hovered={hovered} topLevelOnly={topLevelOnly} /> : null}
    </>
  );
}



