/**
 * Real solution architectures, derived from the actual repositories.
 * Each entry is data-driven: adding a new project here automatically adds it
 * to the Architecture Laboratory dropdown.
 */
export const projectArchitectures = [
  {
    id: "kaushix-api",
    title: "Kaushix API Service",
    category: "Multi-Agent Backend",
    stack: ["FastAPI", "Groq", "SSE", "Resend", "Supabase Edge"],
    link: "https://github.com/Eskaykaushik/Kaushix-api-service",
    summary:
      "Shared FastAPI backend for Kaushix Labs and static sites: model-routed agents, optional server-authoritative sessions, tool-calling loops, and SSE streaming.",
    diagram: `flowchart LR
  subgraph Ingress["Ingress"]
    Client["Static Sites / Maya UI"] -->|"POST /api/agent"| API["FastAPI + CORS"]
  end
  subgraph Core["Core Runtime"]
    API --> Router["build_chat_router"]
    Router --> Sessions["In-Memory Session Store (TTL)"]
    Router --> Services["services.py"]
    Services --> Cache[("LRU Cache · 300s")]
    Services -->|"model per endpoint"| Groq["Groq Models"]
    Services -->|"tool_calls loop"| Tools["Tool Calls / Integrations"]
    Router -->|"stream=1"| SSE["SSE Delta Stream"]
  end
  Router -.->|"resilience copy"| Edge["Supabase Edge Function"]`,
    notes: [
      { title: "Model routing as configuration", text: "agents/__init__.py maps each endpoint (assistant, reason, fast, research, coder, teacher, electrosemi) to a dedicated Groq model and system prompt." },
      { title: "Server-authoritative sessions", text: "Opt-in session_id loads conversation + ui_state from a 30-minute TTL, 1000-entry capped in-memory store so follow-ups resolve anaphora without Redis." },
      { title: "Resilience by default", text: "Transient retries with backoff, a 300s LRU cache, streaming <think> stripping, and a Supabase Edge Function fallback for /api/maya." },
    ],
  },
  {
    id: "pyantra",
    title: "Pyantra",
    category: "Agent Workflow Engine",
    stack: ["Python 3.10+", "Typed Graphs", "SQLite", "Zero Dependencies"],
    link: "https://github.com/Eskaykaushik/pyantra",
    summary:
      "Typed, observable workflow graphs for production AI agents — compile-time validation, parallel fan-out with state reducers, retries, checkpoints, and human-in-the-loop pauses.",
    diagram: `flowchart LR
  subgraph Definition["Definition"]
    Spec["Graph + Typed State"] --> Compiler["graph/compiler.py"]
    Compiler -->|"validate"| DAG["DAG of Nodes & Edges"]
  end
  subgraph Execution["Execution"]
    DAG --> Executor["runtime/executor.py"]
    Executor --> Parallel["graph/parallel.py"]
    Parallel --> Reducers["state/reducers.py"]
    Executor --> Reliability["reliability: retry / timeout / circuit breaker"]
  end
  subgraph Durability["Durability & I/O"]
    Executor --> Checkpoint[("checkpoint: memory / SQLite")]
    Checkpoint --> Resume["interrupt / resume"]
    Executor --> Trace["Structured Event Trace"]
    Executor --> Providers["llm / MCP / A2A nodes"]
  end`,
    notes: [
      { title: "Fail at compile time", text: "Malformed graphs and type mismatches are caught before a run starts, instead of failing mid-execution." },
      { title: "Safe concurrency", text: "Parallel nodes run on isolated state copies and merge through per-field Annotated reducers." },
      { title: "Durable runs", text: "Per-node retry/backoff, timeouts, circuit breakers, and SQLite checkpoints let a run pause for a human and resume from the last snapshot." },
    ],
  },
  {
    id: "docnest",
    title: "DocNest",
    category: "Content Platform",
    stack: ["Vanilla JS", "Markdown", "Static Hosting", "No Build Step"],
    link: "https://github.com/Eskaykaushik/DocNest",
    summary:
      "Markdown-first learning platform for AI topics — JSON content indexes, a shared reader pipeline, command-palette search, interactive widgets, and progress tracking.",
    diagram: `flowchart LR
  subgraph Content["Content Layer"]
    Markdown["Markdown Papers & Tutorials"] --> Index[("data/*.json")]
  end
  subgraph Discovery["Discovery"]
    Index --> Search["search.js / Command Palette"]
    Index --> Browse["browse.js / Filters"]
  end
  subgraph Reader["Shared Reader Pipeline"]
    Index --> Controller["content-page.js Controller"]
    Controller --> Renderer["markdown.js Renderer"]
    Controller --> Widgets["Widget Kit"]
    Widgets --> Diagrams["diagram / kg-diagram / code-flow"]
    Widgets --> Quizzes["quiz / worked-example / playground"]
    Controller --> Progress[("progress.js / localStorage")]
    Controller --> API["Kaushix API / Teacher"]
  end`,
    notes: [
      { title: "One reader pipeline", text: "ContentPageController powers tutorials, papers, and future content types with URL resolution, TOC, related items, and reading-progress tracking." },
      { title: "Progressive enhancement", text: "Pure static assets with no build step; optional JS modules register widgets and upgrade plain Markdown into interactive lessons." },
      { title: "Client-side scale", text: "JSON indexes + URL-driven pagination render only one page of cards at a time, while Cmd/Ctrl+K and `/` open instant search." },
    ],
  },
  {
    id: "contractkit",
    title: "ContractKit",
    category: "Document Intelligence",
    stack: ["Python", "PDF + OCR", "Multi-Provider LLMs", "Async"],
    link: "https://github.com/Eskaykaushik/contractKit",
    summary:
      "Provider-agnostic contract intelligence library: PDF/OCR extraction, chunked summarization, typed clause extraction, caching, and exponential-backoff retries.",
    diagram: `flowchart LR
  subgraph Ingest["Ingestion"]
    PDF["Contract PDF"] --> Reader["pdf_reader.py / OCR Fallback"]
    Reader --> Chunker["chunking.py"]
  end
  subgraph Intelligence["Intelligence"]
    Chunker --> Client["ContractClient"]
    Client --> Cache[("cache.py / Memory or Disk")]
    Client --> Registry["llm/registry.py"]
    Registry --> Providers["OpenAI / Claude / Groq / Gemini / Ollama"]
    Providers --> Parser["parser.py / JSON Mode"]
    Parser --> Models["models.py / Clause & Contract"]
  end
  Client --> Summarizer["summarizer.py / Map-Reduce"]`,
    notes: [
      { title: "Provider abstraction", text: "A single client interface switches between OpenAI, Anthropic, Groq, Gemini, Ollama, and any OpenAI-compatible endpoint." },
      { title: "Long-document strategy", text: "Chunked map-reduce summarization handles contracts beyond the context window; OCR fallback handles scanned PDFs." },
      { title: "Typed + resilient", text: "JSON mode parses into Clause and Contract dataclasses, with retries on rate limits and optional response caching." },
    ],
  },
  {
    id: "kalchakra",
    title: "Kalchakra",
    category: "Real-Time 3D Game",
    stack: ["Three.js", "TypeScript", "Vite", "GitHub Pages"],
    link: "https://github.com/Eskaykaushik/kalchakra",
    summary:
      "Three-lane endless runner set in a North Indian village: recycled 3D street segments, procedural textures, era transitions, and a Time Slip slow-motion mechanic.",
    diagram: `flowchart LR
  subgraph World["World Assembly"]
    Village["village.ts Segment Builder"] --> Pool[("26m Recycled Segments")]
  end
  subgraph Gameplay["Gameplay Loop"]
    Input["Keyboard / Touch Swipes"] --> Loop["main.ts Game Loop"]
    Loop --> Runner["Runner State & Animation"]
    Loop --> Spawner["Obstacle & Chakra Spawner"]
    Pool --> Loop
    Loop --> Collision["Lane / Jump / Slide Collision"]
  end
  subgraph Feedback["Feedback & State"]
    Collision --> HUD["Distance · Best · Chakras"]
    HUD --> TimeSlip["Time Slip · 0.45x for 2.8s"]
    Loop --> Eras["Noon / Monsoon / Dusk every 400m"]
  end`,
    notes: [
      { title: "Segment recycling", text: "Fixed 26m street chunks are recycled ahead of the chase camera with merged PBR geometry and procedural canvas textures to keep draw calls low." },
      { title: "Readable obstacles", text: "Three lanes with distinct jump/slide/dodge affordances and contact shadows for fast visual parsing." },
      { title: "Stateful feel", text: "Era transitions shift light, sky, rain, and puddles every 400m; collecting 8 chakras charges the slow-motion Time Slip." },
    ],
  },
  {
    id: "myprofile",
    title: "This Portfolio",
    category: "Composable Frontend",
    stack: ["Static HTML/CSS", "ES Modules", "GitHub API", "Mermaid"],
    link: "https://github.com/Eskaykaushik/myProfile",
    summary:
      "A dependency-free portfolio built as a component registry: declarative data-component mount points, shared primitives, cached API calls, and lazy-loaded diagrams.",
    diagram: `flowchart LR
  subgraph Shell["Declarative Shell"]
    HTML["data-component Mount Points"] --> Registry["js/main.js Registry"]
    Registry --> Primitives["state.js + dom.js"]
  end
  subgraph Features["Features"]
    Registry --> Activity["github-activity.js"]
    Registry --> Lab["architecture-lab.js"]
  end
  subgraph Data["Data & Rendering"]
    Activity --> API["api.js / sessionStorage Cache"]
    API --> GitHub["GitHub REST API"]
    Lab --> Catalog["architectures.js"]
    Lab --> Mermaid["Mermaid ESM / Lazy Import"]
    Primitives --> CSS["css/components.css Tokens"]
  end`,
    notes: [
      { title: "Declarative composition", text: "Any section can opt into a component with data-component plus data-* props; the registry mounts it without touching HTML script tags." },
      { title: "Shared primitives", text: "SectionShell, Card, and StateBlock keep loading, error, and retry UI consistent across every feature." },
      { title: "Lazy + cached", text: "Mermaid loads only when the lab renders; GitHub responses are cached in sessionStorage with timeouts and friendly rate-limit errors." },
    ],
  },
];
