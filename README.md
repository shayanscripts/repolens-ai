# RepoLens AI

Turn an unfamiliar GitHub repository into a clear explanation, implementation guide, reading order, and architecture map.

RepoLens retrieves live public repository data from GitHub, selects useful source files, and asks an AI model to produce an evidence-grounded onboarding report. It is designed for students, contributors, reviewers, and developers exploring a new codebase.

> RepoLens analyzes public repositories only. AI output should be treated as guidance and verified against the source code.

## Features

- Analyze a public repository from its GitHub URL
- Read its metadata, README, languages, file tree, and selected source files
- Generate a beginner-friendly project explanation
- Suggest installation and run commands from detected configuration files
- Identify important files and top-level modules
- Explain the implementation and execution flow
- Recommend an efficient code-reading order
- Display a repository-specific architecture map
- Highlight evidence-based risks and points to verify
- Save reports as PDF through the browser print dialog
- Keep recent analysis history in local browser storage
- Fall back to factual structural analysis when the AI provider is unavailable

## How it works

```text
GitHub repository URL
        |
        v
Repository metadata + README + file tree
        |
        v
Language, setup, module, test, and key-file detection
        |
        v
Selected source files sent to the configured AI model
        |
        v
Explanation + implementation guide + reading order + architecture map
```

The API key is used only by the server route. It is never sent to the browser or stored in analysis history.

## Technology

- React 19 and TypeScript
- vinext and Vite
- GitHub REST API
- OpenRouter chat-completions API
- Cloudflare-compatible server runtime
- Browser local storage for device-local history

## Requirements

- Node.js 22.13 or newer
- npm
- A free or paid [OpenRouter API key](https://openrouter.ai/keys) for AI-generated reports

The application still provides a structural GitHub report without an AI key.

## Local setup

Clone the repository and install its dependencies:

```bash
git clone https://github.com/YOUR-USERNAME/repolens-ai.git
cd repolens-ai
npm install
```

Create a file named `.env.local` in the project root:

```env
OPENROUTER_API_KEY=your_openrouter_key
OPENROUTER_MODEL=openrouter/free
```

Start the development server:

```bash
npx vinext dev
```

Open the local URL printed in the terminal, usually `http://localhost:3000`.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `OPENROUTER_API_KEY` | For AI output | Secret OpenRouter API key used by the server |
| `OPENROUTER_MODEL` | No | Model ID; defaults to `openrouter/free` |

Copy `.env.example` as a starting point. Never commit `.env.local` or paste an API key into client-side code.

## Available commands

```bash
npm run dev       # Start the development server
npm run build     # Create and validate a production build
npm run lint      # Run static code checks
npm test          # Build and run the included rendering test
```

## Project structure

```text
app/
  api/analyze/route.ts   GitHub retrieval, source selection, and AI analysis
  page.tsx               Dashboard and report experience
  globals.css            Responsive visual design and print styles
  layout.tsx             Application metadata and root layout
public/                  Static assets
.env.example             Safe environment-variable template
```

## AI reliability

The default `openrouter/free` model router is useful for testing but may be slow, rate-limited, or return inconsistent formatting. RepoLens applies timeouts, output validation, and limited JSON repair. When AI generation fails, the interface displays a diagnostic and retains the structural report.

For a public or production deployment, configure a specific reliable model and apply appropriate rate limiting and usage controls.

## Current limitations

- Public GitHub repositories only
- Subject to unauthenticated GitHub API rate limits
- Large repositories are sampled instead of sending every file to the model
- Architecture maps represent selected modules rather than a complete static call graph
- Browser history is device-local and is not synchronized between devices
- AI explanations may still contain mistakes and must be checked against cited files

## Roadmap

- GitHub authentication and higher API limits
- Private-repository support with explicit user authorization
- File and line citations inside every AI claim
- Branch and commit comparison
- Interactive dependency and import graphs
- Streaming analysis progress
- Persistent accounts and synchronized report history
- Evaluation suite for factuality and repository-grounding

## Security

- Keep API keys in `.env.local` during local development.
- Do not expose secrets through variables prefixed with `NEXT_PUBLIC_`.
- Restrict spending and request limits through the AI provider dashboard.
- Rotate a key immediately if it is accidentally committed or shared.
- Review AI-generated commands before running them.

## Contributing

Issues and pull requests are welcome. For significant changes, open an issue first to explain the proposed behavior and how it will be tested.

## License

No open-source license has been added yet. Until a license is selected, the source remains available for viewing but is not automatically licensed for reuse or redistribution.
