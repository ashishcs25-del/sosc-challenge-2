import type { TreeItem } from "./build-tree";

export type ExplanationConfidence = "likely" | "guess" | "unknown";

export interface ItemExplanation {
  /** Plain-language explanation shown next to the item. */
  text: string;
  /**
   * "likely" = strong naming/structure convention, "guess" = weaker clue,
   * "unknown" = not enough information to say anything useful.
   */
  confidence: ExplanationConfidence;
}

function likely(text: string): ItemExplanation {
  return { text, confidence: "likely" };
}

function guess(text: string): ItemExplanation {
  return { text, confidence: "guess" };
}

function unknown(text: string): ItemExplanation {
  return { text, confidence: "unknown" };
}

function extensionOf(name: string): string {
  const lower = name.toLowerCase();
  const dot = lower.lastIndexOf(".");

  return dot > 0 && dot < lower.length - 1 ? lower.slice(dot) : "";
}

function parentSegmentsOf(path: string): string[] {
  const segments = path.toLowerCase().split("/");
  return segments.slice(0, -1).filter(Boolean);
}

const TEST_DIR_NAMES = new Set([
  "test",
  "tests",
  "__tests__",
  "spec",
  "specs",
  "e2e",
  "cypress",
  "playwright",
]);

const TEST_FILE_PATTERN = /(^|[._-])(test|spec)([._-]|$)/;

function isTestFileName(name: string): boolean {
  return TEST_FILE_PATTERN.test(name.toLowerCase());
}

function isInTestLocation(parentSegments: string[]): boolean {
  return parentSegments.some((segment) => TEST_DIR_NAMES.has(segment));
}

const EXACT_FILE_RULES: Record<string, string> = {
  readme:
    "A README file. It introduces the project and usually explains how to install, run, or use it.",
  license:
    "A license file. It states the legal terms for using and sharing this project's code and other content.",
  licence:
    "A license file. It states the legal terms for using and sharing this project's code and other content.",
  copying:
    "A license or copyright file. It usually states the terms for using and sharing the project.",
  changelog: "A changelog. It records notable changes between releases.",
  changes: "A changelog. It records notable changes between releases.",
  history: "A history file, often used as a changelog of notable changes over time.",
  contributing:
    "A contributing guide. It explains how people can propose changes, report issues, or help with the project.",
  code_of_conduct:
    "A code of conduct. It sets expectations for how people should behave in the project's community.",
  security:
    "A security policy. It typically explains how to report a security problem privately.",
  authors: "A list of the people who created or maintain the project.",
  contributors: "A list of people who have contributed to the project.",
  codeowners:
    "A CODEOWNERS file. GitHub uses it to automatically request reviews from the listed owners.",
  ".gitignore":
    "Tells Git which files and folders not to track, such as build output, dependencies, or local environment files.",
  ".gitattributes":
    "Configures Git behavior for files, such as line endings, diff handling, or large-file storage.",
  ".editorconfig":
    "Sets editor formatting rules such as indentation and line endings so contributors' editors behave consistently.",
  ".dockerignore":
    "Tells Docker which files and folders to leave out when building an image.",
  ".npmrc": "npm configuration. It can change how npm installs packages or runs commands.",
  ".nvmrc": "Pins a Node.js version for tools that read it, helping contributors use the same version.",
  ".node-version":
    "Pins a Node.js version for version managers, helping contributors use the same version.",
  ".python-version": "Pins a Python version for tools such as pyenv.",
  ".ruby-version": "Pins a Ruby version for tools such as rbenv or RVM.",
  ".babelrc": "Babel configuration. Babel transforms newer JavaScript syntax for older environments.",
  ".eslintrc": "ESLint configuration. ESLint checks code for likely mistakes and style problems.",
  ".prettierrc": "Prettier configuration. Prettier formats code in a consistent style.",
  "package.json":
    "The Node.js package manifest. It lists dependencies, scripts, and basic project metadata.",
  "package-lock.json":
    "An npm lockfile. It records exact dependency versions for repeatable installs and is normally updated by npm rather than edited by hand.",
  "npm-shrinkwrap.json":
    "An npm lockfile. It records exact dependency versions for repeatable installs and is normally updated by npm.",
  "yarn.lock":
    "A Yarn lockfile. It records exact dependency versions for repeatable installs and is normally updated by Yarn.",
  "pnpm-lock.yaml":
    "A pnpm lockfile. It records exact dependency versions for repeatable installs and is normally updated by pnpm.",
  "bun.lock":
    "A Bun lockfile. It records exact dependency versions for repeatable installs and is normally updated by Bun.",
  "bun.lockb":
    "A Bun lockfile. It records exact dependency versions for repeatable installs and is normally updated by Bun.",
  "tsconfig.json":
    "TypeScript configuration. It controls how TypeScript checks and compiles the project.",
  "jsconfig.json":
    "JavaScript project configuration, often used by editors to resolve imports and paths.",
  dockerfile:
    "A Dockerfile. It defines the steps for building a container image for the project.",
  makefile:
    "A Makefile. It defines repeatable commands, often for building, testing, or running the project.",
  "docker-compose.yml":
    "Docker Compose configuration. It defines how to run one or more containers together, such as an app and a database.",
  "docker-compose.yaml":
    "Docker Compose configuration. It defines how to run one or more containers together, such as an app and a database.",
  "compose.yaml":
    "Docker Compose configuration. It defines how to run one or more containers together, such as an app and a database.",
  "compose.yml":
    "Docker Compose configuration. It defines how to run one or more containers together, such as an app and a database.",
  "requirements.txt":
    "A Python requirements file. It lists Python packages to install, commonly with pip.",
  "pyproject.toml":
    "Python project configuration. It often defines dependencies, packaging, and tool settings.",
  "setup.py": "Python packaging configuration used by setuptools to build or install the package.",
  "setup.cfg": "Python configuration for packaging and related tools.",
  pipfile: "Pipenv configuration for a Python project's dependencies.",
  "pipfile.lock":
    "A Pipenv lockfile that records exact Python dependency versions for repeatable installs.",
  "go.mod": "Go module definition. It declares the module path and its Go dependencies.",
  "go.sum": "Go dependency checksums used to verify downloaded modules.",
  "cargo.toml":
    "Rust package manifest. It defines the crate, its dependencies, and build settings.",
  "cargo.lock":
    "A Cargo lockfile. It records exact Rust dependency versions for repeatable builds.",
  gemfile: "Ruby Bundler configuration. It lists the gems the project depends on.",
  "gemfile.lock":
    "A Bundler lockfile. It records the exact Ruby gem versions for repeatable installs.",
  "composer.json":
    "PHP Composer manifest. It lists PHP dependencies and project metadata.",
  "composer.lock":
    "A Composer lockfile. It records exact PHP dependency versions for repeatable installs.",
  "pom.xml": "Maven project configuration for a Java or JVM project, including dependencies and build settings.",
  "build.gradle": "Gradle build configuration for a project, including dependencies and build tasks.",
  "build.gradle.kts":
    "Kotlin-based Gradle build configuration, including dependencies and build tasks.",
  gradlew: "The Gradle wrapper script for Unix-like systems, used to run the project's Gradle build.",
  "gradlew.bat": "The Gradle wrapper script for Windows, used to run the project's Gradle build.",
  "pubspec.yaml":
    "Dart or Flutter package manifest. It lists dependencies, assets, and project metadata.",
  "pubspec.lock":
    "A Dart or Flutter lockfile. It records exact package versions for repeatable builds.",
  "angular.json": "Angular CLI workspace configuration, including build and project settings.",
  "turbo.json": "Turborepo configuration. It defines build tasks and caching behavior for a monorepo.",
  "nx.json": "Nx workspace configuration for a monorepo, including task and caching settings.",
  "vercel.json": "Vercel deployment configuration, such as routes, builds, or environment settings.",
  "netlify.toml": "Netlify deployment configuration, such as build commands, redirects, and headers.",
  "render.yaml": "Render deployment configuration describing services and how to build or run them.",
  "fly.toml": "Fly.io deployment configuration describing how to build and run the app.",
  "robots.txt": "Instructions for search engine crawlers about which paths they may visit.",
  "sitemap.xml": "A sitemap that lists pages for search engines to discover.",
  "favicon.ico": "The small icon browsers show for the site in tabs and bookmarks.",
  "index.html": "An HTML entry page, commonly the main page of a static website.",
  "cypress.json": "Cypress configuration for end-to-end browser tests.",
};

