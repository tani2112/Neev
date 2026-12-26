import { days, day, mean, type Row } from "./data";

// Site coordinates are metres, Y north. Floor references bind the demo's
// staged fit-out packages to the five zones of this architectural plan.
export const areas = [
  {
    name: "Central Courtyard",
    x: 1.8,
    y: -0.87,
    sqft: 1950,
    usable: 1890,
    floor: 3,
    health: 92,
  },
  {
    name: "West Wing",
    x: -8.9,
    y: 1.55,
    sqft: 2250,
    usable: 2156,
    floor: 1,
    health: 85,
  },
  {
    name: "Entrance Gallery",
    x: -5.54,
    y: -2.07,
    sqft: 1080,
    usable: 1050,
    floor: 2,
    health: 90,
  },
  {
    name: "Garden Library",
    x: 2.92,
    y: 4.23,
    sqft: 820,
    usable: 804,
    floor: 4,
    health: 96,
  },
  {
    name: "East Workstations",
    x: 9.64,
    y: 0.89,
    sqft: 2400,
    usable: 2326,
    floor: 5,
    health: 88,
  },
];
export type Area = (typeof areas)[number];
export const total = areas.reduce((v, a) => v + a.sqft, 0);
export type View = { x: number; y: number; k: number; area: number };
export const home: View = { x: 0, y: 0, k: 1, area: 0 };
export const limit = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));
export const projectPoint = (x: number, y: number, h = 0) => {
  const c = Math.hypot(0.839, 0.544),
    d = Math.hypot(c, 0.7);
  return {
    x: (0.839 * x + 0.544 * y) / c,
    y: (((0.544 * x - 0.839 * y) * 0.7) / c - h * c) / d,
  };
};
export const anchor = (i: number) => {
  const a = areas[i];
  return projectPoint(a.x, a.y, 0.82);
};
export function zoneAt(x: number, y: number) {
  if (x < -1.2) return y > -0.78 ? 1 : 2;
  if (x > 4.65 && y < 3.96) return 4;
  if (y > 2.66) return 3;
  return 0;
}
export function measures(tasks: Row[], ago: number) {
  const played = tasks.map((t) => ({
    ...t,
    progress: ago
      ? t.progress *
        limit(
          days(day(-ago), t.start) / Math.max(1, days(day(), t.start)),
          0,
          1,
        )
      : t.progress,
  }));
  const zones = areas.map((a) => {
    const jobs = played.filter((_, j) => tasks[j].floor === a.floor);
    const readiness = mean(jobs);
    return {
      ...a,
      readiness,
      inUse: jobs.some((t) => t.progress > 0) ? a.usable : 0,
    };
  });
  const inUse = zones.reduce((n, a) => n + a.inUse, 0);
  return {
    zones,
    inUse,
    readiness: played.reduce((n, t) => n + t.progress, 0) / (tasks.length || 1),
    utilisation: (inUse / total) * 100,
  };
}
