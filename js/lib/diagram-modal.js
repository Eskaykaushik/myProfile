import { el } from "./dom.js";

/**
 * Full-viewport diagram lightbox. Reuses the same render + trace pipeline
 * through an onRender callback so maximized diagrams stay interactive.
 */
export function openDiagramModal({ title, subtitle, onRender, onFlip, direction = "LR", onClose } = {}) {
  const previousFocus = document.activeElement;
  const statusEl = el("span", { className: "lab-diagram-status", text: "Click a node to trace connections" });
  const flipBtn = el("button", {
    className: "diagram-btn",
    type: "button",
    text: direction === "LR" ? "TD" : "LR",
    attrs: { title: "Switch layout", "aria-label": "Switch diagram layout" },
  });
  const clearBtn = el("button", {
    className: "diagram-clear",
    type: "button",
    text: "Clear",
    attrs: { "aria-label": "Clear diagram trace" },
  });
  const closeBtn = el("button", {
    className: "diagram-modal-close",
    type: "button",
    attrs: { "aria-label": "Close maximized diagram" },
    text: "×",
  });

  const canvas = el("div", { className: "lab-diagram-canvas diagram-modal-canvas", "aria-live": "polite" });
  const inspectorEl = el("div", { className: "diagram-inspector", attrs: { hidden: "" } });

  const overlay = el(
    "div",
    { className: "diagram-modal", role: "dialog", attrs: { "aria-modal": "true", "aria-label": `${title} architecture` } },
    el(
      "div",
      { className: "diagram-modal-shell" },
      el(
        "div",
        { className: "diagram-modal-head" },
        el(
          "div",
          { className: "diagram-modal-titles" },
          el("span", { className: "diagram-modal-eyebrow", text: subtitle || "system.architecture" }),
          el("h2", { className: "diagram-modal-title", text: title })
        ),
        el("div", { className: "diagram-modal-tools" }, statusEl, flipBtn, clearBtn, closeBtn)
      ),
      canvas,
      inspectorEl
    )
  );

  let cleanupRender = () => {};
  let closed = false;
  let renderToken = 0;

  const render = async () => {
    const token = ++renderToken;
    if (typeof cleanupRender === "function") cleanupRender();
    cleanupRender = () => {};
    statusEl.textContent = "Click a node to trace connections";
    clearBtn.hidden = true;
    inspectorEl.hidden = true;
    const maybeCleanup = onRender({
      canvas,
      statusEl,
      clearBtn,
      inspectorEl,
      onActivity: (info) => overlay.classList.toggle("is-tracing", Boolean(info)),
    });
    const resolved = (await maybeCleanup) || (() => {});
    if (closed || token !== renderToken) {
      if (typeof resolved === "function") resolved();
      return;
    }
    cleanupRender = resolved;
  };

  const close = () => {
    if (closed) return;
    closed = true;
    renderToken++;
    if (typeof cleanupRender === "function") cleanupRender();
    cleanupRender = () => {};
    document.removeEventListener("keydown", onKeyDown);
    overlay.remove();
    document.body.classList.remove("diagram-modal-open");
    previousFocus?.focus?.();
    onClose?.();
  };

  const trapFocus = (event) => {
    if (event.key !== "Tab") return;
    const focusable = overlay.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    const items = Array.from(focusable).filter((el) => !el.hidden && !el.disabled);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const onKeyDown = (event) => {
    if (event.key === "Escape") close();
    trapFocus(event);
  };

  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) close();
  });
  closeBtn.addEventListener("click", close);
  flipBtn.addEventListener("click", () => {
    const next = onFlip?.() || (flipBtn.textContent === "LR" ? "TD" : "LR");
    flipBtn.textContent = next === "LR" ? "TD" : "LR";
    render();
  });

  document.body.append(overlay);
  document.body.classList.add("diagram-modal-open");
  document.addEventListener("keydown", onKeyDown);
  render();
  closeBtn.focus();

  return { close, render };
}