const CONFIG_FILE_PATTERNS: Array<{ pattern: RegExp; text: string }> = [
  { pattern: /^next\.config\./, text: "Next.js configuration. It customizes how the Next.js app builds, renders, or behaves." },
  { pattern: /^vite\.config\./, text: "Vite configuration. It customizes how the frontend app is built and served during development." },
  { pattern: /^webpack\.config\./, text: "Webpack configuration. It defines how the project's assets and code are bundled." },
  { pattern: /^rollup\.config\./, text: "Rollup configuration. It defines how the project's code is bundled." },
  { pattern: /^(eslint\.config\.|\.eslintrc(\.|$))/, text: "ESLint configuration. ESLint checks code for likely mistakes and style problems." },
  { pattern: /^(prettier\.config\.|\.prettierrc(\.|$))/, text: "Prettier configuration. Prettier formats code in a consistent style." },
  { pattern: /^tailwind\.config\./, text: "Tailwind CSS configuration. It customizes the design tokens, content paths, and styling options." },
  { pattern: /^postcss\.config\./, text: "PostCSS configuration. It defines plugins that transform CSS during the build." },
  { pattern: /^(babel\.config\.|\.babelrc(\.|$))/, text: "Babel configuration. Babel transforms newer JavaScript syntax for older environments." },
  { pattern: /^jest\.config\./, text: "Jest configuration. It defines how the JavaScript test suite runs." },
  { pattern: /^vitest\.config\./, text: "Vitest configuration. It defines how the JavaScript or TypeScript test suite runs." },
  { pattern: /^playwright\.config\./, text: "Playwright configuration. It defines browsers, servers, and settings for end-to-end tests." },
  { pattern: /^cypress\.config\./, text: "Cypress configuration. It defines settings for end-to-end browser tests." },
  { pattern: /^astro\.config\./, text: "Astro configuration. It customizes how the Astro site builds and renders." },
  { pattern: /^svelte\.config\./, text: "Svelte configuration. It customizes how the Svelte project builds and is checked." },
  { pattern: /^nuxt\.config\./, text: "Nuxt configuration. It customizes how the Nuxt app builds and runs." },
  { pattern: /^remix\.config\./, text: "Remix configuration. It customizes how the Remix app builds and runs." },
  { pattern: /^metro\.config\./, text: "Metro configuration. Metro bundles JavaScript for React Native apps." },
  { pattern: /^gatsby-config\./, text: "Gatsby configuration. It defines plugins and settings for the Gatsby site." },
];

function specialFileNameExplanation(lowerName: string): ItemExplanation | null {
  if (lowerName === "readme" || /^readme(\.[a-z0-9_-]+)*\.(md|markdown|rst|txt)$/.test(lowerName)) {
    return likely(EXACT_FILE_RULES.readme);
  }

  if (/^(licen[cs]e|copying)(\.(md|txt|rst|html?))?$/.test(lowerName)) {
    return likely(EXACT_FILE_RULES.license);
  }

  if (/\.(md|markdown|rst|txt)$/.test(lowerName)) {
    const documentRule = EXACT_FILE_RULES[lowerName.replace(/\.(md|markdown|rst|txt)$/, "")];
    if (documentRule) {
      return likely(documentRule);
    }
  }

  if (lowerName === "dockerfile" || lowerName.startsWith("dockerfile.") || lowerName.endsWith(".dockerfile")) {
    return likely(EXACT_FILE_RULES.dockerfile);
  }

  if (/^(docker-)?compose(\.[a-z0-9_-]+)*\.ya?ml$/.test(lowerName)) {
    return likely(EXACT_FILE_RULES["docker-compose.yml"]);
  }

  if (/^\.env(\.[a-z0-9_-]+)*$/.test(lowerName)) {
    const suffix = lowerName.split(".").slice(2).join(".");
    const isExample = ["example", "sample", "template", "dist"].includes(suffix);

    return likely(
      isExample
        ? "An example environment file. It lists configuration names that developers may need to set, usually without real secret values."
        : "An environment configuration file. It is commonly used to store settings or secrets for a particular environment; real secrets should not be committed.",
    );
  }

  return null;
}

