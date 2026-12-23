/**
 * Reusable Mermaid interaction layer (inspired by DocNest's Diagram Kit).
 * Enhances any rendered flowchart SVG with click-to-trace, keyboard access,
 * edge-label highlighting, cluster awareness, and hover status.
 */

function nodeKey(id) {
  const match = id?.match(/-flowchart-(.+)-\d+$/);
  return match ? match[1] : null;
}

function edgeEndpoints(pair, nodes) {
  for (let i = 1; i < pair.length - 1; i += 1) {
    if (pair[i] !== "_") continue;
    const from = pair.slice(0, i);
    const to = pair.slice(i + 1);
    if (nodes.has(from) && nodes.has(to)) return [from, to];
  }
  return null;
}

function matchEdgeLabels(svg, links) {
  const candidates = Array.from(svg.querySelectorAll("g.edgeLabel")).filter(
    (el) => el.textContent.trim().length > 0
  );
  if (!candidates.length || !links.length) return;

  const boxes = candidates.map((el) => {
    const r = el.getBoundingClientRect();
    return { el, x: r.left + r.width / 2, y: r.top + r.height / 2, used: false };
  });

  links.forEach((link) => {
    let midX;
    let midY;
    try {
      const len = link.el.getTotalLength();
      const pt = link.el.getPointAtLength(len * 0.5);
      const ctm = link.el.getScreenCTM();
      if (ctm) {
        midX = pt.x * ctm.a + pt.y * ctm.c + ctm.e;
        midY = pt.x * ctm.b + pt.y * ctm.d + ctm.f;
      }
    } catch {
      /* fall back to bounding box */
    }
    if (!Number.isFinite(midX)) {
      const r = link.el.getBoundingClientRect();
      midX = r.left + r.width / 2;
      midY = r.top + r.height / 2;
    }

    let best = null;
    let bestDist = 48;
    for (const candidate of boxes) {
      if (candidate.used) continue;
      const dist = Math.hypot(candidate.x - midX, candidate.y - midY);
      if (dist < bestDist) {
        bestDist = dist;
        best = candidate;
      }
    }
    if (best) {
      best.used = true;
      link.labelEl = best.el;
    }
  });
}

let fxReady = false;

function ensureDiagramFx() {
  if (fxReady || document.getElementById("diagram-fx-defs")) {
    fxReady = true;
    return;
  }
  fxReady = true;
  const defs = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  defs.id = "diagram-fx-defs";
  defs.setAttribute("aria-hidden", "true");
  defs.setAttribute("width", "0");
  defs.setAttribute("height", "0");
  defs.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none";
  defs.innerHTML = `
    <defs>
      <filter id="diagram-path-glow" x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur in="SourceGraphic" stdDeviation="3.2" result="blur" />
        <feFlood flood-color="#10b981" flood-opacity="0.85" result="glowColor" />
        <feComposite in="glowColor" in2="blur" operator="in" result="glow" />
        <feMerge><feMergeNode in="glow" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
      <marker id="diagram-lit-arrow" viewBox="0 0 10 10" refX="9" refY="5"
              markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="#10b981" />
      </marker>
    </defs>`;
  document.body.append(defs);
}

function nodeLabel(group, key) {
  const el = group.querySelector(".nodeLabel");
  const text = (el?.textContent || group.textContent || key)
    .replace(/\s+/g, " ")
    .trim();
  return text || key;
}

