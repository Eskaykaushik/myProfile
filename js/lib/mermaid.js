const MERMAID_URL = "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs";
let mermaidPromise;

let colorCtx = null;

function token(name, fallback) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

function toHex(value, fallback) {
  if (!value) return fallback;
  if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value)) return value;
  try {
    if (!colorCtx) {
      const canvas = document.createElement("canvas");
      canvas.width = 1;
      canvas.height = 1;
      colorCtx = canvas.getContext("2d", { willReadFrequently: true });
    }
    if (!colorCtx) return fallback;
    colorCtx.clearRect(0, 0, 1, 1);
    colorCtx.fillStyle = "#000000";
    colorCtx.fillStyle = value;
    colorCtx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = colorCtx.getImageData(0, 0, 1, 1).data;
    if (a === 0 && !/transparent/i.test(value)) return fallback;
    const hex = `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
    return a < 255 ? `${hex}${Math.round(a).toString(16).padStart(2, "0")}` : hex;
  } catch {
    return fallback;
  }
}

export function mermaidConfig() {
  const light = document.documentElement.classList.contains("light");
  const bg = toHex(token("--bg"), light ? "#f8fafc" : "#09090b");
  const surface = toHex(token("--card-bg"), light ? "#ffffff" : "#141417");
  const text = toHex(token("--text"), light ? "#18181b" : "#f4f4f5");
  const border = toHex(token("--border"), light ? "#e4e4e7" : "#27272a");
  const accent = toHex(token("--accent"), "#10b981");

  return {
    startOnLoad: false,
    theme: "base",
    securityLevel: "strict",
    fontFamily: "Inter, sans-serif",
    flowchart: {
      curve: "basis",
      nodeSpacing: 42,
      rankSpacing: 64,
      padding: 20,
      useMaxWidth: true,
      htmlLabels: true,
      subGraphTitleMargin: { top: 12, bottom: 10 },
    },
    themeVariables: {
      background: bg,
      primaryColor: surface,
      primaryTextColor: text,
      primaryBorderColor: border,
      secondaryColor: surface,
      tertiaryColor: bg,
      lineColor: accent,
      textColor: text,
      mainBkg: surface,
      clusterBkg: bg,
      clusterBorder: border,
      edgeLabelBackground: bg,
      labelTextColor: text,
      nodeBorder: border,
      nodeTextColor: text,
      fontSize: "14px",
    },
    themeCSS: `
      .node rect, .node .label-container, .node polygon {
        fill: var(--card-bg) !important;
        stroke: var(--border) !important;
        stroke-width: 1.6px !important;
        rx: 9px;
        ry: 9px;
        transition: stroke 0.2s ease, fill 0.2s ease, opacity 0.2s ease;
      }
      .node .label, .node text, .nodeLabel {
        color: var(--text) !important;
        fill: var(--text) !important;
        font-weight: 500;
      }
      .node { cursor: pointer; }
      .node:hover rect, .node:hover .label-container {
        stroke: var(--accent) !important;
      }
      .node:focus { outline: none; }
      .node:focus-visible rect,
      .node:focus-visible .label-container {
        stroke: var(--accent) !important;
        filter: drop-shadow(0 0 8px oklch(0.72 var(--ss-accent-chroma) var(--ss-accent-hue) / 0.5));
      }
      path.flowchart-link, path.edge-path {
        stroke: var(--accent) !important;
        stroke-width: 1.5px !important;
        stroke-opacity: 0.5;
        stroke-linecap: round;
        transition: opacity 0.2s ease, stroke-width 0.2s ease, stroke-opacity 0.2s ease;
      }
      marker path { fill: var(--accent) !important; stroke: var(--accent) !important; }
      .edgeLabel, .edgeLabel p, .edgeLabel span {
        background-color: var(--bg) !important;
        color: var(--text) !important;
        font-family: "JetBrains Mono", monospace !important;
        font-size: 11px !important;
      }
      g.cluster rect {
        rx: 10px;
        ry: 10px;
        stroke-dasharray: 5 4;
        stroke-width: 1px !important;
        stroke: var(--border) !important;
        fill: var(--card-bg) !important;
        fill-opacity: 0.35;
        transition: opacity 0.2s ease;
      }
      .cluster-label .nodeLabel, .cluster-label text {
        font-family: "JetBrains Mono", monospace !important;
        font-size: 10px !important;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        fill: var(--muted) !important;
        color: var(--muted) !important;
        font-weight: 600;
      }
      svg.is-tracing g.node,
      svg.is-tracing g.cluster,
      svg.is-tracing path.flowchart-link,
      svg.is-tracing g.edgeLabel {
        opacity: 0.2;
      }
      svg.is-tracing g.node.is-lit,
      svg.is-tracing g.cluster.is-lit,
      svg.is-tracing path.flowchart-link.is-lit,
      svg.is-tracing g.edgeLabel.is-lit {
        opacity: 1;
      }
      svg.is-tracing path.flowchart-link.is-lit {
        stroke-width: 2.6px !important;
        stroke-opacity: 1;
        stroke-dasharray: 7 5;
        filter: url(#diagram-path-glow);
        animation: diagram-flow 0.9s linear infinite;
      }
      @keyframes diagram-flow {
        to { stroke-dashoffset: -24; }
      }
      svg.is-tracing g.edgeLabel.is-lit span,
      svg.is-tracing g.edgeLabel.is-lit p {
        color: var(--accent) !important;
      }
      svg.is-tracing g.node.is-self rect,
      svg.is-tracing g.node.is-self .label-container {
        fill: oklch(0.72 var(--ss-accent-chroma) var(--ss-accent-hue) / 0.14) !important;
        stroke: var(--accent) !important;
        stroke-width: 2.2px !important;
        filter: url(#diagram-path-glow);
      }
      svg.is-tracing g.node.is-lit:not(.is-self) rect,
      svg.is-tracing g.node.is-lit:not(.is-self) .label-container {
        stroke: var(--accent) !important;
        stroke-opacity: 0.8;
      }
      svg.is-tracing g.node.is-self .nodeLabel {
        fill: var(--accent) !important;
      }
      @media (prefers-reduced-motion: reduce) {
        .node rect, .node .label-container, path.flowchart-link,
        g.cluster rect, svg.is-tracing g.node, svg.is-tracing g.cluster,
        svg.is-tracing path.flowchart-link, svg.is-tracing g.edgeLabel {
          transition: none;
        }
        svg.is-tracing path.flowchart-link.is-lit { animation: none; stroke-dasharray: none; }
      }
    `,
  };
}

export function getMermaid() {
  if (!mermaidPromise) {
    mermaidPromise = import(/* @vite-ignore */ MERMAID_URL).then((mod) => {
      mod.default.initialize(mermaidConfig());
      return mod.default;
    });
  }
  return mermaidPromise;
}

export function refreshMermaidTheme() {
  mermaidPromise = getMermaid().then((mermaid) => {
    mermaid.initialize(mermaidConfig());
    return mermaid;
  });
  return mermaidPromise;
}