const EXTENSION_RULES: Record<string, { text: string; confidence: ExplanationConfidence }> = {
  ".ts": { text: "A TypeScript source file. TypeScript adds static type checking to JavaScript.", confidence: "likely" },
  ".mts": { text: "A TypeScript module file, using the modern ES module format.", confidence: "likely" },
  ".cts": { text: "A TypeScript module file, using the CommonJS module format.", confidence: "likely" },
  ".tsx": { text: "A TypeScript file that can include JSX, a syntax commonly used for building user interfaces such as React components.", confidence: "likely" },
  ".js": { text: "A JavaScript source file.", confidence: "likely" },
  ".mjs": { text: "A JavaScript module file, using the modern ES module format.", confidence: "likely" },
  ".cjs": { text: "A JavaScript module file, using the CommonJS module format.", confidence: "likely" },
  ".jsx": { text: "A JavaScript file that can include JSX, a syntax commonly used for building user interfaces such as React components.", confidence: "likely" },
  ".vue": { text: "A Vue single-file component, usually combining a template, logic, and styles for one part of a Vue interface.", confidence: "likely" },
  ".svelte": { text: "A Svelte component file, usually containing the markup, logic, and styles for one part of a Svelte interface.", confidence: "likely" },
  ".py": { text: "A Python source file.", confidence: "likely" },
  ".rb": { text: "A Ruby source file.", confidence: "likely" },
  ".go": { text: "A Go source file.", confidence: "likely" },
  ".rs": { text: "A Rust source file.", confidence: "likely" },
  ".java": { text: "A Java source file.", confidence: "likely" },
  ".kt": { text: "A Kotlin source file.", confidence: "likely" },
  ".kts": { text: "A Kotlin script or build configuration file.", confidence: "likely" },
  ".swift": { text: "A Swift source file.", confidence: "likely" },
  ".cs": { text: "A C# source file.", confidence: "likely" },
  ".c": { text: "A C source file.", confidence: "likely" },
  ".h": { text: "A C or C++ header file, usually declaring functions, types, or constants shared by other files.", confidence: "likely" },
  ".cpp": { text: "A C++ source file.", confidence: "likely" },
  ".cc": { text: "A C++ source file.", confidence: "likely" },
  ".cxx": { text: "A C++ source file.", confidence: "likely" },
  ".hpp": { text: "A C++ header file, usually declaring classes, functions, or types shared by other files.", confidence: "likely" },
  ".php": { text: "A PHP source file.", confidence: "likely" },
  ".dart": { text: "A Dart source file, often used in Flutter apps.", confidence: "likely" },
  ".lua": { text: "A Lua script or source file.", confidence: "likely" },
  ".r": { text: "An R script, often used for statistics or data analysis.", confidence: "likely" },
  ".scala": { text: "A Scala source file.", confidence: "likely" },
  ".ex": { text: "An Elixir source file.", confidence: "likely" },
  ".exs": { text: "An Elixir script or source file.", confidence: "likely" },
  ".sql": { text: "An SQL file, typically containing database queries, schema definitions, or migrations.", confidence: "likely" },
  ".graphql": { text: "A GraphQL file containing a schema, query, or mutation definition.", confidence: "likely" },
  ".gql": { text: "A GraphQL file containing a schema, query, or mutation definition.", confidence: "likely" },
  ".proto": { text: "A Protocol Buffers definition file. It describes data structures and service messages, often used for serialization or RPC.", confidence: "likely" },
  ".css": { text: "A CSS stylesheet that controls how parts of the project look.", confidence: "likely" },
  ".scss": { text: "A stylesheet written in SCSS, a CSS preprocessor that adds features such as variables and nesting before compiling to CSS.", confidence: "likely" },
  ".sass": { text: "A stylesheet written in Sass, a CSS preprocessor that adds features such as variables and nesting before compiling to CSS.", confidence: "likely" },
  ".less": { text: "A stylesheet written in Less, a CSS preprocessor that adds features such as variables and nesting before compiling to CSS.", confidence: "likely" },
  ".html": { text: "An HTML file that defines the structure of a web page or view.", confidence: "likely" },
  ".htm": { text: "An HTML file that defines the structure of a web page or view.", confidence: "likely" },
  ".md": { text: "A Markdown document, likely documentation, notes, or a guide.", confidence: "likely" },
  ".markdown": { text: "A Markdown document, likely documentation, notes, or a guide.", confidence: "likely" },
  ".mdx": { text: "An MDX document that combines Markdown with components, often used for documentation or content-driven pages.", confidence: "likely" },
  ".rst": { text: "A reStructuredText document, often used for documentation, especially in Python projects.", confidence: "likely" },
  ".txt": { text: "A plain-text file. Its name does not show whether it holds notes, data, or documentation.", confidence: "guess" },
  ".json": { text: "A JSON file containing structured data. Its purpose depends on how the project uses it.", confidence: "guess" },
  ".jsonc": { text: "A JSON with comments file, often used for configuration. Its exact role depends on the tool that reads it.", confidence: "guess" },
  ".yaml": { text: "A YAML file, often used for configuration or structured data. Its exact role is not clear from the filename alone.", confidence: "guess" },
  ".yml": { text: "A YAML file, often used for configuration or structured data. Its exact role is not clear from the filename alone.", confidence: "guess" },
  ".toml": { text: "A TOML configuration file. Its exact role depends on the tool or project that reads it.", confidence: "guess" },
  ".ini": { text: "A configuration file in INI format. The name does not show which tool or setting it controls.", confidence: "guess" },
  ".cfg": { text: "A configuration file. The name does not show which tool or setting it controls.", confidence: "guess" },
  ".conf": { text: "A configuration file. The name does not show which tool or setting it controls.", confidence: "guess" },
  ".properties": { text: "A properties file, usually storing configuration as key-value pairs.", confidence: "guess" },
  ".xml": { text: "An XML file containing structured data or configuration. Its exact role is not clear from the filename alone.", confidence: "guess" },
  ".csv": { text: "A CSV file containing tabular data, with values separated by commas across rows.", confidence: "likely" },
  ".tsv": { text: "A TSV file containing tabular data, with values separated by tabs across rows.", confidence: "likely" },
  ".pdf": { text: "A PDF document, likely a guide, report, or other reference material.", confidence: "likely" },
  ".sh": { text: "A shell script used to automate commands, such as building, testing, or deploying.", confidence: "likely" },
  ".bash": { text: "A Bash script used to automate commands, such as building, testing, or deploying.", confidence: "likely" },
  ".zsh": { text: "A Zsh script used to automate commands.", confidence: "likely" },
  ".ps1": { text: "A PowerShell script used to automate commands on Windows or cross-platform systems.", confidence: "likely" },
  ".bat": { text: "A Windows batch script used to automate commands.", confidence: "likely" },
  ".cmd": { text: "A Windows command script used to automate commands.", confidence: "likely" },
  ".png": { text: "A PNG image asset, such as a screenshot, icon, or illustration.", confidence: "likely" },
  ".jpg": { text: "A JPEG image asset, such as a photo or illustration.", confidence: "likely" },
  ".jpeg": { text: "A JPEG image asset, such as a photo or illustration.", confidence: "likely" },
  ".gif": { text: "A GIF image asset, which may be static or animated.", confidence: "likely" },
  ".webp": { text: "A WebP image asset used for pictures or illustrations.", confidence: "likely" },
  ".avif": { text: "An AVIF image asset used for pictures or illustrations.", confidence: "likely" },
  ".bmp": { text: "A bitmap image asset.", confidence: "likely" },
  ".svg": { text: "An SVG vector image, often used for icons, logos, or illustrations that scale cleanly.", confidence: "likely" },
  ".ico": { text: "An icon file, often used for a website favicon or app icon.", confidence: "likely" },
  ".woff": { text: "A WOFF font file used to render a custom typeface.", confidence: "likely" },
  ".woff2": { text: "A WOFF2 font file used to render a custom typeface.", confidence: "likely" },
  ".ttf": { text: "A TrueType font file used to render a custom typeface.", confidence: "likely" },
  ".otf": { text: "An OpenType font file used to render a custom typeface.", confidence: "likely" },
  ".eot": { text: "An Embedded OpenType font file used to render a custom typeface.", confidence: "likely" },
  ".mp4": { text: "An MP4 video asset.", confidence: "likely" },
  ".webm": { text: "A WebM video asset.", confidence: "likely" },
  ".mov": { text: "A QuickTime video asset.", confidence: "likely" },
  ".mp3": { text: "An MP3 audio asset.", confidence: "likely" },
  ".wav": { text: "A WAV audio asset.", confidence: "likely" },
  ".ogg": { text: "An Ogg audio or video asset.", confidence: "likely" },
  ".zip": { text: "A ZIP archive containing compressed files.", confidence: "likely" },
  ".tar": { text: "A TAR archive containing multiple files.", confidence: "likely" },
  ".gz": { text: "A gzip-compressed file or archive.", confidence: "likely" },
  ".tgz": { text: "A gzip-compressed TAR archive.", confidence: "likely" },
  ".wasm": { text: "A WebAssembly binary, usually compiled from another language to run in a web browser or runtime.", confidence: "likely" },
  ".map": { text: "A source map, usually generated during a build to help debug minified code.", confidence: "likely" },
  ".lock": { text: "A lockfile, likely recording exact dependency versions for repeatable installs.", confidence: "likely" },
  ".sum": { text: "A checksum file, often used to verify downloaded dependencies or files.", confidence: "likely" },
  ".snap": { text: "A snapshot file, commonly used by tests to compare current output against saved output.", confidence: "likely" },
  ".log": { text: "A log file, likely generated output rather than source code.", confidence: "guess" },
  ".bin": { text: "A binary data file. Its name does not show what the data is for.", confidence: "unknown" },
  ".dat": { text: "A data file. Its name does not show what the data is for.", confidence: "unknown" },
};

