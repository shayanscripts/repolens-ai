type TreeItem = { path: string; type: "blob" | "tree"; size?: number };

const importantNames = [
  "README.md", "README.rst", "pyproject.toml", "setup.py", "requirements.txt",
  "package.json", "Cargo.toml", "go.mod", "Dockerfile", "docker-compose.yml",
  "main.py", "app.py", "src/index.ts", "src/index.js", "LICENSE",
];

function purposeOf(path: string) {
  const name = path.toLowerCase();
  if (name.includes("readme")) return "Project overview and usage documentation";
  if (name.endsWith("pyproject.toml") || name.endsWith("setup.py")) return "Python package configuration and dependencies";
  if (name.endsWith("requirements.txt")) return "Python runtime dependencies";
  if (name.endsWith("package.json")) return "JavaScript dependencies and commands";
  if (name.includes("test")) return "Automated tests and expected behavior";
  if (name.includes("docker")) return "Containerized development or deployment";
  if (/main\.(py|ts|js|go|rs)$/.test(name) || /index\.(ts|js)$/.test(name)) return "Likely application entry point";
  if (name.endsWith(".ipynb")) return "Interactive experiment or demonstration notebook";
  if (name.includes("license")) return "Project license and reuse terms";
  return "Core source or project configuration";
}

function setupFor(files: string[]) {
  if (files.includes("pyproject.toml")) return { install: "python -m pip install -e .", run: "Check README.md or examples/ for the first runnable command" };
  if (files.includes("requirements.txt")) return { install: "python -m pip install -r requirements.txt", run: files.includes("main.py") ? "python main.py" : "Check README.md for the entry command" };
  if (files.includes("package.json")) return { install: "npm install", run: "npm run dev (or check package.json scripts)" };
  if (files.includes("Cargo.toml")) return { install: "cargo build", run: "cargo run" };
  if (files.includes("go.mod")) return { install: "go mod download", run: "go run ." };
  return { install: "Follow the dependency instructions in README.md", run: "Follow the usage example in README.md" };
}

async function aiExplain(context: Record<string, unknown>) {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return { ai: null, error: "OPENROUTER_API_KEY is not loaded" };
  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      signal: AbortSignal.timeout(110000),
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}`, "HTTP-Referer": "http://localhost:3000", "X-Title": "RepoLens AI" },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || "openrouter/free",
        temperature: 0.1,
        max_tokens: 2400,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: `You are a precise senior software architect creating an actionable codebase onboarding report. Use only supplied evidence; never invent files, commands, behavior, or architecture. Discuss concrete class/function/module names when present. Return JSON only with this exact shape:
{"title":"specific purpose","summary":"120-180 word explanation","implementation":"160-240 word walkthrough naming real files","dataFlow":["4-7 concrete steps"],"architecture":[{"name":"real module/file","role":"specific responsibility"}],"keyInsights":["3-5 observations"],"risks":["2-4 limitations"],"readingOrder":[{"path":"real path","reason":"why read it"}]}` },
          { role: "user", content: JSON.stringify(context) },
        ],
      }),
    });
    if (!response.ok) return { ai: null, error: `OpenRouter returned ${response.status}: ${(await response.text()).slice(0, 240)}` };
    const data = await response.json() as { choices?: { message?: { content?: string } }[] };
    const content = data.choices?.[0]?.message?.content;
    if (!content) return { ai: null, error: "The model returned no content" };
    const match = content.match(/\{[\s\S]*\}/);
    if (!match) return { ai: null, error: "The model did not return valid JSON" };
    const repaired = match[0]
      .replace(/,\s*\.\.\.\s*(?=[,}\]])/g, "")
      .replace(/([\[,])\s*\.\.\.\s*,?/g, "$1")
      .replace(/,\s*([}\]])/g, "$1")
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, " ");
    const parsed = JSON.parse(repaired) as Record<string, unknown>;
    parsed.title = typeof parsed.title === "string" ? parsed.title : "Repository analysis";
    parsed.summary = typeof parsed.summary === "string" ? parsed.summary : "No AI summary was returned.";
    parsed.implementation = typeof parsed.implementation === "string" ? parsed.implementation : "Review the detected setup and important files below.";
    for (const field of ["dataFlow", "architecture", "keyInsights", "risks", "readingOrder"]) {
      if (!Array.isArray(parsed[field])) parsed[field] = [];
    }
    return { ai: parsed, error: null };
  } catch (error) { return { ai: null, error: error instanceof Error ? error.message : "Unknown AI error" }; }
}

async function fetchSourceFiles(owner: string, name: string, branch: string, tree: TreeItem[]) {
  const codePattern = /\.(py|ts|tsx|js|jsx|go|rs|java|cs|cpp|c|rb|php)$/i;
  const candidates = tree.filter(x => x.type === "blob" && (x.size || 0) < 50000 && codePattern.test(x.path))
    .sort((a,b) => {
      const rank = (p:string) => /(^|\/)(main|index|app|core|guard|server|cli)\./i.test(p) ? 0 : p.split("/").length;
      return rank(a.path) - rank(b.path) || (a.size || 0) - (b.size || 0);
    }).slice(0, 6);
  const results = await Promise.all(candidates.map(async file => {
    try {
      const response = await fetch(`https://raw.githubusercontent.com/${owner}/${name}/${branch}/${file.path}`, { signal: AbortSignal.timeout(8000) });
      return response.ok ? { path: file.path, content: (await response.text()).slice(0, 6000) } : null;
    } catch { return null; }
  }));
  return results.filter(Boolean);
}

