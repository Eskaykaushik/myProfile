import { el, timeAgo } from "../lib/dom.js";
import { fetchJSON } from "../lib/api.js";
import { SectionShell, StateBlock, Card } from "./state.js";

const API = "https://api.github.com";

function languageBars(repos) {
  const totals = repos.reduce((acc, repo) => {
    if (repo.language && repo.fork === false) acc[repo.language] = (acc[repo.language] || 0) + 1;
    return acc;
  }, {});

  const languages = Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 6);
  if (!languages.length) return [el("span", { className: "cmp-muted", text: "No public language data" })];

  const max = languages[0][1];

  return languages.map(([name, count]) =>
    el(
      "div",
      { className: "cmp-lang" },
      el("div", { className: "cmp-lang-head" }, el("span", { text: name }), el("span", { className: "cmp-muted", text: String(count) })),
      el("div", { className: "cmp-lang-track" }, el("div", { className: "cmp-lang-fill", style: `width:${Math.round((count / max) * 100)}%` }))
    )
  );
}

function repoList(repos) {
  const items = repos
    .filter((r) => !r.fork && !r.archived)
    .sort((a, b) => new Date(b.pushed_at || b.updated_at) - new Date(a.pushed_at || a.updated_at))
    .slice(0, 4);

  if (!items.length) return [el("span", { className: "cmp-muted", text: "No recent repositories" })];

  return items.map((repo) =>
    el(
      "a",
      {
        className: "cmp-list-item",
        href: repo.html_url,
        target: "_blank",
        rel: "noopener noreferrer",
      },
      el(
        "div",
        { className: "cmp-list-main" },
        el("span", { className: "cmp-list-title", text: repo.name }),
        repo.description && el("span", { className: "cmp-list-sub", text: repo.description })
      ),
      el("div", { className: "cmp-list-meta" },
        repo.language && el("span", { className: "cmp-chip", text: repo.language }),
        repo.pushed_at && el("span", { className: "cmp-muted", text: timeAgo(repo.pushed_at) })
      )
    )
  );
}

function commitList(events, user) {
  const pushes = events
    .filter((e) => e.type === "PushEvent" && e.actor?.login === user)
    .slice(0, 5);
  if (!pushes.length) return [el("span", { className: "cmp-muted", text: "No recent public pushes" })];

  return pushes.map((event) => {
    const commit = event.payload?.commits?.[0];
    const message = commit?.message?.split("\n")[0] || "Pushed commits";
    const repoName = event.repo?.name?.split("/")[1] || "repository";
    const url = `https://github.com/${event.repo?.name}/commit/${commit?.sha}`;

    return el(
      "a",
      { className: "cmp-list-item", href: url, target: "_blank", rel: "noopener noreferrer" },
      el(
        "div",
        { className: "cmp-list-main" },
        el("span", { className: "cmp-list-title", text: message }),
        el("span", { className: "cmp-list-sub", text: `${repoName} · ${event.payload?.size || 1} commit${event.payload?.size === 1 ? "" : "s"}` })
      ),
      el("span", { className: "cmp-muted", text: timeAgo(event.created_at) })
    );
  });
}

export function GitHubActivity({ username: user = "Eskaykaushik", limit = 100, embedded = false }) {
  const nodes = [
    Card({ label: "Languages", className: "cmp-span-1" }, StateBlock({ message: "Loading…" })),
    Card({ label: "Recent Repositories", className: "cmp-span-2" }, StateBlock({ message: "Loading…" })),
    Card({ label: "Recent Commits", className: "cmp-span-3" }, StateBlock({ message: "Loading…" })),
  ];

  const grid = el("div", { className: "cmp-grid" }, ...nodes);

  const content = embedded
    ? el("div", { className: "lab-block" },
        el("div", { className: "lab-block-head" },
          el("p", { className: "lab-block-label", text: "Live Engineering Activity" }),
          el("p", { className: "cmp-muted lab-block-sub", text: "Public repos, languages, and recent commits pulled from the GitHub API." })
        ),
        grid
      )
    : (() => {
        const shell = SectionShell({
          label: "Live Engineering Activity",
          command: `gh api users/${user} --live`,
          intro: "Public repositories, languages and commits, pulled live from the GitHub API.",
          children: [grid],
        });
        return shell;
      })();

  const load = async () => {
    const bodies = nodes.map((n) => n.querySelector(".cmp-card-body"));
    bodies.forEach((b) => b.replaceChildren(StateBlock({ message: "Loading…" })));

    try {
      const [repos, events] = await Promise.all([
        fetchJSON(`${API}/users/${encodeURIComponent(user)}/repos?per_page=${limit}&sort=pushed&type=owner`),
        fetchJSON(`${API}/users/${encodeURIComponent(user)}/events/public?per_page=${limit}`),
      ]);

      bodies[0].replaceChildren(...languageBars(repos));
      bodies[1].replaceChildren(...repoList(repos));
      bodies[2].replaceChildren(...commitList(events, user));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not load GitHub activity.";
      bodies.forEach((b) => b.replaceChildren(StateBlock({ message, retry: load })));
    }
  };

  load();
  return content;
}
