/**
 * ESKAY Knowledge Atlas — pure data.
 * Concepts are drafted strictly from the declared knowledge domains.
 * Project links/descriptions are omitted where not yet provided.
 */

export const domains = [
  { id: "ai-systems", label: "AI Systems", code: "AI" },
  { id: "system-design", label: "System Design", code: "SYS" },
  { id: "ai-security", label: "AI Security", code: "SEC" },
  { id: "knowledge-engineering", label: "Knowledge Engineering", code: "KG" },
  { id: "research", label: "Research", code: "RES" },
  { id: "software-engineering", label: "Software Engineering", code: "SWE" },
];

export const maturities = ["Studied", "Explored", "Implemented", "Researched"];

/** @type {Array<{id:string,label:string,domain:string,maturity:string,description:string}>} */
export const conceptNodes = [
  // AI Systems
  { id: "llms", label: "LLMs", domain: "ai-systems", maturity: "Implemented", description: "Large language models used as reasoning, generation, and tool-calling components." },
  { id: "rag", label: "RAG", domain: "ai-systems", maturity: "Implemented", description: "Retrieval-Augmented Generation: grounding model output in external knowledge fetched at query time." },
  { id: "agents", label: "Agents", domain: "ai-systems", maturity: "Implemented", description: "Systems that plan, call tools, and act across multiple steps to complete a task." },
  { id: "mcp", label: "MCP", domain: "ai-systems", maturity: "Explored", description: "Model Context Protocol: a standard interface between models and external tools or data sources." },
  { id: "evaluation", label: "Evaluation", domain: "ai-systems", maturity: "Explored", description: "Measuring quality, reliability, and regressions in model and agent behavior." },
  { id: "retrieval-pipelines", label: "Retrieval Pipelines", domain: "ai-systems", maturity: "Implemented", description: "Indexing, chunking, embedding, and ranking stages that supply context to generative systems." },
  { id: "agentic-workflows", label: "Agentic Workflows", domain: "ai-systems", maturity: "Implemented", description: "Structured multi-step flows that coordinate models, tools, state, and human checkpoints." },
  { id: "tool-calling", label: "Tool Calling", domain: "ai-systems", maturity: "Implemented", description: "Binding model outputs to typed, executable functions and external services." },

  // System Design
  { id: "distributed-systems", label: "Distributed Systems", domain: "system-design", maturity: "Studied", description: "Design principles for systems whose components run and coordinate across multiple machines." },
  { id: "apis", label: "APIs", domain: "system-design", maturity: "Implemented", description: "Contract-first interfaces, request routing, and streaming endpoints between services and clients." },
  { id: "databases", label: "Databases", domain: "system-design", maturity: "Implemented", description: "Persistence models, storage trade-offs, and query patterns for application state." },
  { id: "scalability", label: "Scalability", domain: "system-design", maturity: "Explored", description: "Keeping latency and throughput stable as traffic, data, and compute demands grow." },
  { id: "fault-tolerance", label: "Fault Tolerance", domain: "system-design", maturity: "Implemented", description: "Designing for graceful degradation and recovery when dependencies fail." },
  { id: "caching", label: "Caching", domain: "system-design", maturity: "Implemented", description: "Temporary storage of expensive results to reduce latency and upstream load." },
  { id: "streaming-sse", label: "Streaming (SSE)", domain: "system-design", maturity: "Implemented", description: "Server-Sent Events for incremental, one-way delivery of generated output to clients." },
  { id: "resilience-patterns", label: "Resilience Patterns", domain: "system-design", maturity: "Implemented", description: "Retries with backoff, timeouts, circuit breakers, and fallbacks." },

  // AI Security
  { id: "prompt-injection", label: "Prompt Injection", domain: "ai-security", maturity: "Studied", description: "Attacks that embed instructions in untrusted content to subvert model behavior." },
  { id: "iam", label: "IAM", domain: "ai-security", maturity: "Studied", description: "Identity and access management: controlling who or what can reach which resources." },
  { id: "privacy", label: "Privacy", domain: "ai-security", maturity: "Studied", description: "Protecting sensitive data across collection, model context, storage, and output." },
  { id: "guardrails", label: "Guardrails", domain: "ai-security", maturity: "Explored", description: "Validation, filtering, and policy checks that constrain model and agent behavior." },

  // Knowledge Engineering
  { id: "ontologies", label: "Ontologies", domain: "knowledge-engineering", maturity: "Studied", description: "Explicit specifications of concepts, properties, and relationships in a domain." },
  { id: "rdf", label: "RDF", domain: "knowledge-engineering", maturity: "Studied", description: "Resource Description Framework: subject–predicate–object statements for linked data." },
  { id: "neo4j", label: "Neo4j", domain: "knowledge-engineering", maturity: "Explored", description: "Graph database for storing and querying connected entities and relationships." },
  { id: "knowledge-graphs", label: "Knowledge Graphs", domain: "knowledge-engineering", maturity: "Explored", description: "Structured graphs of entities and relations used to organize and reason over knowledge." },
  { id: "graph-modeling", label: "Graph Modeling", domain: "knowledge-engineering", maturity: "Explored", description: "Choosing entities, edges, and schemas so graph structure reflects real relationships." },

  // Research
  { id: "generative-ai", label: "Generative AI", domain: "research", maturity: "Researched", description: "Models that synthesize new text, images, or other media from learned distributions." },
  { id: "computer-vision", label: "Computer Vision", domain: "research", maturity: "Researched", description: "Methods for interpreting, transforming, and generating visual data." },
  { id: "multimodal-ai", label: "Multimodal AI", domain: "research", maturity: "Studied", description: "Systems that reason across more than one modality, such as text and images." },
  { id: "image-to-image-translation", label: "Image-to-Image Translation", domain: "research", maturity: "Researched", description: "Learning a mapping from one image domain to another while preserving structure." },
  { id: "deep-learning", label: "Deep Learning", domain: "research", maturity: "Researched", description: "Neural network architectures trained end-to-end for representation learning and prediction." },

  // Software Engineering
  { id: "python", label: "Python", domain: "software-engineering", maturity: "Implemented", description: "Primary language for research, libraries, and backend services." },
  { id: "typescript", label: "TypeScript", domain: "software-engineering", maturity: "Implemented", description: "Typed superset of JavaScript for browser and application code." },
  { id: "cloud", label: "Cloud", domain: "software-engineering", maturity: "Implemented", description: "Deploying and operating services on managed cloud and edge platforms." },
  { id: "testing", label: "Testing", domain: "software-engineering", maturity: "Implemented", description: "Automated checks that verify behavior, interfaces, and regressions." },
  { id: "ci-cd", label: "CI/CD", domain: "software-engineering", maturity: "Implemented", description: "Continuous integration and delivery pipelines for building, testing, and shipping changes." },
  { id: "developer-tooling", label: "Developer Tooling", domain: "software-engineering", maturity: "Implemented", description: "Libraries, CLIs, and interfaces that reduce friction for other builders." },
];

