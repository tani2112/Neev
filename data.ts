import { create } from "zustand";
import { persist } from "zustand/middleware";
export const day = (n = 0) =>
  new Date(Date.now() + 86400000 * n).toISOString().slice(0, 10);
export const money = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
export const roles = ["Project Manager", "Contractor", "Client"];
export const pages = [
  "Overview",
  "Projects",
  "Sites",
  "Tasks",
  "Contractors",
  "Workers",
  "Materials",
  "Budget",
  "Issues",
  "Studio",
  "Reports",
];
export type Row = Record<string, any>;
export const seed = () => {
  let rows: Row[] = [];
  let add = (kind, name, data) =>
    rows.push({ kind, name, project: "p", id: String(rows.length), ...data });
  add("Projects", "Palm Heights", {
    id: "p",
    city: "Bengaluru",
    budget: 12000000,
    status: "Active",
  });
  add("Sites", "Tower A", { address: "72 Sarjapur Road", status: "Active" });
  ["Rao Civil", "Arc Interiors", "Kiran Electrical"].forEach((name, i) =>
    add("Contractors", name, {
      phone: "987654321" + i,
      quality: 92 - i * 4,
      timeliness: 85 + i,
      costRating: 90 - i,
    }),
  );
  ["Steel (kg)", "Cement (bags)", "Teak (m²)"].forEach((name, i) =>
    add("Materials", name, {
      stock: [600, 34, 70][i],
      used: 10,
      reorder: 30,
      requested: 0,
    }),
  );
  [
    "Foundation",
    "Lobby finishes",
    "Electrical risers",
    "Partition walls",
    "Penthouse slab",
  ].forEach((name, i) =>
    add("Tasks", name, {
      floor: i + 1,
      contractor: ["2", "3", "4"][i % 3],
      start: day(-70 + i * 16),
      due: day(-42 + i * 16),
      progress: [100, 100, 78, 50, 12][i],
      dependency: i ? String(7 + i) : "",
      material: String(5 + (i % 3)),
      quantity: 100,
      type: i ? "Task" : "Milestone",
    }),
  );
  [
    "Aarav Patel",
    "Imran Ali",
    "Sita Rao",
    "Kabir Das",
    "Dev Kumar",
    "Jaya Singh",
    "Adil Shah",
    "Raj Sen",
  ].forEach((name, i) =>
    add("Workers", name, {
      shift: i < 5 ? "Day" : "Night",
      skill: ["Mason", "Painter", "Electrician"][i % 3],
      wage: 850 + i * 50,
      attendance: i === 7 ? "Away" : "Present",
      contractor: String(2 + (i % 3)),
    }),
  );
  ["Concrete supply", "Joinery", "Conduits", "Fixtures"].forEach((name, i) =>
    add("Budget", name, {
      category: ["Materials", "Labour", "Electrical", "Materials"][i],
      amount: [4100000, 2200000, 1800000, 560000][i],
      contractor: String(2 + (i % 3)),
      status: i === 3 ? "Pending" : "Paid",
    }),
  );
  add("Issues", "Guardrail missing", {
    floor: 3,
    priority: "High",
    assignee: "2",
    status: "Open",
    photo: "",
  });
  return rows;
};
export const useData = create<any>()(
  persist(
    (set) => ({
      rows: seed(),
      project: "p",
      role: "",
      night: false,
      designs: {},
      historyLog: [],
      save: (patch, message?: string) =>
        set((prev) => {
          if (!patch.rows) return patch;
          const at = Date.now();
          if (patch.historyLog) return { ...patch, updatedAt: at };
          const record =
            patch.rows.find((r) => !prev.rows.includes(r)) ||
            prev.rows.find((r) => !patch.rows.includes(r));
          if (!record && !message) return patch;
          const action =
            patch.rows.length < prev.rows.length
              ? "Removed"
              : prev.rows.some((r) => r.id === record?.id)
                ? "Updated"
                : "Added";
          const event = {
            id: crypto.randomUUID(),
            project: record?.project || prev.project,
            at,
            role: prev.role || roles[0],
            text: message || action + " · " + record.kind + " · " + record.name,
          };
          return {
            ...patch,
            updatedAt: at,
            historyLog: [event, ...(prev.historyLog || [])].slice(0, 100),
          };
        }),
    }),
    { name: "siteverse-v1" },
  ),
);
export const mean = (tasks: Row[]) =>
  Math.round(
    tasks.reduce((sum, t) => sum + t.progress, 0) / (tasks.length || 1),
  );
export const days = (a, b) =>
  Math.round((Date.parse(a) - Date.parse(b)) / 86400000);
export const plan = (t, d = day()) =>
  Math.min(
    100,
    Math.max(
      0,
      Math.round((100 * days(d, t.start)) / Math.max(1, days(t.due, t.start))),
    ),
  );
export const status = (t) =>
  t.progress === 100
    ? "Completed"
    : t.due < day()
      ? "Delayed"
      : plan(t) > t.progress + 5
        ? "At risk"
        : "In progress";
export const colors = {
  Completed: "#169787",
  "In progress": "#448ac2",
  "At risk": "#efa543",
  Delayed: "#de6552",
};