export async function GET(request: Request) {
  const input = new URL(request.url).searchParams.get("url") || "";
  const match = input.match(/^https?:\/\/(?:www\.)?github\.com\/([^/]+)\/([^/#?]+)/i);
  if (!match) return Response.json({ error: "Enter a valid public GitHub repository URL." }, { status: 400 });
  const owner = match[1]; const name = match[2].replace(/\.git$/, "");
  const headers = { Accept: "application/vnd.github+json", "User-Agent": "RepoLens-AI" };
  const repoRes = await fetch(`https://api.github.com/repos/${owner}/${name}`, { headers });
  if (!repoRes.ok) return Response.json({ error: repoRes.status === 404 ? "Repository not found or it is private." : "GitHub could not be reached. Try again shortly." }, { status: repoRes.status });
  const meta = await repoRes.json() as Record<string, any>;
  const [treeRes, readmeRes, langRes] = await Promise.all([
    fetch(`https://api.github.com/repos/${owner}/${name}/git/trees/${meta.default_branch}?recursive=1`, { headers }),
    fetch(`https://api.github.com/repos/${owner}/${name}/readme`, { headers }),
    fetch(`https://api.github.com/repos/${owner}/${name}/languages`, { headers }),
  ]);
  const treeData = treeRes.ok ? await treeRes.json() as { tree?: TreeItem[] } : {};
  const tree = (treeData.tree || []).filter(x => x.type === "blob");
  const paths = tree.map(x => x.path);
  let readme = "";
  if (readmeRes.ok) {
    const data = await readmeRes.json() as { content?: string };
    if (data.content) readme = decodeURIComponent(escape(atob(data.content.replace(/\n/g, ""))));
  }
  const languages = langRes.ok ? Object.keys(await langRes.json() as Record<string, number>) : [meta.language].filter(Boolean);
  const headings = readme.split("\n").filter(l => /^#{1,3}\s/.test(l)).slice(0, 8).map(l => l.replace(/^#+\s*/, ""));
  const firstParagraph = readme.split(/\n\s*\n/).map(p => p.replace(/[#>*_`\[\]]/g, "").replace(/\([^)]*\)/g, "").trim()).find(p => p.length > 60 && !p.includes("badge")) || meta.description || `${name} is a ${meta.language || "software"} repository.`;
  const ranked = tree.filter(x => importantNames.some(n => x.path === n || x.path.endsWith(`/${n}`)))
    .sort((a,b) => importantNames.findIndex(n => a.path.endsWith(n)) - importantNames.findIndex(n => b.path.endsWith(n))).slice(0, 8);
  const roots = [...new Set(paths.filter(p => p.includes("/")).map(p => p.split("/")[0]).filter(p => !p.startsWith(".") && !["node_modules","dist","build","vendor"].includes(p)))].slice(0, 6);
  const setup = setupFor(paths);
  const tests = paths.filter(p => /(^|\/)(tests?|__tests__)(\/|$)|test_[^/]+\.(py|js|ts)$/.test(p)).length;
  const notebooks = paths.filter(p => p.endsWith(".ipynb")).length;
  const score = Math.min(97, 65 + (readme ? 10 : 0) + (ranked.length > 3 ? 8 : 0) + (tests ? 8 : 0) + (languages.length ? 5 : 0));
  const sourceFiles = await fetchSourceFiles(owner, name, meta.default_branch, tree);
  const evidence = {
    repository: `${owner}/${name}`, description: meta.description, primaryLanguage: meta.language,
    languages, readme: readme.slice(0, 6000), files: paths.slice(0, 300), modules: roots,
    importantFiles: ranked.map(f => ({ path: f.path, purpose: purposeOf(f.path) })), setup, tests, sourceFiles,
  };
  const aiResult = await aiExplain(evidence);
  const ai = aiResult.ai;
  return Response.json({
    repo: `${owner}/${name}`, description: ai?.title || meta.description || firstParagraph.slice(0, 240), summary: ai?.summary || firstParagraph.slice(0, 700),
    language: meta.language || languages[0] || "Unknown", languages: languages.slice(0, 6), stars: meta.stargazers_count,
    license: meta.license?.spdx_id || "Not detected", updated: meta.updated_at, files: tree.length, tests, notebooks,
    modules: roots, headings, setup, score, aiEnabled: Boolean(ai), ai, aiError: aiResult.error,
    important: ranked.map(f => ({ path: f.path, purpose: purposeOf(f.path) })),
  });
}