/** @type {Array<{id:string,label:string,description?:string,link?:string}>} */
export const projectNodes = [
  {
    id: "project-pyantra",
    label: "Pyantra",
    description: "Typed, observable, reliable Python workflows for AI agents.",
    link: "https://pypi.org/project/pyantra/",
  },
  {
    id: "project-rgb-to-infrared",
    label: "RGB-to-Infrared Research",
    description: "Deep learning model for generating thermal infrared images from RGB inputs using an encoder–decoder architecture.",
    link: "https://www.kaggle.com/code/eskaykaushik/rgbtoinfragen",
  },
  { id: "project-kpmg-sar", label: "KPMG SAR Automation" },
  { id: "project-policy-kg", label: "Policy Impact Knowledge Graph" },
  { id: "project-ai-reporting", label: "AI Reporting System" },
];

/** @type {Array<{from:string,to:string,relation:string}>} */
export const knowledgeEdges = [
  { from: "llms", to: "generative-ai", relation: "foundation" },
  { from: "llms", to: "agents", relation: "powers" },
  { from: "retrieval-pipelines", to: "rag", relation: "supplies" },
  { from: "knowledge-graphs", to: "rag", relation: "grounds" },
  { from: "agents", to: "tool-calling", relation: "uses" },
  { from: "agents", to: "mcp", relation: "connects via" },
  { from: "agents", to: "agentic-workflows", relation: "composed into" },
  { from: "evaluation", to: "agents", relation: "measures" },
  { from: "guardrails", to: "agents", relation: "constrains" },
  { from: "prompt-injection", to: "guardrails", relation: "motivates" },
  { from: "iam", to: "privacy", relation: "supports" },
  { from: "guardrails", to: "privacy", relation: "protects" },
  { from: "ontologies", to: "rdf", relation: "expressed as" },
  { from: "rdf", to: "knowledge-graphs", relation: "represents" },
  { from: "neo4j", to: "knowledge-graphs", relation: "stores" },
  { from: "graph-modeling", to: "knowledge-graphs", relation: "shapes" },
  { from: "deep-learning", to: "generative-ai", relation: "underpins" },
  { from: "deep-learning", to: "computer-vision", relation: "underpins" },
  { from: "computer-vision", to: "image-to-image-translation", relation: "includes" },
  { from: "computer-vision", to: "multimodal-ai", relation: "contributes to" },
  { from: "llms", to: "multimodal-ai", relation: "contributes to" },
  { from: "resilience-patterns", to: "fault-tolerance", relation: "implements" },
  { from: "caching", to: "scalability", relation: "improves" },
  { from: "apis", to: "streaming-sse", relation: "delivers" },
  { from: "apis", to: "distributed-systems", relation: "exposes" },
  { from: "databases", to: "distributed-systems", relation: "supports" },
  { from: "python", to: "deep-learning", relation: "used in" },
  { from: "python", to: "agents", relation: "used in" },
  { from: "typescript", to: "apis", relation: "used in" },
  { from: "testing", to: "ci-cd", relation: "runs in" },
  { from: "cloud", to: "scalability", relation: "enables" },
  { from: "developer-tooling", to: "ci-cd", relation: "includes" },
  { from: "tool-calling", to: "apis", relation: "invokes" },
  { from: "prompt-injection", to: "llms", relation: "targets" },
];

