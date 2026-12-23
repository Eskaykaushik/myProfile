import { el } from "../lib/dom.js";

export function SectionShell({ label, command, intro, children }) {
  return el(
    "div",
    { className: "cmp-section" },
    el("p", { className: "section-label", text: label }),
    command && el("div", { className: "terminal" }, el("span", { className: "prompt", text: "$" }), ` ${command}`),
    intro && el("p", { className: "description cmp-intro", text: intro }),
    el("div", { className: "cmp-body" }, ...children)
  );
}

export function StateBlock({ message, retry }) {
  return el(
    "div",
    { className: "cmp-state" },
    el("span", { className: "cmp-muted", text: message }),
    retry && el("button", { className: "cmp-retry", type: "button", text: "Retry", onClick: retry })
  );
}

export function Card({ label, className = "" }, ...children) {
  return el(
    "div",
    { className: `cmp-card ${className}`.trim() },
    label && el("p", { className: "cmp-card-label", text: label }),
    el("div", { className: "cmp-card-body" }, ...children.flat())
  );
}
