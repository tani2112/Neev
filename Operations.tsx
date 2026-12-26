import ProjectTools from "./ProjectTools";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowUpRight,
  Bell,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Ellipsis,
  GripHorizontal,
  Layers,
  MapPin,
  Minus,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  Settings,
  X,
  Triangle,
  Menu,
} from "lucide-react";
import { day, roles, money, useData, type Row } from "./data";
import { useCamera } from "./SiteCamera";
import { areas, measures, total, limit, type View } from "./siteModel";
import "./operations.css";
const dates = ["Today", "Yesterday", "7 days ago", "30 days ago"];
const offsets = [0, 1, 7, 30];
const number = (v: number) => Math.round(v).toLocaleString("en-IN");
const round = (n: number) => Number(n.toFixed(1));
function Chart({
  kind,
  tasks,
  issues,
}: {
  kind: "Site Readiness" | "Area Utilisation";
  tasks: Row[];
  issues: number;
}) {
  const [when, change] = useState(0);
  const ago = offsets[when];
  const ready = kind === "Site Readiness";
  const m = measures(tasks, ago);
  const val = ready ? m.readiness : m.utilisation;
  const values = Array.from({ length: ready ? 42 : 30 }, (_, i) => {
    if (ready) return measures(tasks, ago + 41 - i).readiness;
    const zone = m.zones[[3, 1, 2, 0, 4][Math.floor(i / 6)]];
    const fill = zone.inUse / zone.sqft;
    // Each strip spans five areas, sampled against the six fit-out stages.
    const stage =
      ((Math.floor(i / 6) % 2 === 1 ? 6 - (i % 6) : 1 + (i % 6)) * 100) / 6;
    return limit(zone.readiness + 50 - stage, 0, 100) * fill;
  });
  const series = values;
  return (
    <div
      className={"op-glass op-chart " + (ready ? "readiness" : "utilisation")}
    >
      <div className="op-line">
        <span>{kind}</span>
        <div className="op-select">
          <select
            aria-label={kind + " date"}
            value={when}
            onChange={(e) => change(+e.target.value)}
          >
            {dates.map((d, i) => (
              <option value={i} key={d}>
                {d}
              </option>
            ))}
          </select>
          <ChevronDown />
        </div>
      </div>
      <div className="op-value">
        {val.toFixed(2)}
        <span>%</span>
      </div>
      <div
        className="op-bars"
        key={when}
        role="img"
        aria-label={
          ready
            ? "Estimated readiness over 42 days"
            : "Fit-out coverage by area and stage"
        }
      >
        {series.map((v, i) => (
          <div
            key={i}
            title={
              ready
                ? day(-ago - 41 + i) + " · " + v.toFixed(1) + "%"
                : areas[[3, 1, 2, 0, 4][Math.floor(i / 6)]].name +
                  " · stage " +
                  (Math.floor(i / 6) % 2 === 1 ? 6 - (i % 6) : 1 + (i % 6)) +
                  " · " +
                  v.toFixed(1) +
                  "%"
            }
          >
            <i
              style={{
                animationDelay: i * 13 + "ms",
                height:
                  (ready ? Math.min(99, v * 1.32 + 8) : 13 + v * 0.65) + "%",
                color: ready
                  ? ""
                  : v < 24
                    ? "#f66359"
                    : v < 60
                      ? "#ffbe53"
                      : "#54bc93",
              }}
            />
          </div>
        ))}
      </div>
      <div className="op-line op-caption">
        {ready ? (
          <>
            <span>{number((total * val) / 100)} sq ft complete</span>
            <span>
              {issues} open {issues === 1 ? "issue" : "issues"}
            </span>
          </>
        ) : (
          <>
            <span>In use · {number(m.inUse)} sq ft</span>
            <span>{number(total - m.inUse)} sq ft free</span>
          </>
        )}
      </div>
    </div>
  );
}
function Indicator({ value, label }: { value: number; label: string }) {
  return (
    <div className="op-gauge">
      <strong>{value}%</strong>
      <div>
        <i style={{ left: value + "%" }} />
      </div>
      <span>{label}</span>
    </div>
  );
}
function Dialog({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      className="op-dialog"
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <div className="op-line">
          <strong>{title}</strong>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
type Props = { alerts: string[]; allowed: string[] };
export default function Operations({ alerts, allowed }: Props) {
  const { role, rows, project, save, updatedAt, bookmarks = {} } = useData();
  const [params] = useSearchParams();
  const cam = useCamera(areas.findIndex((a) => a.name === params.get("area")));
  const { view, w, h, visit, pixels, screenX, screenY } = cam;
  const [panel, pop] = useState(""),
    [query, search] = useState(""),
    [copied, copy] = useState(false);
  const [started] = useState(() => Date.now());
  const [clock, tick] = useState(Date.now);
  const navigate = useNavigate();
  const mgr = role === roles[0] || !role;
  const list = (kind: string): Row[] =>
    rows.filter((r) => r.kind === kind && r.project === project);
  const proj = rows.find((r) => r.id === project),
    tasks = list("Tasks"),
    contractors = list("Contractors");
  const data = measures(tasks, 0);
  const zone = data.zones[view.area];
  const issues = list("Issues").filter((r) => r.status !== "Closed");
  const score =
    contractors.reduce(
      (n, c) => n + (c.timeliness + c.costRating + c.quality) / 3,
      0,
    ) / (contractors.length || 1);
  const saved: View[] = bookmarks[project] || [];
  const isSaved = saved.some((v) => v.area === view.area);
  const close = () => pop("");
  const areaCost = (proj.budget * zone.sqft) / total;
  const link =
    location.origin +
    location.pathname +
    "#/Operations?area=" +
    encodeURIComponent(zone.name);
  function open(page: string, searchRecord = "") {
    if (!role) save({ role: roles[0] });
    navigate("/" + page, { state: { searchRecord } });
  }
  function choose(i: number) {
    cam.select(i);
    close();
  }
  function saveViews(views: View[]) {
    save({ bookmarks: { ...bookmarks, [project]: views } });
  }
  useEffect(() => {
    const id = setInterval(() => tick(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (panel) return;
      if (e.key === "Escape") visit ? cam.leave() : cam.reset();
      if (e.key === "+" || e.key === "=") cam.zoom(1);
      if (e.key === "-") cam.zoom(-1);
      const dirs = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
      const i = dirs.indexOf(e.key);
      if (i !== -1 && !(e.target instanceof HTMLSelectElement)) {
        if (visit) cam.select((view.area + (i % 2 ? 1 : 4)) % 5);
        else cam.pan([-1, 1, 0, 0][i], [0, 0, -1, 1][i]);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const minutes = Math.max(
    0,
    Math.floor((clock - (updatedAt ?? started)) / 60000),
  );
  const tabs = [
    ["Overview", "Overview"],
    ["Project", "Project"],
    ["Sites", "Sites"],
    ["Analytics", "Analytics"],
    ["Contractors", "Contractors"],
    ["Invoices", "Budget"],
  ].filter(
    ([, dest]) =>
      mgr || allowed.includes(dest) || ["Project", "Analytics"].includes(dest),
  );
  const tabBar = tabs.map(([name, dest]) => (
    <button
      key={name}
      title={name === "Overview" ? "Overview · Floor view" : name}
      className={name === "Project" ? "current" : ""}
      onClick={() =>
        ["Project", "Analytics"].includes(dest) ? pop(dest) : open(dest)
      }
    >
      {name === "Project" && <GripHorizontal />}
      {name}
    </button>
  ));
  const match = (s: string) =>
    s.toLowerCase().includes(query.trim().toLowerCase());
  const results = rows.filter(
    (r) =>
      r.project === project &&
      (mgr || allowed.includes(r.kind)) &&
      match(r.name + " " + r.kind),
  );
  const filtered = areas.filter((a) => match(a.name));
  const scale = Math.min(w / 1440, h / 900);
  const mobile = w < 760 || h <= 610;
  const cardW = 258 * Math.max(0.84, scale),
    cardH = 304 * Math.max(0.84, scale);
  const cardX = limit(screenX + 2.18 * pixels, w * 0.39 + 90, w - cardW - 86);
  const cardY = limit(
    screenY - cardH * 0.58 - pixels * 0.7,
    h * 0.149,
    Math.max(h * 0.18, h - cardH - h * 0.264),
  );
  const logo = (
    <button
      className="op-logo"
      aria-label="Neev home"
      onClick={() => navigate("/")}
    >
      <svg viewBox="0 0 30 32" fill="currentColor">
        <path d="M1 6 10 11V31L1 26ZM11 0 20 5 20 26 11 21ZM21 5 29 9 29 22 21 26Z" />
      </svg>
      Neev
    </button>
  );
  const nav = (
    <div className="op-top">
      {logo}
      <div className="op-tabs">{tabBar}</div>
      <div className="op-tools">
        <ProjectTools key={project} compact />
        <button
          onClick={() => pop("Navigation")}
          aria-label="Navigation"
          className="op-menu"
        >
          <Menu />
        </button>
        <button
          onClick={() => {
            search("");
            pop("Search operations");
          }}
          className="op-search"
          aria-label="Search operations"
        >
          <span>Search operations</span>
          <Search />
        </button>
        <button onClick={() => open("Settings")} aria-label="Settings">
          <Settings />
        </button>
        <button onClick={() => pop("Notifications")} aria-label="Notifications">
          <Bell />
        </button>
      </div>
    </div>
  );
  const projectCard = (
    <div className="op-glass op-project">
      <div className="op-line">
        <span>{list("Sites")[0]?.address || proj.city}</span>
        <button
          onClick={() => open("Projects")}
          aria-label="Open project record"
        >
          <ArrowUpRight />
        </button>
      </div>
      <div className="op-id">
        #{project === "p" ? "8271064" : project.slice(0, 7).toUpperCase()}
      </div>
      <div className="op-name">{proj.name}</div>
      <div className="op-tags">
        <span>Score {score ? round(score) : "—"}</span>
        <span>12 Units</span>
        <span>{number(total)} sq ft</span>
      </div>
      <div className="op-tags status">
        <span>{proj.status === "Active" ? "In progress" : proj.status}</span>
        {project === "p" && <span>Permit verified</span>}
      </div>
      <div className="op-people">
        <div>
          <span>Owner</span>
          {project === "p" ? "Aditya Kapoor" : "Unassigned"}
        </div>
        <div>
          <span>Budget</span>
          {money(proj.budget)}
        </div>
      </div>
      <div className="op-manager">
        <i>{project === "p" ? "MR" : "—"}</i>
        <div>
          <span>Site manager</span>
          {project === "p" ? "Meera Rao" : "Unassigned"}
        </div>
        {panel !== "Project" && (
          <button aria-label="Project details" onClick={() => pop("Project")}>
            <Ellipsis />
          </button>
        )}
      </div>
    </div>
  );
  const detail = (
    <div
      className="op-detail"
      style={
        mobile ? {} : { left: cardX, top: cardY, width: cardW, height: cardH }
      }
    >
      <button
        aria-label="Select area"
        className="op-hot"
        onClick={() => pop("Select area")}
      />
      <div className="op-line">
        <span>Detail section</span>
        <button aria-label="Area menu" onClick={() => pop("Select area")}>
          <Ellipsis />
        </button>
      </div>
      <div className="op-zone" key={zone.name} aria-live="polite">
        {zone.name}
      </div>
      <div className="op-tags">
        <span>Score {round((zone.readiness + zone.health) / 2)}</span>
        <span>{number(zone.sqft)} sq ft</span>
      </div>
      <div className="op-meters">
        <Indicator value={zone.readiness} label="Area Readiness" />
        <Indicator value={zone.health} label="Landscape Health" />
      </div>
      <div className="op-line op-cost">
        <div>
          <div>{money(areaCost)}</div>Development Cost
        </div>
        <button onClick={cam.enter}>Visit</button>
      </div>
    </div>
  );
  const step = (n: number) =>
    cam.select((view.area + areas.length + n) % areas.length);
  const actionSet = (
    <div className="op-actions">
      <button
        aria-label="Share QR code"
        onClick={() => {
          copy(false);
          pop("Share area");
        }}
      >
        <QrCode />
      </button>
      <button aria-label="Reset view" onClick={cam.reset}>
        <RotateCcw />
      </button>
      <button aria-label="Bookmarks" onClick={() => pop("Bookmarks")}>
        {isSaved ? <BookmarkCheck /> : <Bookmark />}
      </button>
    </div>
  );
  return (
    <div
      className={"ops" + (visit ? " visiting" : "")}
      style={{ "--u": Math.max(0.84, scale) + "px" } as React.CSSProperties}
    >
      {cam.back}
      <div className="op-shade" />
      {nav}
      {!visit ? (
        <>
          <div className="op-title">
            Neev
            <br />
            Operations
            <div title={new Date(updatedAt ?? started).toLocaleString()}>
              Last update{" "}
              {minutes
                ? minutes === 1
                  ? "1 minute ago"
                  : minutes + " minutes ago"
                : "just now"}
            </div>
          </div>
          {detail}
          <div className="op-dpad">
            {["Up", "Right", "Down", "Left"].map((label, i) => (
              <button
                key={label}
                aria-label={"Pan " + label.toLowerCase()}
                onClick={() => cam.pan([0, 1, 0, -1][i], [-1, 0, 1, 0][i])}
              >
                <Triangle
                  fill="currentColor"
                  style={{ transform: "rotate(" + 90 * i + "deg)" }}
                />
              </button>
            ))}
          </div>
          <div className="op-bottom">
            {projectCard}
            <Chart kind="Site Readiness" tasks={tasks} issues={issues.length} />
            <Chart
              kind="Area Utilisation"
              tasks={tasks}
              issues={issues.length}
            />
            <div className="op-corner">
              {actionSet}
              <button
                className="op-map"
                aria-label="Navigate site map"
                onClick={(e) => {
                  if (!e.detail) {
                    pop("Select area");
                    return;
                  }
                  const b = e.currentTarget.getBoundingClientRect();
                  cam.onMap(
                    (e.clientX - b.left) / b.width - 0.5,
                    (e.clientY - b.top) / b.height - 0.5,
                  );
                }}
              >
                <img src="/operations/map.png" alt="Site overview" />
                <i
                  style={{
                    left: 50 + (view.x / 30) * 100 + "%",
                    top: 50 + (view.y / 19.6) * 100 + "%",
                  }}
                />
              </button>
            </div>
          </div>
          <div className="op-mobile">
            <button onClick={() => pop("Project")}>{proj.name}</button>
            <button onClick={() => pop("Analytics")}>Analytics</button>
            {actionSet}
          </div>
        </>
      ) : (
        <div className="op-glass op-visit">
          <div className="op-line">
            <button aria-label="Previous area" onClick={() => step(-1)}>
              <ChevronLeft />
            </button>
            <strong>{zone.name}</strong>
            <button aria-label="Next area" onClick={() => step(1)}>
              <ChevronRight />
            </button>
          </div>
          <div>
            {zone.readiness}% ready · {number(zone.sqft)} sq ft ·{" "}
            {money(areaCost)}
          </div>
          <div>
            {cam.ready ? "Drag to orbit" : "Drag to pan"} ·{" "}
            {tasks
              .filter((t) => t.floor === zone.floor)
              .map((t) => t.name)
              .join(", ") || "No assigned work"}
          </div>
          <div className="op-line">
            <button onClick={() => open("Tasks")}>View tasks</button>
            <button onClick={cam.leave}>
              Exit visit <X />
            </button>
          </div>
        </div>
      )}
      <div className="op-zoom">
        <button
          disabled={view.k >= 2.799}
          aria-label="Zoom in"
          onClick={() => cam.zoom(1)}
        >
          <Plus />
        </button>
        <button
          disabled={view.k <= cam.minZoom + 0.001}
          aria-label="Zoom out"
          onClick={() => cam.zoom(-1)}
        >
          <Minus />
        </button>
      </div>
      {panel && (
        <Dialog title={panel} close={close}>
          {panel === "Navigation" && tabBar}
          {panel === "Project" && (
            <>
              {projectCard}
              <button onClick={() => open("Overview")}>
                <Layers /> Floor view
              </button>
              <button onClick={() => open("Projects")}>Manage projects</button>
              <button onClick={() => pop("Select area")}>Explore areas</button>
            </>
          )}
          {panel === "Analytics" && (
            <>
              <Chart
                kind="Site Readiness"
                tasks={tasks}
                issues={issues.length}
              />
              <Chart
                kind="Area Utilisation"
                tasks={tasks}
                issues={issues.length}
              />
              <p>
                Readiness averages task progress. Earlier dates assume a steady
                pace from each start date. Utilisation counts the usable space
                of started zones. The stepped bars compare estimated coverage
                across six fit-out stages.
              </p>
              {areas.map((a, i) => (
                <button key={a.name} onClick={() => choose(i)}>
                  {a.name} · {data.zones[i].readiness}% ready
                </button>
              ))}
              {(mgr || allowed.includes("Reports")) && (
                <button onClick={() => open("Reports")}>Reports</button>
              )}
            </>
          )}
          {panel === "Select area" && (
            <>
              {areas.map((a, i) => (
                <button key={a.name} onClick={() => choose(i)}>
                  <MapPin />
                  {a.name}
                  {view.area === i && <Check />}
                </button>
              ))}
              <p>
                Area score averages task readiness and the landscape inspection
                rating. Cost is the project budget allocated by floor area.
              </p>
            </>
          )}
          {panel === "Notifications" && (
            <>
              {alerts.length ? (
                alerts.map((s, i) => <p key={i}>{s}</p>)
              ) : (
                <p>All clear</p>
              )}
              <button onClick={() => open("Issues")}>Issues and safety</button>
            </>
          )}
          {panel === "Search operations" && (
            <>
              <input
                autoFocus
                value={query}
                onChange={(e) => search(e.target.value)}
                placeholder="Area, task, contractor…"
                aria-label="Search records"
              />
              {filtered.map((a) => (
                <button key={a.name} onClick={() => choose(areas.indexOf(a))}>
                  <MapPin />
                  {a.name}
                </button>
              ))}
              {results.map((r) => (
                <button key={r.id} onClick={() => open(r.kind, r.name)}>
                  {r.name} · {r.kind}
                </button>
              ))}
              {!filtered.length && !results.length && <p>No matches found</p>}
            </>
          )}
          {panel === "Share area" && (
            <>
              <p>{zone.name}</p>
              <QRCodeSVG className="op-qr" value={link} size={210} />
              <input readOnly value={link} onFocus={(e) => e.target.select()} />
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(link);
                    copy(true);
                  } catch {
                    document
                      .querySelector<HTMLInputElement>(".op-dialog input")
                      ?.select();
                  }
                }}
              >
                <Copy />
                {copied ? "Copied" : "Copy link"}
              </button>
              <p>
                The link opens this area using each browser’s local demo data.
              </p>
            </>
          )}
          {panel === "Bookmarks" && (
            <>
              <button
                onClick={() =>
                  saveViews(
                    isSaved
                      ? saved.filter((s) => s.area !== view.area)
                      : [...saved, view],
                  )
                }
              >
                <Bookmark />
                {isSaved ? "Remove" : "Save"} {zone.name}
              </button>
              {saved.length ? (
                saved.map((s) => (
                  <button
                    key={s.area}
                    onClick={() => {
                      cam.fly(s);
                      close();
                    }}
                  >
                    <MapPin />
                    {areas[s.area].name} · {Math.round(s.k * 100)}%
                  </button>
                ))
              ) : (
                <p>No saved views for {proj.name}</p>
              )}
            </>
          )}
        </Dialog>
      )}
    </div>
  );
}