export function enhanceDiagram(svg, { statusEl, clearBtn, inspectorEl, onActivity } = {}) {
  if (!svg || svg.dataset.traceReady === "true") return () => {};
  svg.dataset.traceReady = "true";
  ensureDiagramFx();

  const nodes = new Map();
  svg.querySelectorAll("g.node").forEach((group) => {
    const key = nodeKey(group.id);
    if (key) nodes.set(key, group);
  });
  if (!nodes.size) return () => {};

  const links = [];
  svg.querySelectorAll("path.flowchart-link").forEach((path) => {
    const match = path.id?.match(/-L_(.+)_(\d+)$/);
    if (!match) return;
    const pair = edgeEndpoints(match[1], nodes);
    if (pair) {
      links.push({
        from: pair[0],
        to: pair[1],
        el: path,
        labelEl: null,
        originalMarker: path.getAttribute("marker-end"),
      });
    }
  });
  matchEdgeLabels(svg, links);

  const clusters = [];
  svg.querySelectorAll("g.cluster").forEach((group) => {
    const rect = group.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const members = new Set();
    nodes.forEach((node, key) => {
      const box = node.getBoundingClientRect();
      const cx = box.left + box.width / 2;
      const cy = box.top + box.height / 2;
      if (cx >= rect.left && cx <= rect.right && cy >= rect.top && cy <= rect.bottom) {
        members.add(key);
      }
    });
    if (members.size) clusters.push({ el: group, members });
  });

  const adjacency = new Map();
  nodes.forEach((_, key) => adjacency.set(key, new Set()));
  links.forEach(({ from, to }) => {
    adjacency.get(from)?.add(to);
    adjacency.get(to)?.add(from);
  });

  const defaultStatus = "Click a node to trace connections";
  let active = null;

  const setStatus = (text) => {
    if (statusEl) statusEl.textContent = text;
  };

  const clear = () => {
    active = null;
    svg.classList.remove("is-tracing");
    nodes.forEach((group) => group.classList.remove("is-lit", "is-self"));
    links.forEach((link) => {
      link.el.classList.remove("is-lit");
      link.labelEl?.classList.remove("is-lit");
      if (link.originalMarker) link.el.setAttribute("marker-end", link.originalMarker);
      else link.el.removeAttribute("marker-end");
    });
    clusters.forEach((cluster) => cluster.el.classList.remove("is-lit"));
    setStatus(defaultStatus);
    if (clearBtn) clearBtn.hidden = true;
    if (inspectorEl) inspectorEl.hidden = true;
    onActivity?.(null);
  };

  const trace = (key) => {
    if (active === key) {
      clear();
      return;
    }
    active = key;
    const group = nodes.get(key);
    const label = nodeLabel(group, key);
    const neighbors = adjacency.get(key) || new Set();
    const incoming = links.filter((l) => l.to === key).map((l) => nodeLabel(nodes.get(l.from), l.from));
    const outgoing = links.filter((l) => l.from === key).map((l) => nodeLabel(nodes.get(l.to), l.to));

    svg.classList.add("is-tracing");
    nodes.forEach((nodeGroup, nodeId) => {
      nodeGroup.classList.toggle("is-self", nodeId === key);
      nodeGroup.classList.toggle("is-lit", nodeId === key || neighbors.has(nodeId));
    });

    let litLinks = 0;
    links.forEach((link) => {
      const lit = link.from === key || link.to === key;
      if (lit) litLinks += 1;
      link.el.classList.toggle("is-lit", lit);
      link.labelEl?.classList.toggle("is-lit", lit);
      if (lit) link.el.setAttribute("marker-end", "url(#diagram-lit-arrow)");
      else if (link.originalMarker) link.el.setAttribute("marker-end", link.originalMarker);
      else link.el.removeAttribute("marker-end");
    });

    clusters.forEach((cluster) => {
      const lit = Array.from(cluster.members).some((m) => m === key || neighbors.has(m));
      cluster.el.classList.toggle("is-lit", lit);
    });

    setStatus(`Tracing: ${label} · ${litLinks} ${litLinks === 1 ? "link" : "links"}`);
    if (clearBtn) clearBtn.hidden = false;

    if (inspectorEl) {
      inspectorEl.hidden = false;
      inspectorEl.replaceChildren();
      const title = document.createElement("span");
      title.className = "diagram-inspector-title";
      title.textContent = label;
      inspectorEl.append(title);

      const addRow = (name, items) => {
        if (!items.length) return;
        const row = document.createElement("div");
        row.className = "diagram-inspector-row";
        const tag = document.createElement("span");
        tag.className = "diagram-inspector-tag";
        tag.textContent = name;
        const list = document.createElement("span");
        list.className = "diagram-inspector-items";
        list.textContent = items.join("  ·  ");
        row.append(tag, list);
        inspectorEl.append(row);
      };
      addRow("IN", incoming);
      addRow("OUT", outgoing);
    }

    onActivity?.({ key, label, incoming, outgoing, litLinks });
  };

  const listeners = [];
  nodes.forEach((group, key) => {
    group.setAttribute("tabindex", "0");
    group.setAttribute("role", "button");
    group.setAttribute("aria-label", `Trace ${nodeLabel(group, key)}`);

    const onClick = (event) => {
      event.stopPropagation();
      trace(key);
    };
    const onEnter = (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        trace(key);
      }
      if (event.key === "Escape") clear();
    };
    const onHover = (event) => {
      if (event.pointerType && event.pointerType !== "mouse") return;
      if (!active) setStatus(`${nodeLabel(group, key)} · click to trace`);
    };
    const onLeave = (event) => {
      if (event.pointerType && event.pointerType !== "mouse") return;
      if (!active) setStatus(defaultStatus);
    };

    group.addEventListener("click", onClick);
    group.addEventListener("keydown", onEnter);
    group.addEventListener("pointerenter", onHover);
    group.addEventListener("pointerleave", onLeave);
    listeners.push(
      [group, "click", onClick],
      [group, "keydown", onEnter],
      [group, "pointerenter", onHover],
      [group, "pointerleave", onLeave]
    );
  });

  const onSvgKeydown = (event) => {
    if (event.key === "Escape") clear();
  };
  svg.addEventListener("keydown", onSvgKeydown);
  listeners.push([svg, "keydown", onSvgKeydown]);

  setStatus(defaultStatus);
  if (clearBtn) {
    clearBtn.hidden = true;
    const onClear = (event) => {
      event.stopPropagation();
      clear();
    };
    clearBtn.addEventListener("click", onClear);
    listeners.push([clearBtn, "click", onClear]);
  }

  return () => {
    listeners.forEach(([target, type, handler]) => target.removeEventListener(type, handler));
    svg.dataset.traceReady = "false";
  };
}
