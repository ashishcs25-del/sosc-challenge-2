export interface RepositoryReadme {
  path: string;
  markdown: string;
}

const MAX_README_CHARS = 120_000;
const MAX_SUMMARY_CHARS = 360;

const NAMED_HTML_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

const INTRO_HEADING_PATTERN =
  /^(about|overview|description|introduction|intro|summary|what\s+(is|are|does)|what's|why)\b/i;

const BOILERPLATE_SUMMARY_PATTERN = /^(table of contents|contents|toc)$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Decodes the JSON payload returned by GitHub's "get a repository README"
 * endpoint. Unexpected shapes return null so a README problem never breaks the
 * repository structure view.
 */
export function decodeReadmePayload(
  raw: unknown,
  maxChars: number = MAX_README_CHARS,
): RepositoryReadme | null {
  if (
    !isRecord(raw) ||
    typeof raw.path !== "string" ||
    !raw.path.trim() ||
    typeof raw.content !== "string" ||
    !raw.content.trim() ||
    raw.encoding !== "base64"
  ) {
    return null;
  }

  const limit =
    typeof maxChars === "number" && Number.isFinite(maxChars) && maxChars > 0
      ? Math.floor(maxChars)
      : MAX_README_CHARS;

  const markdown = Buffer.from(raw.content, "base64").toString("utf8").slice(0, limit);

  if (!markdown.trim()) {
    return null;
  }

  return { path: raw.path, markdown };
}

function decodeHtmlEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code.startsWith("#")) {
      const isHex = code[1]?.toLowerCase() === "x";
      const value = Number.parseInt(isHex ? code.slice(2) : code.slice(1), isHex ? 16 : 10);

      if (!Number.isFinite(value) || value < 0 || value > 0x10ffff) {
        return match;
      }

      return String.fromCodePoint(value);
    }

    return NAMED_HTML_ENTITIES[code.toLowerCase()] ?? match;
  });
}

function stripInlineMarkdown(input: string): string {
  let text = input;

  text = text.replace(/<!--.*?-->/g, " ");
  text = text.replace(
    /\[!\[[^\]]*\]\((?:[^()]|\([^()]*\))*\)\]\((?:[^()]|\([^()]*\))*\)/g,
    " ",
  );
  text = text.replace(/!\[[^\]]*\]\((?:[^()]|\([^()]*\))*\)/g, " ");
  text = text.replace(/!\[[^\]]*\]\[[^\]]*\]/g, " ");
  text = text.replace(/\[([^\]]+)\]\((?:[^()]|\([^()]*\))*\)/g, "$1");
  text = text.replace(/\[([^\]]+)\]\[[^\]]*\]/g, "$1");
  text = text.replace(/<((?:https?:\/\/|mailto:)[^>\s]+)>/gi, "$1");
  text = text.replace(/<[^>]+>/g, " ");
  text = text.replace(/`+([^`]+)`+/g, "$1");
  text = text.replace(/(\*\*|__)(.+?)\1/g, "$2");
  text = text.replace(/~~(.+?)~~/g, "$1");
  text = text.replace(/(^|[\s(["])\*([^*\n]+)\*(?=[\s.,;:!?)\]]|$)/g, "$1$2");
  text = text.replace(/(^|[\s(["])_([^_\n]+)_(?=[\s.,;:!?)\]]|$)/g, "$1$2");
  text = text.replace(/\\([\\`*_{}\[\]()#+\-.!])/g, "$1");
  text = decodeHtmlEntities(text);

  return text.replace(/\s+/g, " ").trim();
}

interface SectionHeading {
  text: string;
  allowsIntro: boolean;
}

function truncateSummary(text: string): string {
  if (text.length <= MAX_SUMMARY_CHARS) {
    return text;
  }

  const slice = text.slice(0, MAX_SUMMARY_CHARS);
  const sentenceEnd = Math.max(
    slice.lastIndexOf(". "),
    slice.lastIndexOf("! "),
    slice.lastIndexOf("? "),
  );

  if (sentenceEnd >= Math.floor(MAX_SUMMARY_CHARS * 0.45)) {
    return slice.slice(0, sentenceEnd + 1);
  }

  const wordBoundary = slice.lastIndexOf(" ");
  return `${slice.slice(0, wordBoundary > 0 ? wordBoundary : MAX_SUMMARY_CHARS).trimEnd()}…`;
}