const SOURCE_EXTENSIONS = new Set([
  ".ts", ".mts", ".cts", ".tsx", ".js", ".mjs", ".cjs", ".jsx", ".vue", ".svelte",
  ".py", ".rb", ".go", ".rs", ".java", ".kt", ".kts", ".swift", ".cs", ".c", ".h",
  ".cpp", ".cc", ".cxx", ".hpp", ".php", ".dart", ".lua", ".r", ".scala", ".ex",
  ".exs", ".sql", ".graphql", ".gql", ".proto",
]);

const DOC_EXTENSIONS = new Set([".md", ".markdown", ".mdx", ".rst", ".txt"]);
const STYLE_EXTENSIONS = new Set([".css", ".scss", ".sass", ".less", ".styl"]);
const ASSET_EXTENSIONS = new Set([
  ".png", ".jpg", ".jpeg", ".gif", ".webp", ".avif", ".bmp", ".svg", ".ico",
  ".woff", ".woff2", ".ttf", ".otf", ".eot", ".mp4", ".webm", ".mov", ".mp3",
  ".wav", ".ogg",
]);
const CONFIG_DATA_EXTENSIONS = new Set([
  ".json", ".jsonc", ".yaml", ".yml", ".toml", ".ini", ".cfg", ".conf",
  ".xml", ".properties", ".csv", ".tsv",
]);
const ENTRY_BASE_NAMES = new Set([
  "index", "main", "app", "server", "client", "cli", "entry", "bootstrap",
]);
const UI_LOCATION_NAMES = new Set([
  "components", "component", "widgets", "views", "pages", "screens", "ui", "layouts",
]);
const DOC_LOCATION_NAMES = new Set(["docs", "doc", "documentation"]);
const CONFIG_LOCATION_NAMES = new Set(["config", "configs", "configuration"]);
const DATA_LOCATION_NAMES = new Set([
  "data", "datasets", "dataset", "fixtures", "__fixtures__", "mocks", "__mocks__",
  "testdata", "test-data",
]);
const ASSET_LOCATION_NAMES = new Set([
  "assets", "static", "public", "images", "img", "image", "icons", "fonts", "media",
]);
const SCRIPT_LOCATION_NAMES = new Set(["scripts", "script", "bin", "tools"]);

