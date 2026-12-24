/**
 * Deterministic radial layouts for the Knowledge Atlas.
 * Pure data/math only — no DOM access.
 */

const WORLD = 1400;
const CENTER = WORLD / 2;
const HUB_RADIUS = 333;

function estimateWidth(label, min, max) {
  const w = Math.round(label.length * 9.8 + 20);
  return Math.max(min, Math.min(max, w));
}

function curvePath(a, b, bendScale = 0.14) {
  const x1 = a.cx;
  const y1 = a.cy;
  const x2 = b.cx;
  const y2 = b.cy;
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const bend = Math.min(90, Math.max(18, dist * bendScale));
  const mx = (x1 + x2) / 2 + (y2 - y1) * 0.12;
  const my = (y1 + y2) / 2 - bend;
  return `M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`;
}

function makeNode(item, kind, cx, cy, w, h, extra = {}) {
  return {
    ...item,
    ...extra,
    kind,
    x: cx - w / 2,
    y: cy - h / 2,
    w,
    h,
    cx,
    cy,
  };
}

export function buildAdjacency(edges) {
  const map = new Map();
  for (const edge of edges) {
    if (!map.has(edge.from)) map.set(edge.from, []);
    if (!map.has(edge.to)) map.set(edge.to, []);
    map.get(edge.from).push({ id: edge.to, relation: edge.relation, direction: "out" });
    map.get(edge.to).push({ id: edge.from, relation: edge.relation, direction: "in" });
  }
  return map;
}

export function shortestPath(adjacency, start, end) {
  if (start === end) return [start];
  const queue = [[start]];
  const seen = new Set([start]);
  while (queue.length) {
    const path = queue.shift();
    const last = path[path.length - 1];
    for (const neighbor of adjacency.get(last) || []) {
      if (seen.has(neighbor.id)) continue;
      const next = [...path, neighbor.id];
      if (neighbor.id === end) return next;
      seen.add(neighbor.id);
      queue.push(next);
    }
  }
  return null;
}

function layoutConcepts({ domains, conceptNodes, knowledgeEdges }) {
  const nodes = new Map();
  const hubs = [];
  const spokes = [];
  const membership = [];

  domains.forEach((domain, index) => {
    const theta = -Math.PI / 2 + (index * Math.PI * 2) / domains.length;
    const hx = CENTER + Math.cos(theta) * HUB_RADIUS;
    const hy = CENTER + Math.sin(theta) * HUB_RADIUS;
    const items = conceptNodes.filter((n) => n.domain === domain.id);
    hubs.push({ ...domain, cx: hx, cy: hy, theta, count: items.length });

    const innerCount = Math.ceil(items.length / 2);
    const outerCount = items.length - innerCount;
    const place = (item, ringCount, ringIndex, radius, span, offset) => {
      const arc = ringCount > 1 ? span / (ringCount - 1) : 0;
      const angle = theta - span / 2 + offset + ringIndex * arc;
      const cx = hx + Math.cos(angle) * radius;
      const cy = hy + Math.sin(angle) * radius;
      const w = estimateWidth(item.label, 120, 300);
      const h = 34;
      const node = makeNode(item, "concept", cx, cy, w, h, { maturity: item.maturity });
      nodes.set(item.id, node);
      membership.push({ from: domain.id, to: item.id, d: `M ${hx} ${hy} L ${cx} ${cy}` });
    };

    items.forEach((item, i) => {
      if (i < innerCount) place(item, innerCount, i, 158, 112, 0);
      else place(item, outerCount, i - innerCount, 254, 132, outerCount > 1 ? 132 / (outerCount - 1) / 2 : 0);
    });

    spokes.push({
      id: domain.id,
      d: arcPath(hx, hy, theta, 315, 70),
    });
  });

  relaxConceptNodes(nodes, hubs);

  // Recompute membership spokes and rects from relaxed centers
  for (const spoke of membership) {
    const hub = hubs.find((h) => h.id === spoke.from);
    const node = nodes.get(spoke.to);
    if (hub && node) spoke.d = `M ${hub.cx} ${hub.cy} L ${node.cx} ${node.cy}`;
  }

  const edges = knowledgeEdges.map((edge) => {
    const from = nodes.get(edge.from);
    const to = nodes.get(edge.to);
    if (!from || !to) return null;
    return { ...edge, d: curvePath(from, to) };
  }).filter(Boolean);

  return {
    width: WORLD,
    height: WORLD,
    center: CENTER,
    hubs,
    spokes,
    membership,
    nodes,
    edges,
    adjacency: buildAdjacency(edges),
  };
}