export const guidedPaths = [
  { id: "llm-engineer", label: "LLM Engineer", steps: ["llms", "retrieval-pipelines", "rag", "agents", "mcp", "evaluation"] },
  { id: "knowledge-graphs", label: "Knowledge Graphs", steps: ["ontologies", "rdf", "graph-modeling", "neo4j", "knowledge-graphs", "rag"] },
  { id: "ai-security", label: "AI Security", steps: ["llms", "prompt-injection", "guardrails", "iam", "privacy"] },
  { id: "production-systems", label: "Production Systems", steps: ["python", "testing", "ci-cd", "apis", "distributed-systems", "fault-tolerance", "resilience-patterns"] },
];

// Concept → project links (only where the connection is real and non-invented)
export const projectLinks = [
  { from: "agents", to: "project-pyantra", relation: "applied in" },
  { from: "agentic-workflows", to: "project-pyantra", relation: "applied in" },
  { from: "python", to: "project-pyantra", relation: "applied in" },
  { from: "resilience-patterns", to: "project-pyantra", relation: "applied in" },
  { from: "computer-vision", to: "project-rgb-to-infrared", relation: "applied in" },
  { from: "image-to-image-translation", to: "project-rgb-to-infrared", relation: "applied in" },
  { from: "deep-learning", to: "project-rgb-to-infrared", relation: "applied in" },
  { from: "python", to: "project-rgb-to-infrared", relation: "applied in" },
  { from: "ontologies", to: "project-policy-kg", relation: "applied in" },
  { from: "knowledge-graphs", to: "project-policy-kg", relation: "applied in" },
  { from: "graph-modeling", to: "project-policy-kg", relation: "applied in" },
];