function parentHasAny(parentSegments: string[], names: Set<string>): boolean {
  return parentSegments.some((segment) => names.has(segment));
}

function explainUnknownFile(ext: string, parentSegments: string[]): ItemExplanation {
  if (isInTestLocation(parentSegments)) {
    return guess(
      "This file is inside a test-related folder, so it may hold test data or a test helper, but that is an educated guess based only on its location.",
    );
  }

  if (parentHasAny(parentSegments, DOC_LOCATION_NAMES)) {
    return guess(
      "This file is inside a docs folder, so it may be documentation or supporting material, but that is an educated guess based only on its location.",
    );
  }

  if (parentHasAny(parentSegments, ASSET_LOCATION_NAMES)) {
    return guess(
      "This file is inside an assets folder, so it may be an image, font, or other asset, but that is an educated guess based only on its location.",
    );
  }

  if (parentHasAny(parentSegments, CONFIG_LOCATION_NAMES)) {
    return guess(
      "This file is inside a configuration folder, so it may hold settings, but that is an educated guess based only on its location.",
    );
  }

  if (parentHasAny(parentSegments, SCRIPT_LOCATION_NAMES)) {
    return guess(
      "This file is inside a scripts folder, so it may be an executable helper, but that is an educated guess based only on its location.",
    );
  }

  if (parentHasAny(parentSegments, DATA_LOCATION_NAMES)) {
    return guess(
      "This file is inside a data-related folder, so it may hold sample or fixture data, but that is an educated guess based only on its location.",
    );
  }

  return unknown(
    ext
      ? `There is not enough information in the file name or its ${ext} extension to explain what it does.`
      : "There is not enough information in the file name to explain what it does.",
  );
}

/**
 * Explains a single file using only its name, extension, and location in the
 * tree. Nothing here reads file contents, so uncertain conclusions are marked
 * as guesses and unrecognized files are left unexplained.
 */
export function explainFile(item: TreeItem): ItemExplanation {
  const lowerName = item.name.toLowerCase();
  const ext = extensionOf(item.name);
  const parentSegments = parentSegmentsOf(item.path);
  const parentPath = parentSegments.join("/");

  if (parentPath === ".github/workflows" || parentPath.endsWith("/.github/workflows")) {
    if (ext === ".yml" || ext === ".yaml") {
      return likely(
        "A GitHub Actions workflow file. Workflows here define automated jobs, such as running tests, building, or deploying when something happens in the repository.",
      );
    }
  }

  const special = specialFileNameExplanation(lowerName);
  if (special) return special;

  const exactRule = EXACT_FILE_RULES[lowerName];
  if (exactRule) return likely(exactRule);

  if (isTestFileName(lowerName)) {
    return likely("A test file. It likely checks that part of the project works as expected.");
  }

  if (/\.stories?\.[^./]+$/.test(lowerName)) {
    return likely(
      "A Storybook story file. It defines example states for a UI component so the component can be viewed and tested in isolation.",
    );
  }

  if (lowerName.endsWith(".d.ts")) {
    return likely(
      "A TypeScript declaration file. It describes types, often for JavaScript code or for types shared across the project.",
    );
  }

  if (/\.min\.js$/.test(lowerName) || /\.min\.css$/.test(lowerName)) {
    return likely(
      "A minified file, usually generated by a build tool for production rather than edited by hand.",
    );
  }

  for (const rule of CONFIG_FILE_PATTERNS) {
    if (rule.pattern.test(lowerName)) {
      return likely(rule.text);
    }
  }

  if (/\.config\.[^./]+$/.test(lowerName)) {
    const toolName = lowerName.split(".config.")[0].replace(/[._-]+/g, " ").trim();
    return likely(
      `A configuration file for a tool or setting named ${toolName || "this file"}. The filename shows it is configuration, but not what the tool does.`,
    );
  }

  if (isInTestLocation(parentSegments)) {
    return likely(
      "This file is inside a test-related folder, so it likely contains test code, test data, or a test helper.",
    );
  }

  if (
    parentSegments.some((segment) => segment === "migrations" || segment === "migration") &&
    ext === ".sql"
  ) {
    return likely(
      "A SQL migration script. Migrations usually change the database schema in a versioned, repeatable way.",
    );
  }

  if (DOC_EXTENSIONS.has(ext) && parentHasAny(parentSegments, DOC_LOCATION_NAMES)) {
    return likely(
      "A documentation file. Its location in a docs folder suggests it contains guides, notes, or reference material for the project.",
    );
  }

  if (CONFIG_DATA_EXTENSIONS.has(ext) && parentHasAny(parentSegments, CONFIG_LOCATION_NAMES)) {
    return likely(
      "A configuration file. Its location in a configuration folder suggests it holds settings for the project or a tool, though the filename does not show exactly which settings.",
    );
  }

  if (CONFIG_DATA_EXTENSIONS.has(ext) && parentHasAny(parentSegments, DATA_LOCATION_NAMES)) {
    return likely(
      "A data file. Its location in a data-related folder suggests it holds data used by the project or its tests.",
    );
  }

  if (ext && SOURCE_EXTENSIONS.has(ext) && ENTRY_BASE_NAMES.has(lowerName.slice(0, -ext.length))) {
    return guess(
      `A source file with a common entry-point name, ${item.name}. It may be where this part of the project starts, but that is an educated guess.`,
    );
  }

  if ((ext === ".tsx" || ext === ".jsx" || ext === ".vue" || ext === ".svelte") &&
    parentHasAny(parentSegments, UI_LOCATION_NAMES)) {
    return likely(
      `${EXTENSION_RULES[ext].text} Its folder location suggests it defines part of the user interface.`,
    );
  }

  const extensionRule = EXTENSION_RULES[ext];
  if (extensionRule) {
    if (extensionRule.confidence === "likely") return likely(extensionRule.text);
    if (extensionRule.confidence === "guess") {
      return guess(`${extensionRule.text} This is an educated guess based on its file type.`);
    }
    return unknown(extensionRule.text);
  }

  return explainUnknownFile(ext, parentSegments);
}

