import { el } from "../lib/dom.js";
import { SectionShell } from "./state.js";
import { layoutAtlas } from "../lib/graph.js";
import {
  domains,
  maturities,
  conceptNodes,
  projectNodes,
  knowledgeEdges,
  projectLinks,
  guidedPaths,
} from "../data/knowledge.js";

const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(tag, props = {}, ...children) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(props)) {
    if (value == null || value === false) continue;
    if (key === "className") node.setAttribute("class", value);
    else if (key === "text") node.textContent = value;
    else node.setAttribute(key, value);
  }
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return node;
}

export function KnowledgeAtlas() {
  const graph = layoutAtlas({
    domains,
    conceptNodes,
    projectNodes,
    edges: [...knowledgeEdges, ...projectLinks],
  });

  let selectedId = null;
  let query = "";
  let activeDomain = null;
  let activePath = null;
  let scale = 1;
  let tx = 0;
  let ty = 0;

  // ---- Controls ----
  const search = el("input", {
    className: "atlas-search",
    type: "search",
    attrs: { placeholder: "Search…", "aria-label": "Search the knowledge atlas", autocomplete: "off" },
  });
  search.addEventListener("input", () => {
    query = search.value.trim().toLowerCase();
    applyState();
  });

  const domainButtons = domains.map((domain) =>
    el("button", {
      className: "atlas-chip",
      type: "button",
      text: domain.label,
      attrs: { "aria-pressed": "false", "data-domain": domain.id },
      onClick: () => {
        activeDomain = activeDomain === domain.id ? null : domain.id;
        domainButtons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.domain === activeDomain)));
        applyState();
      },
    })
  );

  const pathSelect = el(
    "select",
    {
      className: "atlas-select",
      attrs: { "aria-label": "Highlight a guided learning path" },
      onChange: () => {
        activePath = guidedPaths.find((p) => p.id === pathSelect.value) || null;
        applyState();
      },
    },
    el("option", { value: "", text: "Guided paths" }),
    ...guidedPaths.map((p) => el("option", { value: p.id, text: p.label }))
  );

  const legend = el(
    "div",
    { className: "atlas-legend", attrs: { "aria-label": "Maturity levels" } },
    ...maturities.map((m) =>
      el("span", { className: "atlas-legend-item" },
        el("i", { className: `atlas-swatch atlas-maturity--${m.toLowerCase()}` }),
        m
      )
    )
  );

  const zoomOut = el("button", { className: "atlas-zoom-btn", type: "button", text: "−", attrs: { title: "Zoom out", "aria-label": "Zoom out" } });
  const zoomIn = el("button", { className: "atlas-zoom-btn", type: "button", text: "+", attrs: { title: "Zoom in", "aria-label": "Zoom in" } });
  const zoomFit = el("button", { className: "atlas-zoom-btn", type: "button", text: "Fit", attrs: { title: "Reset view", "aria-label": "Reset view" } });

  const toolbar = el(
    "div",
    { className: "atlas-toolbar" },
    el("div", { className: "atlas-toolbar-row" }, search, pathSelect, el("div", { className: "atlas-zoom" }, zoomOut, zoomIn, zoomFit)),
    el("div", { className: "atlas-toolbar-row atlas-toolbar-filters" }, ...domainButtons),
    legend
  );

  // ---- SVG scene ----
  const domainLayer = svgEl("g", { className: "atlas-domains" });
  for (const box of graph.domainBoxes) {
    domainLayer.append(
      svgEl("g", { className: "atlas-domain", "data-domain": box.id },
        svgEl("rect", { x: box.x, y: box.y, width: box.w, height: box.h, rx: 8 }),
        svgEl("text", { x: box.x + 16, y: box.y + 28, className: "atlas-domain-code", text: box.code }),
        svgEl("text", { x: box.x + 50, y: box.y + 28, className: "atlas-domain-label", text: box.label }),
        svgEl("line", { x1: box.x + 16, y1: box.y + 42, x2: box.x + box.w - 16, y2: box.y + 42 })
      )
    );
    if (box.id === domains[0].id) {
      // Project band divider drawn once at the top of the band
      domainLayer.append(
        svgEl("line", { x1: 40, y1: graph.projectsBandY, x2: graph.width - 40, y2: graph.projectsBandY, className: "atlas-band-line" }),
        svgEl("text", { x: 40, y: graph.projectsBandY + 26, className: "atlas-domain-label", text: "PROJECTS" })
      );
    }
  }

  const edgeLayer = svgEl("g", { className: "atlas-edges" });
  const edgeEls = graph.edges.map((edge) => {
    const path = svgEl("path", {
      className: `atlas-edge ${edge.to.startsWith("project-") ? "atlas-edge--project" : ""}`,
      d: edge.d,
      "data-from": edge.from,
      "data-to": edge.to,
    });
    edgeLayer.append(path);
    return { ...edge, el: path };
  });

  const pathLayer = svgEl("g", { className: "atlas-path-links" });
  const pathGroups = new Map();
  const semanticPairs = new Set(graph.edges.map((e) => `${e.from}->${e.to}`));
  for (const path of guidedPaths) {
    const connectors = [];
    for (let i = 0; i < path.steps.length - 1; i += 1) {
      const a = graph.nodes.get(path.steps[i]);
      const b = graph.nodes.get(path.steps[i + 1]);
      if (!a || !b || semanticPairs.has(`${a.id}->${b.id}`)) continue;
      connectors.push(svgEl("path", {
        className: "atlas-path-link",
        d: `M ${a.cx} ${a.cy} L ${b.cx} ${b.cy}`,
      }));
    }
    const group = svgEl("g", { "data-path": path.id, hidden: "hidden" }, ...connectors);
    pathLayer.append(group);
    pathGroups.set(path.id, group);
  }

  const nodeLayer = svgEl("g", { className: "atlas-nodes" });
  const nodeEls = new Map();
  for (const [id, node] of graph.nodes) {
    const g = svgEl("g", {
      className: `atlas-node atlas-node--${node.kind} atlas-maturity--${node.maturity.toLowerCase()}`,
      "data-id": id,
      tabindex: "0",
      role: "button",
      "aria-label": `${node.label}${node.kind === "concept" ? ` · ${domains.find((d) => d.id === node.domain)?.label} · ${node.maturity}` : " · project"}`,
    });
    g.append(
      svgEl("rect", { x: node.x, y: node.y, width: node.w, height: node.h, rx: node.kind === "project" ? 8 : 5 }),
      svgEl("text", {
        x: node.cx,
        y: node.cy + 4,
        className: "atlas-node-label",
        "text-anchor": "middle",
        text: node.label,
      })
    );
    if (node.kind === "concept") {
      const step = svgEl("text", {
        x: node.x + node.w - 6,
        y: node.y + 10,
        className: "atlas-step",
        "text-anchor": "end",
      });
      g.append(step);
    }
    nodeLayer.append(g);
    nodeEls.set(id, g);
  }

  const viewport = svgEl("g", { className: "atlas-viewport" }, domainLayer, edgeLayer, pathLayer, nodeLayer);
  const svg = svgEl("svg", {
    className: "atlas-svg",
    viewBox: `0 0 ${graph.width} ${graph.height}`,
    role: "img",
    "aria-label": "Interactive knowledge graph connecting concepts, domains, and projects",
  }, viewport);

  const inspector = el("aside", { className: "atlas-inspector", attrs: { hidden: "" } });

  const stage = el("div", { className: "atlas-stage" }, el("div", { className: "atlas-scroll" }, svg), inspector);

  // ---- State & rendering ----
  const matchesQuery = (node) => {
    if (!query) return true;
    const domainLabel = domains.find((d) => d.id === node.domain)?.label || "";
    return `${node.label} ${node.description || ""} ${domainLabel}`.toLowerCase().includes(query);
  };

  const applyState = () => {
    const neighbors = selectedId ? graph.adjacency.get(selectedId) || [] : [];
    const related = new Set(neighbors.map((n) => n.id));
    const pathSteps = activePath ? activePath.steps : [];
    const pathIndex = new Map(pathSteps.map((id, i) => [id, i + 1]));
    for (const [id, group] of pathGroups) {
      group.setAttribute("hidden", String(!(activePath?.id === id && !query && !activeDomain)));
    }

    for (const [id, g] of nodeEls) {
      const node = graph.nodes.get(id);
      const domainOk = !activeDomain || node.kind === "project" || node.domain === activeDomain;
      const matchOk = matchesQuery(node);
      const dimmed = !(domainOk && matchOk);
      const isSelected = id === selectedId;
      const isRelated = related.has(id);
      const isPath = pathIndex.has(id);

      g.classList.toggle("is-dimmed", dimmed && !isSelected);
      g.classList.toggle("is-match", Boolean(query) && matchOk && !dimmed);
      g.classList.toggle("is-selected", isSelected);
      g.classList.toggle("is-related", isRelated);
      g.classList.toggle("is-path", isPath && !query && !activeDomain);

      const stepEl = g.querySelector(".atlas-step");
      if (stepEl) stepEl.textContent = isPath && !query && !activeDomain ? String(pathIndex.get(id)) : "";
    }

    for (const edge of edgeEls) {
      const touches = selectedId && (edge.from === selectedId || edge.to === selectedId);
      const pathEdge = activePath && !query && !activeDomain &&
        pathSteps.some((id, i) => i < pathSteps.length - 1 && edge.from === id && edge.to === pathSteps[i + 1]);
      const bothVisible = !nodeEls.get(edge.from)?.classList.contains("is-dimmed") &&
        !nodeEls.get(edge.to)?.classList.contains("is-dimmed");
      edge.el.classList.toggle("is-lit", Boolean(touches || pathEdge));
      edge.el.classList.toggle("is-dimmed", !touches && !pathEdge && !bothVisible);
      edge.el.classList.toggle("is-path-edge", Boolean(pathEdge));
    }
  };

  const renderInspector = (node) => {
    inspector.replaceChildren();
    const relations = graph.adjacency.get(node.id) || [];
    const domainLabel = domains.find((d) => d.id === node.domain)?.label;

    const head = el("div", { className: "atlas-inspector-head" },
      el("div", {},
        node.kind === "project" && el("p", { className: "atlas-inspector-eyebrow", text: "Project" }),
        el("h3", { className: "atlas-inspector-title", text: node.label })
      ),
      el("button", {
        className: "atlas-inspector-close",
        type: "button",
        text: "×",
        attrs: { "aria-label": "Close details" },
        onClick: clearSelection,
      })
    );
    inspector.append(head);

    if (node.kind === "concept") {
      inspector.append(
        el("div", { className: "atlas-inspector-meta" },
          el("span", { text: domainLabel }),
          el("span", { className: "atlas-badge", text: node.maturity })
        )
      );
    }

    if (node.description) {
      inspector.append(el("p", { className: "atlas-inspector-desc", text: node.description }));
    }

    if (node.link) {
      inspector.append(
        el("a", {
          className: "atlas-link",
          href: node.link,
          target: "_blank",
          rel: "noopener noreferrer",
          text: "Open link →",
        })
      );
    }

    if (relations.length) {
      const list = el("div", { className: "atlas-inspector-list" },
        el("p", { className: "atlas-inspector-eyebrow", text: "Relationships" }),
        ...relations.map((r) => {
          const target = graph.nodes.get(r.id);
          return el("button", {
            className: "atlas-relation",
            type: "button",
            onClick: () => selectNode(r.id),
          },
            el("span", { className: "atlas-relation-rel", text: r.relation }),
            el("span", { className: "atlas-relation-dir", text: r.direction === "out" ? "→" : "←" }),
            el("span", { className: "atlas-relation-name", text: target?.label || r.id })
          );
        })
      );
      inspector.append(list);
    }

    inspector.hidden = false;
    stage.classList.add("has-selection");
  };

  const selectNode = (id) => {
    const node = graph.nodes.get(id);
    if (!node) return;
    selectedId = id;
    renderInspector(node);
    applyState();
  };

  const clearSelection = () => {
    selectedId = null;
    inspector.hidden = true;
    inspector.replaceChildren();
    stage.classList.remove("has-selection");
    applyState();
  };

  // ---- Node events ----
  for (const [id, g] of nodeEls) {
    g.addEventListener("click", (event) => {
      event.stopPropagation();
      selectNode(selectedId === id ? null : id);
    });
    g.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectNode(id);
      }
    });
  }

  // ---- Zoom / pan ----
  const applyTransform = () => {
    viewport.setAttribute("transform", `translate(${tx} ${ty}) scale(${scale})`);
  };

  const zoomAt = (nextScale, cx = graph.width / 2, cy = graph.height / 2) => {
    const clamped = Math.max(0.6, Math.min(2.4, nextScale));
    const ratio = clamped / scale;
    tx = cx - (cx - tx) * ratio;
    ty = cy - (cy - ty) * ratio;
    scale = clamped;
    applyTransform();
  };

  const clientToSvg = (clientX, clientY) => {
    const rect = svg.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * graph.width,
      y: ((clientY - rect.top) / rect.height) * graph.height,
    };
  };

  zoomIn.addEventListener("click", () => zoomAt(scale * 1.25));
  zoomOut.addEventListener("click", () => zoomAt(scale / 1.25));
  zoomFit.addEventListener("click", () => {
    scale = 1;
    tx = 0;
    ty = 0;
    applyTransform();
  });

  svg.addEventListener("wheel", (event) => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const pt = clientToSvg(event.clientX, event.clientY);
    zoomAt(scale * (event.deltaY < 0 ? 1.12 : 1 / 1.12), pt.x, pt.y);
  }, { passive: false });

  let drag = null;
  svg.addEventListener("pointerdown", (event) => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    if (event.target.closest(".atlas-node")) return;
    if (event.button !== 0 && event.pointerType === "mouse") return;
    drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, tx, ty };
    svg.setPointerCapture(event.pointerId);
  });
  svg.addEventListener("pointermove", (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    const rect = svg.getBoundingClientRect();
    tx = drag.tx + ((event.clientX - drag.startX) / rect.width) * graph.width;
    ty = drag.ty + ((event.clientY - drag.startY) / rect.height) * graph.height;
    applyTransform();
  });
  const endDrag = (event) => {
    if (drag?.id === event.pointerId) drag = null;
  };
  svg.addEventListener("pointerup", endDrag);
  svg.addEventListener("pointercancel", endDrag);
  svg.addEventListener("click", (event) => {
    if (!event.target.closest(".atlas-node") && selectedId) clearSelection();
  });

  const onKeyDown = (event) => {
    if (event.key !== "Escape") return;
    if (selectedId) clearSelection();
    else if (activePath) {
      activePath = null;
      pathSelect.value = "";
      applyState();
    }
  };
  document.addEventListener("keydown", onKeyDown);

  applyState();
  applyTransform();

  return SectionShell({ label: "Knowledge Atlas", children: [toolbar, stage] });
}
