/**
 * Deterministic, domain-clustered layout for the Knowledge Atlas.
 * Pure data/math only — no DOM access.
 */

const WIDTH = 1280;
const HEIGHT = 820;
const CLUSTER_W = 392;
const CLUSTER_H = 250;
const COL_X = [40, 464, 888];
const ROW_Y = [40, 318];
const PROJECT_BAND_Y = 610;

function estimateWidth(label, min, max) {
  const w = Math.round(label.length * 6.2 + 28);
  return Math.max(min, Math.min(max, w));
}

function curvePath(a, b) {
  const x1 = a.cx;
  const y1 = a.cy;
  const x2 = b.cx;
  const y2 = b.cy;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const bend = Math.min(70, Math.max(24, Math.hypot(dx, dy) * 0.16));
  const mx = (x1 + x2) / 2 + (dy === 0 ? 0 : (dy > 0 ? -bend : bend)) * 0.25;
  const my = (y1 + y2) / 2 - bend;
  return `M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`;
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

export function layoutAtlas({ domains, conceptNodes, projectNodes, edges }) {
  const nodes = new Map();
  const domainBoxes = [];

  domains.forEach((domain, index) => {
    const col = index % 3;
    const row = Math.floor(index / 3);
    const x = COL_X[col];
    const y = ROW_Y[row];
    domainBoxes.push({ ...domain, x, y, w: CLUSTER_W, h: CLUSTER_H });

    const items = conceptNodes.filter((n) => n.domain === domain.id);
    items.forEach((item, i) => {
      const c = i % 2;
      const r = Math.floor(i / 2);
      const w = estimateWidth(item.label, 84, 180);
      const h = 28;
      const nx = x + 16 + c * 192;
      const ny = y + 62 + r * 36;
      nodes.set(item.id, {
        ...item,
        kind: "concept",
        x: nx,
        y: ny,
        w,
        h,
        cx: nx + w / 2,
        cy: ny + h / 2,
      });
    });
  });

  const projectW = 230;
  const projectH = 48;
  const gap = (WIDTH - 80 - projectNodes.length * projectW) / Math.max(1, projectNodes.length - 1);
  projectNodes.forEach((project, i) => {
    const x = 40 + i * (projectW + gap);
    const y = PROJECT_BAND_Y + 52;
    nodes.set(project.id, {
      ...project,
      kind: "project",
      maturity: "Implemented",
      x,
      y,
      w: projectW,
      h: projectH,
      cx: x + projectW / 2,
      cy: y + projectH / 2,
    });
  });

  const positionedEdges = edges.map((edge) => {
    const from = nodes.get(edge.from);
    const to = nodes.get(edge.to);
    if (!from || !to) return null;
    return { ...edge, d: curvePath(from, to) };
  }).filter(Boolean);

  return {
    width: WIDTH,
    height: HEIGHT,
    domainBoxes,
    nodes,
    edges: positionedEdges,
    adjacency: buildAdjacency(positionedEdges),
    projectsBandY: PROJECT_BAND_Y,
  };
}