const FOLDER_RULES: Record<string, string> = {
  src: "The main source code for the project. This is a common place for the code that implements its features.",
  source: "The main source code for the project. This is a common place for the code that implements its features.",
  lib: "Shared library code used by other parts of the project. A lib folder usually contains reusable modules or helpers.",
  libs: "Shared library code used by other parts of the project.",
  library: "Shared library code used by other parts of the project.",
  components: "Reusable components that other parts of the project build on. In a web project, these are often UI pieces like buttons and forms.",
  pages: "Pages or routes for the project. In web frameworks, files here often map to URLs or screens.",
  api: "API-related code. This folder usually contains endpoints or handlers that let clients request data or actions from a server.",
  routes: "Route definitions or handlers that decide what happens when a particular URL or request arrives.",
  router: "Routing code that decides which handler or page should respond to a request.",
  server: "Server-side code, such as request handling, background work, or server configuration.",
  client: "Client-side code that runs in the user's browser or app rather than on the server.",
  utils: "Small reusable helper functions shared across the project.",
  util: "Small reusable helper functions shared across the project.",
  helpers: "Small reusable helper functions shared across the project.",
  helper: "Small reusable helper functions shared across the project.",
  tests: "Automated tests and test helpers. This folder usually checks that the project's code works as expected.",
  test: "Automated tests and test helpers. This folder usually checks that the project's code works as expected.",
  __tests__: "Automated tests and test helpers. This folder usually checks that the project's code works as expected.",
  spec: "Test specifications, which usually describe and check how the project should behave.",
  specs: "Test specifications, which usually describe and check how the project should behave.",
  testing: "Testing utilities, setup, or tests used to check the project.",
  e2e: "End-to-end tests, which usually run the whole application the way a user would.",
  docs: "Project documentation, such as guides, explanations, and reference material.",
  documentation: "Project documentation, such as guides, explanations, and reference material.",
  examples: "Example or demo code showing how to use the project.",
  example: "Example or demo code showing how to use the project.",
  samples: "Sample code or data showing how to use the project.",
  sample: "Sample code or data showing how to use the project.",
  demos: "Demo code or projects showing the project in action.",
  demo: "Demo code or projects showing the project in action.",
  benchmarks: "Benchmarks used to measure the project's performance.",
  benchmark: "Benchmarks used to measure the project's performance.",
  bench: "Benchmarks used to measure the project's performance.",
  scripts: "Automation scripts used for tasks such as building, testing, deploying, or maintaining the project.",
  bin: "Executable scripts or command-line entry points, often used to run the project or its tools from a terminal.",
  public: "Files served directly to users or copied as-is into the final build, such as images, icons, and static pages.",
  static: "Static files copied or served as-is, such as images, fonts, and other assets.",
  assets: "Static assets such as images, fonts, icons, or media used by the project.",
  resources: "Supporting resources such as images, templates, or sample files used by the project.",
  images: "Image assets used by the project, such as screenshots, illustrations, or photos.",
  img: "Image assets used by the project, such as screenshots, illustrations, or photos.",
  image: "Image assets used by the project, such as screenshots, illustrations, or photos.",
  icons: "Icon assets used by the project's interface or documentation.",
  fonts: "Font files used to render custom typefaces in the project.",
  media: "Media assets such as images, audio, or video used by the project.",
  styles: "Stylesheets that control how the project looks.",
  css: "CSS stylesheets that control how the project looks.",
  scss: "Stylesheets written in SCSS or Sass, which compile to CSS.",
  config: "Configuration files that customize how the project or its tools behave.",
  configs: "Configuration files that customize how the project or its tools behave.",
  configuration: "Configuration files that customize how the project or its tools behave.",
  migrations: "Database migrations. Each file usually describes a versioned change to the database schema.",
  prisma: "Prisma files, typically containing the database schema, migrations, or generated client code.",
  terraform: "Terraform infrastructure-as-code files that describe cloud or server resources.",
  infra: "Infrastructure or deployment configuration for running the project.",
  infrastructure: "Infrastructure or deployment configuration for running the project.",
  k8s: "Kubernetes manifests that describe how to deploy and run the project in a cluster.",
  kubernetes: "Kubernetes manifests that describe how to deploy and run the project in a cluster.",
  helm: "Helm charts and templates for packaging and deploying the project on Kubernetes.",
  docker: "Docker-related files, such as container build or run configuration.",
  deploy: "Deployment scripts or configuration used to release or host the project.",
  deployment: "Deployment scripts or configuration used to release or host the project.",
  deployments: "Deployment scripts or configuration used to release or host the project.",
  locales: "Translation and localization files for showing the project in different languages.",
  locale: "Translation and localization files for showing the project in different languages.",
  i18n: "Internationalization files, such as translations and locale settings.",
  translations: "Translation files for showing the project in different languages.",
  types: "Shared type definitions that describe the shapes of data used across the project.",
  typings: "Type declaration files that describe types for code used by the project.",
  "@types": "Type declaration files for libraries or modules used by the project.",
  database: "Database-related files, such as schema definitions, migrations, or database setup.",
  db: "Database-related files, such as schema definitions, migrations, or database setup.",
  controllers: "Controllers that usually handle incoming requests and coordinate how the application responds.",
  services: "Service modules that usually hold reusable business logic used by more than one part of the app.",
  middleware: "Middleware that runs during request or event handling, often for tasks like logging, authentication, or validation.",
  middlewares: "Middleware that runs during request or event handling, often for tasks like logging, authentication, or validation.",
  views: "View or template files that describe what the user sees, often used by server-rendered or MVC-style apps.",
  templates: "Template files used to generate pages, messages, or other repeated output.",
  constants: "Shared constant values, such as fixed names, limits, or configuration values used across the project.",
  fixtures: "Sample data or setup files used by tests so they can run with predictable inputs.",
  __fixtures__: "Sample data or setup files used by tests so they can run with predictable inputs.",
  mocks: "Mock versions of modules or services, often used by tests to replace real dependencies.",
  __mocks__: "Mock versions of modules or services, often used by tests to replace real dependencies.",
  testdata: "Sample data used by tests.",
  "test-data": "Sample data used by tests.",
  packages: "Workspace packages in a monorepo. Each package usually has its own code, configuration, and sometimes its own dependency list.",
  apps: "Applications in a monorepo. Each app usually has its own entry point and configuration.",
  frontend: "Frontend code that runs in the browser or user's device and handles the interface.",
  backend: "Backend code that runs on the server and handles data, APIs, or background work.",
  web: "Web-related code or assets for the project.",
  mobile: "Mobile app code or configuration for Android, iOS, or cross-platform mobile apps.",
  android: "Android-specific app code, resources, or configuration.",
  ios: "iOS-specific app code, resources, or configuration.",
  desktop: "Desktop app code, resources, or configuration.",
  cli: "Command-line interface code for running the project or its tools from a terminal.",
  vendor: "Third-party code copied into the repository so the project does not depend on an external package for it.",
  third_party: "Third-party code copied into the repository rather than written by the project's maintainers.",
  "third-party": "Third-party code copied into the repository rather than written by the project's maintainers.",
  external: "External or vendored code kept alongside the project.",
  stories: "Storybook stories that show UI components in different example states.",
  storybook: "Storybook configuration and supporting files for viewing UI components in isolation.",
  ".storybook": "Storybook configuration and supporting files for viewing UI components in isolation.",
  playwright: "Playwright end-to-end test files or configuration for testing the app in real browsers.",
  cypress: "Cypress end-to-end test files or configuration for testing the app in real browsers.",
  generated: "Generated code or files produced by a tool. These are usually recreated rather than edited by hand.",
  gen: "Generated code or files produced by a tool. These are usually recreated rather than edited by hand.",
  graphql: "GraphQL schema, query, or resolver files.",
  gql: "GraphQL schema, query, or resolver files.",
  proto: "Protocol Buffers definitions that describe data structures or service messages.",
  protos: "Protocol Buffers definitions that describe data structures or service messages.",
  ".github": "GitHub-specific configuration, such as workflows, issue templates, or funding settings.",
  ".vscode": "Editor settings and recommended extensions for Visual Studio Code.",
  ".idea": "Project settings for JetBrains editors such as IntelliJ IDEA or WebStorm.",
};

