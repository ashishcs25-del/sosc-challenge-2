# Codebase Navigator

**A beginner-friendly tool that helps developers understand the structure of public GitHub repositories.**

## Problem Statement

When beginners explore an unfamiliar GitHub repository, they often struggle to understand its folder structure and identify the purpose of individual files. Repository structures can be confusing, especially when projects contain many folders, configuration files, and unfamiliar file types.

Codebase Navigator addresses this problem by providing a simple interface that explains repository structures and gives users a starting point for understanding unfamiliar codebases.

## Features

- **GitHub Repository Input:** Enter a public GitHub repository URL to explore its structure.
- **Repository Overview:** Displays repository information, including its description, default branch, language, stars, and other relevant metadata.
- **README Summary:** Extracts the introductory content from the repository's README to provide context about the project.
- **Interactive File Tree:** Displays folders and files in a collapsible hierarchical structure.
- **File and Folder Explanations:** Provides explanations based on names, file extensions, paths, and surrounding repository structure.
- **Confidence Labels:** Uses labels such as *Likely*, *Educated Guess*, and *Not Enough Info* to communicate how certain an explanation is.
- **Interactive Details Panel:** Select a file or folder to view its explanation, type, full path, and other relevant information.
- **Hover and Keyboard Support:** Explanations can be explored through hover, focus, and keyboard interaction.
- **Search and Navigation:** Helps users find relevant files and navigate repository structures.
- **Error Handling:** Provides feedback for invalid URLs, unavailable repositories, and GitHub API errors.
- **Large Repository Handling:** Uses a simplified top-level view when a repository's file tree is too large or GitHub returns a truncated tree.

## Technology Stack

| Technology | Purpose |
|---|---|
| Next.js | Application framework |
| React | User interface |
| TypeScript | Type safety |
| Tailwind CSS | Styling and responsive design |
| GitHub REST API | Repository information and file structure |
| Node.js | Runtime environment |

## How It Works

1. The user enters a public GitHub repository URL.
2. The application validates the URL and identifies the repository owner and name.
3. It retrieves repository metadata and the default branch using the GitHub REST API.
4. It fetches the repository's file tree and README content.
5. The repository structure is organised into a hierarchical tree.
6. A rule-based explanation system analyses file names, extensions, paths, and nearby files to generate explanations.
7. Users can explore the tree, select files or folders, and view their explanations and confidence levels.

## Explanation System

Codebase Navigator currently uses a **rule-based explanation system** rather than generating explanations using an AI model inside the application.

The system uses information such as:

- File and folder names.
- File extensions.
- Directory paths.
- Nearby files and folders.
- Common project conventions.

The explanations are accompanied by confidence labels to make uncertainty clear. These explanations are intended to guide beginners and should not be treated as guaranteed descriptions of a file's actual implementation.

The README content is used to provide an introductory project summary. Individual source-code files are not currently analysed.

## Getting Started

### Prerequisites

- Node.js (22.18 or later)
- npm
- Internet connection

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/ashishcs25-del/sosc-challenge-2.git
   ```

2. Navigate to the project directory:

   ```bash
   cd sosc-challenge-2
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

### Optional GitHub Token

The application can use an optional GitHub personal access token to increase the available GitHub API rate limit.

Create a `.env.local` file in the project root:

```env
GITHUB_TOKEN=your_github_token
```

The token is used on the server side and should never be exposed through client-side environment variables. Do not commit `.env.local` or share your token.

## Running Checks

The following commands can be used to verify the project:

```bash
npm run lint
npx tsc --noEmit
npm test
npm run build
```

## Current Limitations

- Only public GitHub repositories are supported.
- The application uses the repository's default branch.
- Individual source-code contents are not currently analysed.
- Explanations are generated using predefined rules and may not always accurately represent a file's purpose.
- Large repositories may display only their top-level structure.
- Folder contents are not loaded lazily.
- GitHub API rate limits may affect repository requests.

## Future Improvements

- Analyse individual source files to provide more accurate explanations.
- Support private repositories through secure authentication.
- Add branch selection and lazy folder loading.
- Improve explanations using open-source AI models.
- Provide deeper code navigation and dependency insights.

## Project Information

**Project Name:** Codebase Navigator

**Repository:** [sosc-challenge-2](https://github.com/ashishcs25-del/sosc-challenge-2)

**Challenge:** SOSC Recruitment Round 2 – Challenge 2: Build with Open Source AI

This project was developed with assistance from an open-source AI model through an AI coding tool. The application itself uses a deterministic, rule-based explanation system and does not require an AI API to run.