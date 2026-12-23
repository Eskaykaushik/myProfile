import { el } from "../lib/dom.js";
import { SectionShell, StateBlock } from "./state.js";
import { getMermaid, refreshMermaidTheme } from "../lib/mermaid.js";
import { enhanceDiagram } from "../lib/diagram-kit.js";
import { openDiagramModal } from "../lib/diagram-modal.js";
import { projectArchitectures } from "../data/architectures.js";

let renderCounter = 0;

function orientationOf(source) {
  return /^\s*(?:graph|flowchart)\s+(TD|TB|LR|RL)\b/im.exec(source)?.[1]?.toUpperCase() || "LR";
}

function withOrientation(source, direction) {
  return source.replace(/^(\s*(?:graph|flowchart)\s+)(TD|TB|LR|RL)\b/im, `$1${direction}`);
}

export function ArchitectureLab({ title = "Architecture Laboratory", items = projectArchitectures, embedded = false } = {}) {
  let current = items[0];
  let direction = "LR";
  let inlineCleanup = () => {};
  let modal = null;

  const select = el(
    "select",
    {
      className: "lab-select",
      id: "architecture-select",
      attrs: { "aria-label": "Select a project architecture" },
    },
    ...items.map((item) => el("option", { value: item.id, text: item.title }))
  );

  const controls = el(
    "div",
    { className: "lab-controls" },
    el("label", { className: "lab-label", text: "Select a project", attrs: { for: "architecture-select" } }),
    select
  );

  const statusEl = el("span", { className: "lab-diagram-status", text: "Click a node to trace connections" });
  const flipBtn = el("button", {
    className: "diagram-btn",
    type: "button",
    text: "TD",
    attrs: { title: "Switch to top-down layout", "aria-label": "Switch diagram layout to top-down" },
  });
  const maximizeBtn = el("button", {
    className: "diagram-btn diagram-maximize diagram-btn-icon",
    type: "button",
    attrs: { title: "Maximize diagram", "aria-label": "Maximize diagram" },
  });
  maximizeBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>';
  const clearBtn = el("button", {
    className: "diagram-clear",
    type: "button",
    text: "Clear",
    attrs: { "aria-label": "Clear diagram trace" },
  });

  const canvas = el("div", { className: "lab-diagram-canvas", "aria-live": "polite" });
  const inspectorEl = el("div", { className: "diagram-inspector", attrs: { hidden: "" } });

  const diagram = el(
    "div",
    { className: "lab-diagram" },
    el(
      "div",
      { className: "lab-diagram-bar" },
      el("span", { className: "lab-diagram-dots", html: "<i></i><i></i><i></i>" }),
      el("span", { className: "lab-diagram-title", text: "system.architecture" }),
      el("div", { className: "lab-diagram-actions" }, statusEl, flipBtn, maximizeBtn, clearBtn)
    ),
    canvas,
    inspectorEl
  );

  const details = el("div", { className: "lab-details" });
  const body = el("div", { className: "lab" }, controls, el("div", { className: "lab-stage" }, diagram, details));

  const mountDiagram = (target, { onActivity } = {}) => {
    const { canvas: host, statusEl: status, clearBtn: clear, inspectorEl: inspector } = target;
    host.replaceChildren(StateBlock({ message: "Rendering diagram…" }));
    status.textContent = "Click a node to trace connections";
    clear.hidden = true;
    inspector.hidden = true;

    const source = withOrientation(current.diagram, direction);
    const id = `mermaid-${current.id}-${++renderCounter}`;

    return getMermaid()
      .then(async (mermaid) => {
        const { svg } = await mermaid.render(id, source);
        host.innerHTML = svg;
        return enhanceDiagram(host.querySelector("svg"), {
          statusEl: status,
          clearBtn: clear,
          inspectorEl: inspector,
          onActivity: onActivity || ((info) => diagram.classList.toggle("is-tracing", Boolean(info))),
        });
      })
      .catch((error) => {
        console.error("Diagram render failed:", error);
        host.replaceChildren(
          StateBlock({
            message: "Could not load diagram renderer. Check your connection and retry.",
            retry: () => mountDiagram(target, { onActivity }),
          })
        );
        return () => {};
      });
  };

  const renderInline = () => {
    inlineCleanup();
    inlineCleanup = () => {};
    mountDiagram({ canvas, statusEl, clearBtn, inspectorEl }).then((cleanup) => {
      inlineCleanup = cleanup;
    });
  };

  const toggleDirection = () => {
    direction = direction === "LR" ? "TD" : "LR";
    flipBtn.textContent = direction === "LR" ? "TD" : "LR";
    flipBtn.title = `Switch to ${direction === "LR" ? "top-down" : "left-to-right"} layout`;
    renderInline();
    return direction;
  };

  const selectProject = (item) => {
    current = item;
    direction = orientationOf(item.diagram);
    flipBtn.textContent = direction === "LR" ? "TD" : "LR";
    flipBtn.title = `Switch to ${direction === "LR" ? "top-down" : "left-to-right"} layout`;

    details.replaceChildren(
      el("p", { className: "cmp-card-label", text: `${item.category} · ${item.title}` }),
      el("p", { className: "description lab-summary", text: item.summary }),
      el(
        "div",
        { className: "lab-stack" },
        ...item.stack.map((tech) => el("span", { className: "cmp-chip", text: tech }))
      ),
      el(
        "div",
        { className: "lab-notes" },
        ...item.notes.map((note) =>
          el(
            "div",
            { className: "lab-note" },
            el("h3", { text: note.title }),
            el("p", { className: "cmp-muted", text: note.text })
          )
        )
      ),
      item.link &&
        el("a", {
          className: "lab-link",
          href: item.link,
          target: "_blank",
          rel: "noopener noreferrer",
          text: "View repository →",
        })
    );

    if (modal) modal.close();
    renderInline();
  };

  select.addEventListener("change", () => {
    const item = items.find((entry) => entry.id === select.value);
    if (item) selectProject(item);
  });

  flipBtn.addEventListener("click", toggleDirection);

  maximizeBtn.addEventListener("click", () => {
    if (modal) return;
    const directionAtOpen = direction;
    modal = openDiagramModal({
      title: current.title,
      subtitle: `${current.category} · system.architecture`,
      direction,
      onRender: (target) => mountDiagram(target),
      onFlip: () => {
        direction = direction === "LR" ? "TD" : "LR";
        flipBtn.textContent = direction === "LR" ? "TD" : "LR";
        flipBtn.title = `Switch to ${direction === "LR" ? "top-down" : "left-to-right"} layout`;
        return direction;
      },
      onClose: () => {
        modal = null;
        if (direction !== directionAtOpen) renderInline();
      },
    });
  });

  const themeToggle = document.getElementById("themeToggle");
  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      refreshMermaidTheme().then(() => {
        renderInline();
        modal?.render();
      });
    });
  }

  if (current) selectProject(current);

  if (embedded) {
    return el("div", { className: "lab-block" },
      el("div", { className: "lab-block-head" },
        el("p", { className: "lab-block-label", text: "System Architectures" }),
        el("p", { className: "cmp-muted lab-block-sub", text: "Choose a project, click nodes to trace glowing paths, flip layout, or maximize." })
      ),
      body
    );
  }

  return SectionShell({
    label: title,
    command: "lab --projects",
    intro: "Explore how my actual projects are built. Choose a solution, click any node to trace its glowing path, flip the layout, or maximize the view.",
    children: [body],
  });
}
