const CACHE_PREFIX = "myprofile:cache:";

export async function fetchJSON(url, { ttl = 5 * 60 * 1000, cache = true, timeout = 8000 } = {}) {
  const key = `${CACHE_PREFIX}${url}`;

  if (cache) {
    try {
      const hit = JSON.parse(sessionStorage.getItem(key) || "null");
      if (hit && Date.now() - hit.time < ttl) return hit.data;
      sessionStorage.removeItem(key);
    } catch {
      sessionStorage.removeItem(key);
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      headers: { Accept: "application/vnd.github+json" },
      signal: controller.signal,
    });

    if (!response.ok) {
      if (response.status === 403 || response.status === 429) {
        throw new Error("GitHub API rate limit reached. Try again later.");
      }
      throw new Error(`GitHub API error (${response.status})`);
    }

    const data = await response.json();

    if (cache) {
      try {
        sessionStorage.setItem(key, JSON.stringify({ time: Date.now(), data }));
      } catch {
        // Ignore storage quota/private mode errors.
      }
    }

    return data;
  } finally {
    clearTimeout(timer);
  }
}
