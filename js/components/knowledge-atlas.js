import { el } from "../lib/dom.js";
import { SectionShell } from "./state.js";
import { layoutAtlas, shortestPath } from "../lib/graph.js";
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

function setHidden(node, hidden) {
  if (hidden) node.setAttribute("hidden", "");
  else node.removeAttribute("hidden");
}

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
  const layouts = layoutAtlas({
    domains,
    conceptNodes,
    projectNodes,
    knowledgeEdges,
    projectLinks,
    edges: [...knowledgeEdges, ...projectLinks],
  });

  let mode = "concepts";
  let graph = layouts.concepts;
  let selectedId = null;
  let hoveredId = null;
  let query = "";
  let activeDomain = null;
  let activePath = null;
  let connectMode = false;
  let connectFrom = null;
  let connectPath = null;
  let connectNote = "";
  const collapsed = new Set();
  let scale = 1;
  let tx = 0;
  let ty = 0;
  let scene = null;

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

  const lensConcepts = el("button", {
    className: "atlas-lens-btn",
    type: "button",
    text: "Concepts",
    attrs: { "aria-pressed": "true" },
    onClick: () => setMode("concepts"),
  });
  const lensProjects = el("button", {
    className: "atlas-lens-btn",
    type: "button",
    text: "Projects",
    attrs: { "aria-pressed": "false" },
    onClick: () => setMode("projects"),
  });

  const connectBtn = el("button", {
    className: "atlas-chip atlas-connect-btn",
    type: "button",
    text: "Connect",
    attrs: { "aria-pressed": "false", title: "Find the shortest path between two concepts" },
    onClick: () => {
      connectMode = !connectMode;
      connectFrom = null;
      connectPath = null;
      connectNote = "";
      connectBtn.setAttribute("aria-pressed", String(connectMode));
      updateConnectStatus();
      applyState();
    },
  });

  const connectStatus = el("div", { className: "atlas-connect-status", attrs: { "aria-live": "polite" }, hidden: "" });

  const pathSelect = el(
    "select",
    {
      className: "atlas-select",
      attrs: { "aria-label": "Highlight a guided learning path" },
      onChange: () => {
        connectMode = false;
        connectFrom = null;
        connectPath = null;
        connectNote = "";
        connectBtn.setAttribute("aria-pressed", "false");
        activePath = guidedPaths.find((p) => p.id === pathSelect.value) || null;
        updateConnectStatus();
        applyState();
      },
    },
    el("option", { value: "", text: "Guided paths" }),
    ...guidedPaths.map((p) => el("option", { value: p.id, text: p.label }))
  );

  const domainButtons = domains.map((domain) =>
    el("button", {
      className: "atlas-chip",
      type: "button",
      text: domain.code,
      attrs: { "aria-pressed": "false", "aria-label": `Filter by ${domain.label}`, "data-domain": domain.id },
      onClick: () => {
        activeDomain = activeDomain === domain.id ? null : domain.id;
        domainButtons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.domain === activeDomain)));
        applyState();
      },
    })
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
    el("div", { className: "atlas-toolbar-row" },
      search,
      el("div", { className: "atlas-lens" }, lensConcepts, lensProjects),
      pathSelect,
      connectBtn,
      el("div", { className: "atlas-zoom" }, zoomOut, zoomIn, zoomFit)
    ),
    el("div", { className: "atlas-toolbar-row" }, ...domainButtons, connectStatus),
    legend
  );

  // ---- SVG scene ----
  const svg = svgEl("svg", {
    className: "atlas-svg",
    role: "img",
    "aria-label": "Interactive knowledge graph connecting concepts, domains, and projects",
  });
  const edgeTip = el("div", { className: "atlas-edge-tip", attrs: { hidden: "" } });
  const scrollWrap = el("div", { className: "atlas-scroll" }, svg, edgeTip);
  const inspector = el("aside", { className: "atlas-inspector", attrs: { hidden: "" } });
  const stage = el("div", { className: "atlas-stage" }, scrollWrap, inspector);

  const updateConnectStatus = () => {
    connectStatus.hidden = !connectMode && !connectPath;
    connectStatus.replaceChildren();
    if (connectMode) {
      const fromLabel = connectFrom ? graph.nodes.get(connectFrom)?.label : null;
      connectStatus.append(
        el("span", { text: connectNote || (fromLabel ? `${fromLabel} → pick a target` : "Pick two concepts") }),
        el("button", {
          className: "atlas-connect-clear",
          type: "button",
          text: "×",
          attrs: { "aria-label": "Clear connection" },
          onClick: clearConnect,
        })
      );
    } else if (connectPath) {
      const labels = connectPath.map((id) => graph.nodes.get(id)?.label || id);
      connectStatus.append(
        el("span", { text: `${labels.join(" → ")} · ${connectPath.length - 1} hop${connectPath.length - 1 === 1 ? "" : "s"}` }),
        el("button", {
          className: "atlas-connect-clear",
          type: "button",
          text: "×",
          attrs: { "aria-label": "Clear connection" },
          onClick: clearConnect,
        })
      );
    }
  };

  const clearConnect = () => {
    connectMode = false;
    connectFrom = null;
    connectPath = null;
    connectNote = "";
    connectBtn.setAttribute("aria-pressed", "false");
    updateConnectStatus();
    applyState();
  };

  const showEdgeTip = (edge, event) => {
    if (event.pointerType && event.pointerType !== "mouse") return;
    const from = graph.nodes.get(edge.from)?.label || edge.from;
    const to = graph.nodes.get(edge.to)?.label || edge.to;
    edgeTip.textContent = `${from} — ${edge.relation} → ${to}`;
    const rect = scrollWrap.getBoundingClientRect();
    edgeTip.style.left = `${event.clientX - rect.left + scrollWrap.scrollLeft + 12}px`;
    edgeTip.style.top = `${event.clientY - rect.top + 12}px`;
    edgeTip.hidden = false;
  };
  const hideEdgeTip = () => {
    edgeTip.hidden = true;
  };

  function buildScene() {
    hideEdgeTip();
    svg.replaceChildren();
    graph = layouts[mode];

    svg.setAttribute("viewBox", `0 0 ${graph.width} ${graph.height}`);
    const defs = svgEl("defs", {},
      svgEl("marker", {
        id: "atlas-arrow-lit", viewBox: "0 0 10 10", refX: "9", refY: "5",
        markerWidth: "6", markerHeight: "6", orient: "auto-start-reverse",
      }, svgEl("path", { d: "M0 0 L10 5 L0 10 z", className: "atlas-arrow" }))
    );
    svg.append(defs);

    const viewport = svgEl("g", { className: "atlas-viewport" });
    svg.append(viewport);

    const hubLayer = svgEl("g", { className: "atlas-hubs" });
    for (const hub of graph.hubs) {
      const g = svgEl("g", {
        className: "atlas-hub",
        "data-domain": hub.id,
        tabindex: "0",
        role: "button",
        "aria-label": `${hub.label} domain · ${hub.count} concepts · activate to collapse`,
      },
        svgEl("circle", { cx: hub.cx, cy: hub.cy, r: 34 }),
        svgEl("text", { x: hub.cx, y: hub.cy + 4, className: "atlas-hub-code", "text-anchor": "middle", text: hub.code }),
        svgEl("text", { x: hub.cx, y: hub.cy + 54, className: "atlas-hub-label", "text-anchor": "middle", text: hub.label }),
        svgEl("text", { x: hub.cx, y: hub.cy + 70, className: "atlas-hub-count", "text-anchor": "middle", text: `${hub.count} concepts` })
      );
      const toggle = () => {
        if (collapsed.has(hub.id)) collapsed.delete(hub.id);
        else collapsed.add(hub.id);
        applyState();
      };
      g.addEventListener("click", (event) => {
        event.stopPropagation();
        toggle();
      });
      g.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          toggle();
        }
      });
      hubLayer.append(g);
    }

    const sectorLayer = svgEl("g", { className: "atlas-sectors" });
    for (const spoke of graph.spokes) {
      sectorLayer.append(svgEl("path", { d: spoke.d, "data-domain": spoke.id }));
    }
    const memberLayer = svgEl("g", { className: "atlas-membership" });
    for (const spoke of graph.membership) {
      const hub = graph.hubs.find((h) => h.id === spoke.from);
      memberLayer.append(svgEl("path", { d: spoke.d, "data-domain": spoke.from, "data-to": spoke.to }));
      void hub;
    }

    const edgeLayer = svgEl("g", { className: "atlas-edges" });
    const edgeEls = graph.edges.map((edge) => {
      const path = svgEl("path", {
        className: `atlas-edge ${edge.to.startsWith("project-") ? "atlas-edge--project" : ""}`,
        d: edge.d,
        "data-from": edge.from,
        "data-to": edge.to,
      });
      const hit = svgEl("path", {
        className: "atlas-edge-hit",
        d: edge.d,
        "data-from": edge.from,
        "data-to": edge.to,
      });
      hit.addEventListener("pointerenter", (event) => showEdgeTip(edge, event));
      hit.addEventListener("pointermove", (event) => showEdgeTip(edge, event));
      hit.addEventListener("pointerleave", hideEdgeTip);
      edgeLayer.append(path, hit);
      return { ...edge, el: path };
    });

    const pathLayer = svgEl("g", { className: "atlas-path-links" });
    const pathGroups = new Map();
    if (mode === "concepts") {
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
        const group = svgEl("g", { "data-path": path.id, hidden: "" }, ...connectors);
        pathLayer.append(group);
        pathGroups.set(path.id, group);
      }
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
      g.append(svgEl("rect", { x: node.x, y: node.y, width: node.w, height: node.h, rx: node.kind === "project" ? 8 : 5 }));
      if (node.kind === "concept") {
        g.append(svgEl("circle", { className: "atlas-dot", cx: node.x + 13, cy: node.cy, r: 3.5 }));
      }
      g.append(svgEl("text", {
        x: node.cx + (node.kind === "concept" ? 6 : 0),
        y: node.cy + 3.5,
        className: "atlas-node-label",
        "text-anchor": "middle",
        text: node.label,
      }));
      if (node.kind === "concept") {
        g.append(svgEl("text", {
          x: node.x + node.w - 6,
          y: node.y + 10,
          className: "atlas-step",
          "text-anchor": "end",
        }));
      }
      nodeLayer.append(g);
      nodeEls.set(id, g);
    }

    viewport.append(sectorLayer, memberLayer, hubLayer, edgeLayer, pathLayer, nodeLayer);

    for (const [id, g] of nodeEls) {
      g.addEventListener("click", (event) => {
        event.stopPropagation();
        onNodeActivate(id);
      });
      g.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onNodeActivate(id);
        }
      });
      g.addEventListener("pointerenter", (event) => {
        if (event.pointerType && event.pointerType !== "mouse") return;
        hoveredId = id;
        applyState();
      });
      g.addEventListener("pointerleave", (event) => {
        if (event.pointerType && event.pointerType !== "mouse") return;
        if (hoveredId === id) hoveredId = null;
        applyState();
      });
    }

    scene = { viewport, edgeEls, nodeEls, pathGroups, hubEls: hubLayer.querySelectorAll(".atlas-hub") };
  }

  const onNodeActivate = (id) => {
    const node = graph.nodes.get(id);
    if (!node) return;
    if (node.kind !== "concept" && connectMode) return;

    if (connectMode) {
      if (!connectFrom) {
        connectFrom = id;
        connectNote = "";
        updateConnectStatus();
        applyState();
        return;
      }
      if (connectFrom === id) {
        connectFrom = null;
        connectNote = "";
        updateConnectStatus();
        applyState();
        return;
      }
      const path = shortestPath(graph.adjacency, connectFrom, id);
      if (path) {
        connectPath = path;
        connectMode = false;
        connectNote = "";
        connectBtn.setAttribute("aria-pressed", "false");
        selectedId = null;
        inspector.hidden = true;
        stage.classList.remove("has-selection");
        updateConnectStatus();
        applyState();
      } else {
        connectNote = `No path from ${graph.nodes.get(connectFrom)?.label} to ${node.label}`;
        updateConnectStatus();
        applyState();
      }
      return;
    }

    selectNode(selectedId === id ? null : id);
  };

  // ---- State & rendering ----
  const matchesQuery = (node) => {
    if (!query) return true;
    const domainLabel = domains.find((d) => d.id === node.domain)?.label || "";
    return `${node.label} ${node.description || ""} ${domainLabel}`.toLowerCase().includes(query);
  };

  const applyState = () => {
    if (!scene) return;
    const focusId = selectedId || (!connectMode && !connectPath && !activePath ? hoveredId : null);
    const neighbors = focusId ? graph.adjacency.get(focusId) || [] : [];
    const related = new Set(neighbors.map((n) => n.id));
    const pathSteps = connectPath || (activePath && mode === "concepts" ? activePath.steps : []);
    const pathIndex = new Map(pathSteps.map((id, i) => [id, i + 1]));
    const pathPairs = new Set(pathSteps.slice(0, -1).map((id, i) => `${id}->${pathSteps[i + 1]}`));

    for (const [id, group] of scene.pathGroups) {
      setHidden(group, !(activePath?.id === id && !query && !activeDomain && !connectPath));
    }

    for (const [id, g] of scene.nodeEls) {
      const node = graph.nodes.get(id);
      const collapsedHidden = node.kind === "concept" && collapsed.has(node.domain);
      setHidden(g, collapsedHidden);
      if (collapsedHidden) continue;

      const domainOk = !activeDomain || node.kind === "project" || node.domain === activeDomain;
      const matchOk = matchesQuery(node);
      const dimmed = !(domainOk && matchOk);
      const isSelected = id === selectedId || id === connectFrom;
      const isRelated = related.has(id);
      const isPath = pathIndex.has(id);

      g.classList.toggle("is-dimmed", dimmed && !isSelected);
      g.classList.toggle("is-match", Boolean(query) && matchOk && !dimmed);
      g.classList.toggle("is-selected", isSelected);
      g.classList.toggle("is-related", isRelated || (isPath && !selectedId));
      g.classList.toggle("is-path", isPath && !query && !activeDomain);
      g.classList.toggle("is-preview", Boolean(hoveredId) && !selectedId && isRelated);

      const stepEl = g.querySelector(".atlas-step");
      if (stepEl) stepEl.textContent = isPath && !query && !activeDomain ? String(pathIndex.get(id)) : "";
    }

    for (const hubEl of scene.hubEls) {
      const isCollapsed = collapsed.has(hubEl.dataset.domain);
      hubEl.classList.toggle("is-collapsed", isCollapsed);
      const countEl = hubEl.querySelector(".atlas-hub-count");
      if (countEl) countEl.textContent = isCollapsed ? "expand" : `${graph.hubs.find((h) => h.id === hubEl.dataset.domain)?.count || 0} concepts`;
    }
    for (const sector of svg.querySelectorAll(".atlas-sectors path")) {
      setHidden(sector, collapsed.has(sector.dataset.domain));
    }
    for (const member of svg.querySelectorAll(".atlas-membership path")) {
      setHidden(member, collapsed.has(member.dataset.domain));
    }

    for (const edge of scene.edgeEls) {
      const touches = focusId && (edge.from === focusId || edge.to === focusId);
      const pathEdge = pathPairs.has(`${edge.from}->${edge.to}`) && !query && !activeDomain;
      const fromHidden = scene.nodeEls.get(edge.from)?.getAttribute("hidden") === "true";
      const toHidden = scene.nodeEls.get(edge.to)?.getAttribute("hidden") === "true";
      edge.el.classList.toggle("is-lit", Boolean(touches || pathEdge));
      edge.el.classList.toggle("is-path-edge", Boolean(pathEdge && !touches));
      edge.el.classList.toggle("is-dimmed", !touches && !pathEdge && (fromHidden || toHidden));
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
      inspector.append(
        el("div", { className: "atlas-inspector-list" },
          el("p", { className: "atlas-inspector-eyebrow", text: "Relationships" }),
          ...relations.map((r) =>
            el("button", {
              className: "atlas-relation",
              type: "button",
              onClick: () => selectNode(r.id),
            },
              el("span", { className: "atlas-relation-rel", text: r.relation }),
              el("span", { className: "atlas-relation-dir", text: r.direction === "out" ? "→" : "←" }),
              el("span", { className: "atlas-relation-name", text: graph.nodes.get(r.id)?.label || r.id })
            )
          )
        )
      );
    }
    inspector.hidden = false;
    stage.classList.add("has-selection");
  };

  const applyTransform = (animate = false) => {
    const viewport = scene?.viewport;
    if (!viewport) return;
    svg.classList.toggle("is-animating", animate);
    viewport.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
  };

  const centerOn = (node) => {
    const vpCtm = scene?.viewport.getScreenCTM();
    const svgCtm = svg.getScreenCTM();
    if (!vpCtm || !svgCtm || !svgCtm.a) return;
    const pt = svg.createSVGPoint();
    pt.x = node.cx;
    pt.y = node.cy;
    const screen = pt.matrixTransform(vpCtm);
    const rect = svg.getBoundingClientRect();
    tx += (rect.left + rect.width / 2 - screen.x) / (svgCtm.a * scale);
    ty += (rect.top + rect.height / 2 - screen.y) / (svgCtm.d * scale);
    applyTransform(true);
  };

  const selectNode = (id) => {
    const node = graph.nodes.get(id);
    if (!node) return;
    selectedId = id;
    renderInspector(node);
    applyState();
    centerOn(node);
  };

  const clearSelection = () => {
    selectedId = null;
    inspector.hidden = true;
    inspector.replaceChildren();
    stage.classList.remove("has-selection");
    applyState();
  };

  const zoomAt = (nextScale, cx = graph.width / 2, cy = graph.height / 2) => {
    const clamped = Math.max(0.5, Math.min(2.4, nextScale));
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
    applyTransform(true);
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
    if (event.target.closest(".atlas-node, .atlas-hub, .atlas-edge-hit")) return;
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
    if (!event.target.closest(".atlas-node, .atlas-hub") && selectedId) clearSelection();
  });

  const onKeyDown = (event) => {
    if (event.key !== "Escape") return;
    if (connectMode || connectPath) clearConnect();
    else if (selectedId) clearSelection();
    else if (activePath) {
      activePath = null;
      pathSelect.value = "";
      applyState();
    }
  };
  document.addEventListener("keydown", onKeyDown);

  const setMode = (next) => {
    if (mode === next) return;
    mode = next;
    lensConcepts.setAttribute("aria-pressed", String(mode === "concepts"));
    lensProjects.setAttribute("aria-pressed", String(mode === "projects"));
    selectedId = null;
    hoveredId = null;
    connectFrom = null;
    connectPath = null;
    connectNote = "";
    connectMode = false;
    connectBtn.setAttribute("aria-pressed", "false");
    inspector.hidden = true;
    stage.classList.remove("has-selection");
    scale = 1;
    tx = 0;
    ty = 0;
    buildScene();
    updateConnectStatus();
    applyState();
    applyTransform();
  };

  buildScene();
  updateConnectStatus();
  applyState();
  applyTransform();

  return SectionShell({ label: "Knowledge Atlas", children: [toolbar, stage] });
}
