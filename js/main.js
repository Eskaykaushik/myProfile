import { mount } from "./lib/dom.js";
import { initShapeshifter } from "./lib/shapeshifter.js";
import { GitHubActivity } from "./components/github-activity.js";
import { ArchitectureLab } from "./components/architecture-lab.js";
import { Lab } from "./components/lab.js";
import { KnowledgeAtlas } from "./components/knowledge-atlas.js";

const registry = {
  "github-activity": GitHubActivity,
  "architecture-lab": ArchitectureLab,
  "lab": Lab,
  "knowledge-atlas": KnowledgeAtlas,
};

function initComponents(root = document) {
  root.querySelectorAll("[data-component]").forEach((target) => {
    const name = target.dataset.component;
    const component = registry[name];
    if (!component) return;

    const { component: _ignored, ...props } = target.dataset;
    mount(target, component, props);
  });
}

function initMoodControl() {
  const label = document.querySelector("[data-mood-label]");
  const shifter = initShapeshifter({
    onChange: (mood) => {
      if (label) label.textContent = mood;
    },
  });

  const button = document.querySelector("[data-mood-shift]");
  if (button) button.addEventListener("click", () => shifter.nextMood());
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    initComponents();
    initMoodControl();
  });
} else {
  initComponents();
  initMoodControl();
}
