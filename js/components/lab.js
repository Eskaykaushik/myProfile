import { el } from "../lib/dom.js";
import { SectionShell } from "./state.js";
import { GitHubActivity } from "./github-activity.js";
import { ArchitectureLab } from "./architecture-lab.js";

export function Lab({ username = "Eskaykaushik" } = {}) {
  const activityMount = el("div", { dataset: { subcomponent: "github-activity" } });
  const architectureMount = el("div", { dataset: { subcomponent: "architecture-lab" } });

  // Render subcomponents into mounts
  const activity = GitHubActivity({ username, embedded: true });
  const architecture = ArchitectureLab({ embedded: true });

  activityMount.replaceChildren(activity);
  architectureMount.replaceChildren(architecture);

  return SectionShell({
    label: "Lab",
    command: "lab --open",
    intro: "Live engineering signals and system blueprints from the things I build.",
    children: [activityMount, architectureMount],
  });
}
