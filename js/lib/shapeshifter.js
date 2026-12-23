/**
 * Autonomous ambient Shapeshifter (inspired by DocNest).
 * Smoothly drifts accent hue, background tint, glow position, corner radii,
 * and grid opacity across calm moods — imperceptibly, unless you watch closely.
 * Honors prefers-reduced-motion and pauses when the tab is hidden.
 */

const MOODS = [
  { name: "mint",   hue: 152, chroma: 0.125, bgHue: 162, bgChroma: 0.010, glowX: 44, radius: 1.0,  grid: 0.0   },
  { name: "ash",    hue: 215, chroma: 0.016, bgHue: 225, bgChroma: 0.002, glowX: 56, radius: 0.65, grid: 0.025 },
  { name: "cobalt", hue: 254, chroma: 0.120, bgHue: 262, bgChroma: 0.011, glowX: 60, radius: 1.05, grid: 0.0   },
  { name: "rose",   hue: 345, chroma: 0.110, bgHue: 315, bgChroma: 0.008, glowX: 48, radius: 1.25, grid: 0.0   },
  { name: "coral",  hue: 35,  chroma: 0.130, bgHue: 258, bgChroma: 0.009, glowX: 42, radius: 1.0,  grid: 0.0   },
  { name: "moss",   hue: 92,  chroma: 0.105, bgHue: 185, bgChroma: 0.009, glowX: 52, radius: 0.8,  grid: 0.028 },
  { name: "teal",   hue: 188, chroma: 0.112, bgHue: 202, bgChroma: 0.010, glowX: 58, radius: 1.15, grid: 0.018 },
  { name: "plum",   hue: 295, chroma: 0.100, bgHue: 290, bgChroma: 0.009, glowX: 46, radius: 1.35, grid: 0.0   },
];

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const randomBetween = (min, max) => min + Math.random() * (max - min);
const shortestAngleDelta = (from, to) => ((to - from + 540) % 360) - 180;

function holdDelay() {
  const roll = Math.random();
  if (roll < 0.22) return randomBetween(4500, 11000);
  if (roll < 0.75) return randomBetween(18000, 42000);
  return randomBetween(60000, 110000);
}

let started = false;
let onMoodChange = () => {};

export function initShapeshifter({ onChange } = {}) {
  if (onChange) onMoodChange = onChange;
  if (started) return { nextMood: shiftToNextMood };
  started = true;

  if (reduced()) return { nextMood: () => {} };

  const root = document.documentElement;
  let index = 0; // Start on mint — matches the emerald brand
  const live = { ...MOODS[0] };
  let holdTimer = null;
  let morphRaf = 0;

  const applyVars = (s) => {
    root.style.setProperty("--ss-accent-hue", s.hue.toFixed(2));
    root.style.setProperty("--ss-accent-chroma", s.chroma.toFixed(4));
    root.style.setProperty("--ss-bg-hue", s.bgHue.toFixed(2));
    root.style.setProperty("--ss-bg-chroma", s.bgChroma.toFixed(4));
    root.style.setProperty("--ss-glow-x", `${s.glowX.toFixed(2)}%`);
    root.style.setProperty("--ss-radius-scale", s.radius.toFixed(3));
    root.style.setProperty("--ss-grid-alpha", s.grid.toFixed(4));
  };

  applyVars(live);
  onMoodChange(live.name);

  const morphTo = (target) => {
    if (reduced()) return;
    const start = { ...live };
    const dHue = shortestAngleDelta(start.hue, target.hue);
    const dBgHue = shortestAngleDelta(start.bgHue, target.bgHue);
    const duration = randomBetween(2800, 5600);
    const t0 = performance.now();

    cancelAnimationFrame(morphRaf);
    clearTimeout(holdTimer);

    const frame = (now) => {
      if (reduced() || document.hidden) return;
      const linear = Math.min(1, (now - t0) / duration);
      const ease = 0.5 - 0.5 * Math.cos(Math.PI * linear);

      live.hue = (start.hue + dHue * ease + 360) % 360;
      live.bgHue = (start.bgHue + dBgHue * ease + 360) % 360;
      live.chroma = start.chroma + (target.chroma - start.chroma) * ease;
      live.bgChroma = start.bgChroma + (target.bgChroma - start.bgChroma) * ease;
      live.glowX = start.glowX + (target.glowX - start.glowX) * ease;
      live.radius = start.radius + (target.radius - start.radius) * ease;
      live.grid = start.grid + (target.grid - start.grid) * ease;

      applyVars(live);

      if (linear < 1) {
        morphRaf = requestAnimationFrame(frame);
      } else {
        Object.assign(live, target);
        applyVars(live);
        onMoodChange(live.name);
        scheduleNext();
      }
    };

    morphRaf = requestAnimationFrame(frame);
  };

  const shiftToNextMood = () => {
    index = (index + 1) % MOODS.length;
    morphTo(MOODS[index]);
  };

  const morphToRandomMood = () => {
    if (document.hidden || reduced()) return;
    let next = Math.floor(Math.random() * MOODS.length);
    if (next === index) next = (next + 1) % MOODS.length;
    index = next;
    morphTo(MOODS[next]);
  };

  const scheduleNext = (delay = holdDelay()) => {
    clearTimeout(holdTimer);
    if (document.hidden || reduced()) return;
    holdTimer = setTimeout(morphToRandomMood, delay);
  };

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      clearTimeout(holdTimer);
      cancelAnimationFrame(morphRaf);
    } else {
      scheduleNext(randomBetween(3500, 12000));
    }
  });

  scheduleNext(randomBetween(5000, 14000));
  return { nextMood: shiftToNextMood };
}