/**
 * Deterministic overlap resolution: nudge concept rects apart while gently
 * pulling them back toward their initial polar anchor. Runs once at layout time.
 */
function relaxConceptNodes(nodes, hubs) {
  const list = [...nodes.values()];
  const anchors = new Map(list.map((n) => [n.id, { cx: n.cx, cy: n.cy }]));
  const pad = 12;

  for (let step = 0; step < 220; step += 1) {
    for (let i = 0; i < list.length; i += 1) {
      for (let j = i + 1; j < list.length; j += 1) {
        const a = list[i];
        const b = list[j];
        const dx = b.cx - a.cx;
        const dy = b.cy - a.cy;
        const overlapX = (a.w + b.w) / 2 + pad - Math.abs(dx);
        const overlapY = (a.h + b.h) / 2 + pad - Math.abs(dy);
        if (overlapX <= 0 || overlapY <= 0) continue;
        if (overlapX < overlapY) {
          const shift = (overlapX / 2) * (dx >= 0 ? 1 : -1);
          a.cx -= shift;
          b.cx += shift;
        } else {
          const shift = (overlapY / 2) * (dy >= 0 ? 1 : -1);
          a.cy -= shift;
          b.cy += shift;
        }
      }
    }
    for (const node of list) {
      const anchor = anchors.get(node.id);
      node.cx += (anchor.cx - node.cx) * 0.02;
      node.cy += (anchor.cy - node.cy) * 0.02;
      for (const hub of hubs) {
        const dx = node.cx - hub.cx;
        const dy = node.cy - hub.cy;
        const dist = Math.hypot(dx, dy);
        const minDist = node.w / 2 + 62;
        if (dist < minDist && dist > 0) {
          node.cx = hub.cx + (dx / dist) * minDist;
          node.cy = hub.cy + (dy / dist) * minDist;
        }
      }
      node.cx = Math.max(node.w / 2 + 16, Math.min(WORLD - node.w / 2 - 16, node.cx));
      node.cy = Math.max(node.h / 2 + 16, Math.min(WORLD - node.h / 2 - 16, node.cy));
    }
  }
  for (const node of list) {
    node.x = node.cx - node.w / 2;
    node.y = node.cy - node.h / 2;
  }
}

function arcPath(cx, cy, theta, radius, halfSpanDeg) {
  const half = (halfSpanDeg * Math.PI) / 180;
  const start = theta - half;
  const end = theta + half;
  const x1 = cx + Math.cos(start) * radius;
  const y1 = cy + Math.sin(start) * radius;
  const x2 = cx + Math.cos(end) * radius;
  const y2 = cy + Math.sin(end) * radius;
  return `M ${x1} ${y1} A ${radius} ${radius} 0 0 1 ${x2} ${y2}`;
}

function layoutProjects({ conceptNodes, projectNodes, knowledgeEdges, projectLinks }) {
  const nodes = new Map();
  const edges = [];
  const assigned = new Set();

  projectNodes.forEach((project, index) => {
    const py = 210 + index * 245;
    const projectW = estimateWidth(project.label, 260, 320);
    const projectNode = makeNode(project, "project", 228, py, projectW, 52, { maturity: "Implemented" });
    nodes.set(project.id, projectNode);

    const linked = projectLinks.filter((l) => l.to === project.id)
      .map((l) => conceptNodes.find((c) => c.id === l.from))
      .filter((c) => c && !assigned.has(c.id))
      .slice(0, 6);

    linked.forEach((concept, i) => {
      assigned.add(concept.id);
      const col = i < 3 ? 0 : 1;
      const row = i % 3;
      const cx = 665 + col * 262;
      const cy = py - 70 + row * 70;
      const w = estimateWidth(concept.label, 120, 300);
      const node = makeNode(concept, "concept", cx, cy, w, 34, { maturity: concept.maturity });
      nodes.set(concept.id, node);
      edges.push({ from: concept.id, to: project.id, relation: "applied in", d: curvePath(node, projectNode, 0.1) });
    });
  });

  for (const edge of knowledgeEdges) {
    const from = nodes.get(edge.from);
    const to = nodes.get(edge.to);
    if (!from || !to) continue;
    edges.push({ ...edge, d: curvePath(from, to) });
  }

  return {
    width: WORLD,
    height: WORLD,
    center: CENTER,
    hubs: [],
    spokes: [],
    membership: [],
    nodes,
    edges,
    adjacency: buildAdjacency(edges),
  };
}

export function layoutAtlas(data) {
  return {
    concepts: layoutConcepts(data),
    projects: layoutProjects(data),
  };
}
