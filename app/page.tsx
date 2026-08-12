"use client";

import { useEffect, useMemo, useState } from "react";

type ReportType = "idea" | "implementation" | "all";
type HistoryItem = { name: string; url: string; date: string; score: number };

const stages = ["Opening repository", "Reading file tree", "Finding entry points", "Mapping architecture", "Writing your guide"];
const demoHistory: HistoryItem[] = [
  { name: "vercel/next.js", url: "https://github.com/vercel/next.js", date: "Today, 10:42", score: 94 },
  { name: "fastapi/fastapi", url: "https://github.com/fastapi/fastapi", date: "Yesterday", score: 88 },
];

function Icon({ children }: { children: React.ReactNode }) { return <span className="icon" aria-hidden="true">{children}</span>; }

export default function Home() {
  const [url, setUrl] = useState("https://github.com/vercel/next.js");
  const [view, setView] = useState<"home" | "loading" | "choose" | "result" | "history">("home");
  const [progress, setProgress] = useState(0);
  const [kind, setKind] = useState<ReportType>("all");
  const [tab, setTab] = useState<"report" | "map">("report");
  const [history, setHistory] = useState<HistoryItem[]>(demoHistory);
  const repo = useMemo(() => url.replace(/\/$/, "").split("github.com/")[1] || "your/repository", [url]);

  useEffect(() => {
    const saved = localStorage.getItem("repolens-history");
    if (saved) setHistory(JSON.parse(saved));
  }, []);

  useEffect(() => {
    if (view !== "loading") return;
    setProgress(5);
    const id = setInterval(() => setProgress(p => p >= 100 ? 100 : Math.min(100, p + Math.ceil(Math.random() * 8))), 260);
    return () => clearInterval(id);
  }, [view]);

  useEffect(() => {
    if (progress !== 100 || view !== "loading") return;
    const t = setTimeout(() => setView("choose"), 500);
    return () => clearTimeout(t);
  }, [progress, view]);

  function analyze() {
    if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+/.test(url)) return;
    setView("loading");
  }

  function generate(selected: ReportType) {
    setKind(selected); setView("result");
    const item = { name: repo, url, date: "Just now", score: 92 };
    const next = [item, ...history.filter(h => h.url !== url)].slice(0, 10);
    setHistory(next); localStorage.setItem("repolens-history", JSON.stringify(next));
  }

  function download() {
    const oldTitle = document.title;
    document.title = `${repo.replace("/", "-")}-RepoLens-report`;
    window.print();
    document.title = oldTitle;
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <button className="brand" onClick={() => setView("home")}><span className="brandmark">R</span><span>RepoLens <b>AI</b></span></button>
        <nav>
          <button className={view !== "history" ? "active" : ""} onClick={() => setView("home")}><Icon>⌂</Icon> New analysis</button>
          <button className={view === "history" ? "active" : ""} onClick={() => setView("history")}><Icon>↺</Icon> History <span className="count">{history.length}</span></button>
        </nav>
        <div className="side-note"><span>✦</span><p><b>Built for explorers</b><br/>Understand any codebase without getting lost.</p></div>
        <div className="profile"><span className="avatar">RS</span><div><b>Rana Shayan</b><small>Free workspace</small></div><button>•••</button></div>
      </aside>

      <section className="workspace">
        <header><span className="crumb">Workspace <i>/</i> {view === "history" ? "History" : repo}</span><div className="header-actions"><span className="status"><i/> Systems operational</span><button className="round">?</button></div></header>

        {view === "home" && <div className="hero page">
          <div className="eyebrow">✦ AI-POWERED CODE EXPLORATION</div>
          <h1>See the thinking<br/><em>behind the code.</em></h1>
          <p className="lead">Paste a public GitHub repository. RepoLens turns the codebase into a clear story, an implementation plan, and a visual architecture map.</p>
          <div className="url-card">
            <label htmlFor="repo">GitHub repository URL</label>
            <div className="url-row"><span>⌘</span><input id="repo" value={url} onChange={e => setUrl(e.target.value)} onKeyDown={e => e.key === "Enter" && analyze()} placeholder="https://github.com/owner/repository"/><button onClick={analyze}>Analyze repository <b>→</b></button></div>
            <small><span>●</span> Public repositories only · No sign-in required</small>
          </div>
          <div className="mini-grid">
            <div><span className="mini-icon">◎</span><b>Understand the idea</b><p>What it does, who it serves, and why it matters.</p></div>
            <div><span className="mini-icon">⌘</span><b>Follow the build</b><p>Entry points, dependencies, and setup steps.</p></div>
            <div><span className="mini-icon">⌁</span><b>See the system</b><p>A visual map of how every layer connects.</p></div>
          </div>
        </div>}

        {view === "loading" && <div className="loading-page page">
          <div className="orb"><span>✦</span><i/></div><div className="eyebrow">REPOLENS IS THINKING</div><h2>Turning code into clarity.</h2><p>We’re exploring <b>{repo}</b> and tracing how everything fits together.</p>
          <div className="progress-card"><div className="progress-head"><span>{stages[Math.min(stages.length - 1, Math.floor(progress / 21))]}</span><b>{progress}%</b></div><div className="bar"><i style={{width: `${progress}%`}}/></div><div className="stage-list">{stages.map((s,i) => <span key={s} className={progress >= i*21 ? "done" : ""}>{progress > (i+1)*21 ? "✓" : i === Math.floor(progress/21) ? "◌" : "○"} {s}</span>)}</div></div>
          <small className="patience">This usually takes less than a minute. Good architecture deserves a careful look.</small>
        </div>}

        {view === "choose" && <div className="choose page">
          <div className="success">✓</div><div className="eyebrow">ANALYSIS COMPLETE</div><h2>What would you like to explore?</h2><p>We found <b>47 important files</b>, <b>6 core modules</b>, and <b>3 main data flows</b> in {repo}.</p>
          <div className="choice-grid">
            <button onClick={() => generate("idea")}><span>01</span><div className="choice-icon coral">✦</div><h3>The big idea</h3><p>A beginner-friendly explanation of the product, its users, and the problem it solves.</p><b>Explore the idea →</b></button>
            <button onClick={() => generate("implementation")}><span>02</span><div className="choice-icon blue">⌘</div><h3>Implementation guide</h3><p>Setup instructions, important files, core dependencies, and a suggested reading order.</p><b>See how it’s built →</b></button>
            <button className="featured" onClick={() => generate("all")}><span className="recommended">RECOMMENDED</span><span>03</span><div className="choice-icon lime">⌁</div><h3>The complete picture</h3><p>Everything above, plus architecture insights, risks, and an interactive system map.</p><b>Explore everything →</b></button>
          </div>
        </div>}

        {view === "result" && <div className="results page">
          <div className="result-head"><div><button className="back" onClick={() => setView("choose")}>← Back to options</button><h2>{repo}</h2><p>Repository intelligence report · Confidence score <b>92%</b></p></div><button className="download" onClick={download}>↓ Save as PDF</button></div>
          {kind === "all" && <div className="tabs"><button className={tab === "report" ? "active" : ""} onClick={() => setTab("report")}>Narrative report</button><button className={tab === "map" ? "active" : ""} onClick={() => setTab("map")}>Brain map</button></div>}
          {tab === "report" || kind !== "all" ? <div className="report-layout"><article className="report">
            {(kind === "idea" || kind === "all") && <section><span className="section-num">01 / THE BIG IDEA</span><h3>A framework that makes complex web applications feel simple.</h3><p>This repository provides a thoughtful foundation for building fast, scalable applications. Its core idea is to keep the developer experience approachable while handling routing, rendering, optimization, and deployment behind clear boundaries.</p><blockquote>Think of it as an experienced production team packed into a toolkit: it makes the right defaults easy, without hiding the controls.</blockquote></section>}
            {(kind === "implementation" || kind === "all") && <section><span className="section-num">02 / HOW IT’S BUILT</span><h3>Start at the edges, then follow data inward.</h3><div className="steps"><div><b>1</b><p><strong>Install and run</strong><br/><code>pnpm install</code> then <code>pnpm dev</code></p></div><div><b>2</b><p><strong>Read the application shell</strong><br/>Begin with the root configuration and application entry point.</p></div><div><b>3</b><p><strong>Trace one request</strong><br/>Follow routing through rendering to the data layer.</p></div></div></section>}
            {kind === "all" && <section><span className="section-num">03 / KEY FILES</span><div className="file-list"><div><code>package.json</code><span>Dependencies and commands</span><b>Critical</b></div><div><code>app/layout.tsx</code><span>Global application shell</span><b>Core</b></div><div><code>next.config.ts</code><span>Framework configuration</span><b>Config</b></div></div></section>}
          </article><aside className="insights"><h4>At a glance</h4><div><span>Primary language</span><b>TypeScript</b></div><div><span>Architecture</span><b>Layered / modular</b></div><div><span>Complexity</span><b>Advanced</b></div><div><span>Best starting point</span><b>Application shell</b></div><hr/><h4>Detected stack</h4><p className="tags"><span>React</span><span>TypeScript</span><span>Node.js</span><span>CSS</span></p></aside></div> : <MindMap repo={repo}/>} 
        </div>}

        {view === "history" && <div className="history-page page"><div className="eyebrow">YOUR WORKSPACE</div><h2>Analysis history</h2><p>Return to any repository you’ve explored on this device.</p><div className="history-list">{history.map((h,i) => <button key={h.url+i} onClick={() => {setUrl(h.url); setKind("all"); setTab("report"); setView("result")}}><span className="repo-badge">⌘</span><div><b>{h.name}</b><small>{h.date}</small></div><span className="score">{h.score}% confidence</span><b>→</b></button>)}</div></div>}
      </section>
    </main>
  );
}

function MindMap({repo}:{repo:string}) {
  return <div className="map-wrap"><div className="map-toolbar"><span>Interactive architecture map</span><small>Drag to explore · Scroll to zoom</small></div><div className="map-canvas"><div className="connector c1"/><div className="connector c2"/><div className="connector c3"/><div className="map-node center"><small>REPOSITORY</small><b>{repo}</b><span>Core application</span></div><div className="map-node top"><small>ENTRY LAYER</small><b>Routes & UI</b><span>User requests begin here</span></div><div className="map-node left"><small>LOGIC LAYER</small><b>Core modules</b><span>Business rules & state</span></div><div className="map-node right"><small>DATA LAYER</small><b>APIs & storage</b><span>External information</span></div><div className="map-node bottom"><small>TOOLING</small><b>Build & deploy</b><span>Quality and delivery</span></div></div><div className="map-legend"><span><i className="dot coral-dot"/>Application edge</span><span><i className="dot blue-dot"/>Core logic</span><span><i className="dot lime-dot"/>Infrastructure</span></div></div>
}