type ContentCategory = "tests" | "docs" | "styles" | "assets" | "database" | "config-data" | "source";

function contentCategoryForFile(item: TreeItem): ContentCategory | null {
  const ext = extensionOf(item.name);

  if (isTestFileName(item.name)) return "tests";
  if (DOC_EXTENSIONS.has(ext)) return "docs";
  if (STYLE_EXTENSIONS.has(ext)) return "styles";
  if (ASSET_EXTENSIONS.has(ext)) return "assets";
  if (ext === ".sql") return "database";
  if (CONFIG_DATA_EXTENSIONS.has(ext)) return "config-data";
  if (SOURCE_EXTENSIONS.has(ext) || ext === ".html" || ext === ".htm") return "source";

  return null;
}

function extensionClue(files: TreeItem[]): string {
  const counts = new Map<string, number>();

  for (const file of files) {
    const ext = extensionOf(file.name);
    if (ext) counts.set(ext, (counts.get(ext) ?? 0) + 1);
  }

  let topExtension = "";
  let topCount = 0;

  for (const [ext, count] of counts) {
    if (count > topCount) {
      topExtension = ext;
      topCount = count;
    }
  }

  if (!topExtension) return "";
  if (files.length === 1) return ` (a ${topExtension} file)`;
  if (topCount === files.length) return ` (${topExtension} files)`;
  if (topCount * 2 >= files.length) return ` (mostly ${topExtension} files)`;

  return "";
}

function explainUnknownDirectory(
  item: TreeItem,
  contentsAvailable: boolean,
): ItemExplanation {
  if (!contentsAvailable) {
    return unknown(
      `There is not enough information in the folder name "${item.name}" to explain it, and its contents were not loaded because this repository shows only the top level.`,
    );
  }

  const directFiles = item.children.filter((child) => child.kind === "file");

  if (directFiles.length > 0) {
    const categoryCounts = new Map<ContentCategory, number>();
    const categorizedFiles: TreeItem[] = [];

    for (const file of directFiles) {
      const category = contentCategoryForFile(file);
      if (!category) continue;
      categoryCounts.set(category, (categoryCounts.get(category) ?? 0) + 1);
      categorizedFiles.push(file);
    }

    let topCategory: ContentCategory | null = null;
    let topCount = 0;

    for (const [category, count] of categoryCounts) {
      if (count > topCount) {
        topCategory = category;
        topCount = count;
      }
    }

    if (topCategory && topCount * 4 >= directFiles.length * 3) {
      const matchingFiles = categorizedFiles.filter(
        (file) => contentCategoryForFile(file) === topCategory,
      );
      const extent = topCount === directFiles.length ? "all" : "most";
      const clue = extensionClue(matchingFiles);
      const start = `The folder name "${item.name}" is not a standard convention, but ${extent} of its direct files`;

      switch (topCategory) {
        case "tests":
          return guess(`${start} look like tests${clue}. It may hold tests for the project, but this is an educated guess based on its contents.`);
        case "docs":
          return guess(`${start} are documentation-style files${clue}. It may hold documentation or notes, but this is an educated guess based on its contents.`);
        case "styles":
          return guess(`${start} are stylesheet files${clue}. It may hold styles for the project, but this is an educated guess based on its contents.`);
        case "assets":
          return guess(`${start} are image, font, or media assets${clue}. It may hold static assets for the project, but this is an educated guess based on its contents.`);
        case "database":
          return guess(`${start} are SQL files${clue}. It may hold database queries, schema definitions, or migrations, but this is an educated guess based on its contents.`);
        case "config-data":
          return guess(`${start} are configuration or data files${clue}. It may hold settings or sample data, but this is an educated guess based on its contents.`);
        case "source":
          return guess(`${start} are source-code or markup files${clue}. It may hold another part of the project's code, but this is an educated guess based on its contents.`);
      }
    }
  }

  return unknown(
    `There is not enough information in the folder name "${item.name}" or its contents to explain what it is for.`,
  );
}