function cleanParagraph(lines: string[], heading: SectionHeading | null): string | null {
  let text = stripInlineMarkdown(lines.join(" "));

  if (!text) {
    return null;
  }

  // GitHub sometimes leaves a decorative separator or a short label behind.
  text = text.replace(/^[\s\-–—|:]+|[\s\-–—|:]+$/g, "").trim();

  if (
    text.length < 8 ||
    text.split(/\s+/).length < 3 ||
    BOILERPLATE_SUMMARY_PATTERN.test(text) ||
    !/[a-z0-9]/i.test(text)
  ) {
    return null;
  }

  if (heading && !heading.allowsIntro) {
    return null;
  }

  return truncateSummary(text);
}

function isProseLine(line: string): boolean {
  const trimmed = line.trim();

  if (!trimmed) return false;
  if (/^( {4}|\t)/.test(line)) return false;
  if (/^([-*+]|\d+[.)])\s+/.test(trimmed)) return false;
  if (/^>/.test(trimmed)) return false;
  if (/^\|/.test(trimmed)) return false;
  if (/^[=-]{3,}\s*$/.test(trimmed)) return false;
  if (/^\[[^\]]+\]:\s*\S+/.test(trimmed)) return false;
  if (/^<[^>]+>$/.test(trimmed)) return false;
  if (/^:{3,}/.test(trimmed)) return false;

  return true;
}

/**
 * Extracts the first plain-language introduction paragraph from a README.
 * Badges, images, headings, lists, tables, and code blocks are skipped, and
 * paragraphs under sections such as "Installation" or "Usage" are ignored.
 * Returns null when the README has no clear introductory paragraph.
 */
export function extractReadmeSummary(markdown: string): string | null {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  let startIndex = 0;
  const firstContentIndex = lines.findIndex((line) => line.trim().length > 0);

  if (firstContentIndex >= 0 && lines[firstContentIndex].trim() === "---") {
    const closingIndex = lines.findIndex(
      (line, index) =>
        index > firstContentIndex && (line.trim() === "---" || line.trim() === "..."),
    );

    if (closingIndex >= 0) {
      startIndex = closingIndex + 1;
    }
  }

  let inFence = false;
  let fenceChar = "";
  let seenH1 = false;
  let heading: SectionHeading | null = null;
  let paragraphLines: string[] = [];
  let paragraphHeading: SectionHeading | null = null;

  const flushParagraph = (): string | null => {
    if (paragraphLines.length === 0) {
      return null;
    }

    const summary = cleanParagraph(paragraphLines, paragraphHeading);
    paragraphLines = [];
    paragraphHeading = null;
    return summary;
  };

  const updateHeading = (depth: number, rawText: string) => {
    const text = stripInlineMarkdown(rawText);
    const isFirstH1 = depth === 1 && !seenH1;

    if (depth === 1) {
      seenH1 = true;
    }

    heading = {
      text,
      allowsIntro: isFirstH1 || INTRO_HEADING_PATTERN.test(text),
    };
  };

  for (let index = startIndex; index < lines.length; index += 1) {
    const line = lines[index];
    const fenceMatch = /^\s{0,3}(`{3,}|~{3,})/.exec(line);

    if (fenceMatch) {
      const summary = flushParagraph();
      if (summary) return summary;

      if (!inFence) {
        inFence = true;
        fenceChar = fenceMatch[1][0];
      } else if (fenceMatch[1][0] === fenceChar) {
        inFence = false;
      }

      continue;
    }

    if (inFence) {
      continue;
    }

    const trimmed = line.trim();

    if (!trimmed) {
      const summary = flushParagraph();
      if (summary) return summary;
      continue;
    }

    const atxHeading = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);

    if (atxHeading) {
      const summary = flushParagraph();
      if (summary) return summary;
      updateHeading(atxHeading[1].length, atxHeading[2]);
      continue;
    }

    if (paragraphLines.length > 0 && /^\s*(=+|-+)\s*$/.test(line)) {
      const previousLines = paragraphLines;
      paragraphLines = [];
      paragraphHeading = null;
      updateHeading(line.trim().startsWith("=") ? 1 : 2, previousLines.join(" "));
      continue;
    }

    if (/^[=-]{3,}\s*$/.test(trimmed)) {
      continue;
    }

    if (!isProseLine(line)) {
      const summary = flushParagraph();
      if (summary) return summary;
      continue;
    }

    if (paragraphLines.length === 0) {
      paragraphHeading = heading;
    }

    paragraphLines.push(line);
  }

  return flushParagraph();
}