export interface DirectoryExplanationOptions {
  /**
   * False when the folder's contents were not loaded (for example, top-level
   * folders in the large-repository fallback). Defaults to true.
   */
  contentsAvailable?: boolean;
}

/**
 * Explains a folder from its name and immediate contents. Unknown names are
 * either inferred cautiously from the kinds of files inside or marked as not
 * having enough information.
 */
export function explainDirectory(
  item: TreeItem,
  options: DirectoryExplanationOptions = {},
): ItemExplanation {
  const contentsAvailable = options.contentsAvailable ?? true;
  const lowerName = item.name.toLowerCase();
  const lowerPath = item.path.toLowerCase();

  if (lowerPath === ".github/workflows" || lowerPath.endsWith("/.github/workflows")) {
    return likely(
      "GitHub Actions workflows. YAML files here define automated jobs, such as running tests, building, or deploying when something happens in the repository.",
    );
  }

  if (lowerPath === ".github/issue_template" || lowerPath === ".github/issue-template") {
    return likely(
      "GitHub issue templates. They pre-fill the form shown when someone opens an issue in this repository.",
    );
  }

  if (lowerPath === ".github/actions" || lowerPath.endsWith("/.github/actions")) {
    return likely(
      "Custom GitHub Actions defined in this repository. They can be reused by workflows to perform repeatable automation steps.",
    );
  }

  if (lowerName === "app") {
    const routerMarkers = item.children.filter(
      (child) =>
        child.kind === "file" &&
        /^(page|layout|route|loading|error|not-found|template|default|global-error)\.(tsx?|jsx?|mdx?)$/i.test(
          child.name,
        ),
    );

    if (routerMarkers.length > 0) {
      return likely(
        `A Next.js App Router folder. Folders inside it usually map to URL routes, and files such as page.tsx and layout.tsx define pages and shared layouts. Its contents include App Router files like "${routerMarkers[0].name}".`,
      );
    }

    if (!contentsAvailable) {
      return guess(
        'The name "app" often holds an application\'s main code, but its contents were not loaded, so this is only an educated guess.',
      );
    }

    return guess(
      'The name "app" often holds an application\'s main code, but its contents do not show a clear framework convention, so this is only an educated guess.',
    );
  }

  if (lowerName === "hooks") {
    const hookFiles = item.children.filter(
      (child) => child.kind === "file" && /^use([A-Z0-9._-]|$)/.test(child.name),
    );

    if (hookFiles.length > 0) {
      return likely(
        `Custom hook files. Files starting with "use", such as "${hookFiles[0].name}", usually contain reusable hook logic for React or another hook-based framework.`,
      );
    }

    if (!contentsAvailable) {
      return guess(
        'The folder is named "hooks", which usually holds custom React hooks, but its contents were not loaded. This is an educated guess.',
      );
    }

    return guess(
      'The folder is named "hooks", which usually holds custom React hooks, but its files do not follow the common "use..." naming pattern. This is an educated guess.',
    );
  }

  if (lowerName === "node_modules") {
    return likely(
      "Installed third-party dependencies generated by a package manager. It normally is not edited by hand or committed to Git.",
    );
  }

  if (lowerName === ".next") {
    return likely(
      "Next.js build output and cache files. This folder is generated when the app is built or run and should not be edited by hand.",
    );
  }

  if (lowerName === "dist") {
    return likely(
      "Compiled or bundled output. Files here are usually generated from the source code and are not edited by hand.",
    );
  }

  if (lowerName === "coverage") {
    return likely(
      "Code coverage reports generated by tests. They show which parts of the code were exercised and are not hand-written source.",
    );
  }

  if (lowerName === ".turbo" || lowerName === ".cache") {
    return likely(
      "Tool cache or build output. This folder is normally generated automatically and is not edited by hand.",
    );
  }

  if (lowerName === "build" || lowerName === "out" || lowerName === "target") {
    return guess(
      `The folder name "${item.name}" may indicate generated build output rather than hand-written source, but that is an educated guess. Some projects use this name for other purposes.`,
    );
  }

  if (lowerName === "data") {
    return guess(
      'A folder for data files. Its name does not show whether it holds sample data, seed data, or data the app reads at runtime. This is an educated guess until you look inside.',
    );
  }

  if (lowerName === "models") {
    return guess(
      'The name "models" often refers to data models or database schemas, but in a machine-learning project it could instead hold model files. This is an educated guess until you look inside.',
    );
  }

  const knownRule = FOLDER_RULES[lowerName];
  if (knownRule) {
    return likely(knownRule);
  }

  return explainUnknownDirectory(item, contentsAvailable);
}

/**
 * Shared entry point for explaining any tree item. Keeps files and folders on
 * the same rule engine wherever explanations are displayed.
 */
export function explainTreeItem(
  item: TreeItem,
  options: DirectoryExplanationOptions = {},
): ItemExplanation {
  if (item.kind === "directory") {
    return explainDirectory(item, options);
  }

  return explainFile(item);
}
