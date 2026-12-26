import { useForm } from "react-hook-form";
import { z } from "zod";
import React, { useState as S, useEffect as E, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, useLocation, useNavigate } from "react-router-dom";
import {
  Layers,
  ArrowRight,
  Moon,
  Sun,
  RotateCcw,
  Plus,
  Minus,
  Box,
  Search,
  Bell,
  Settings,
  Play,
  Pause,
  Menu,
  Mouse,
  Building2,
  ChartNoAxesCombined,
  Armchair,
} from "lucide-react";
import { motion } from "framer-motion";
import "@fontsource-variable/manrope";
import "./style.css";
import ProjectTools from "./ProjectTools";
import "./motion.css";
import { useReducedMotion } from "framer-motion";
import {
  useData,
  day,
  days,
  mean,
  money,
  plan,
  status,
  colors,
  roles,
  pages,
  seed,
  type Row,
} from "./data";
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer } from "recharts";
const RoomView = lazy(() => import("./RoomView"));
const Operations = lazy(() => import("./Operations"));
const Scene = lazy(() => import("./Scene"));
const web = !!document.createElement("canvas").getContext("webgl2");
function App() {
  let route = useLocation(),
    page = decodeURIComponent(route.pathname.slice(1)),
    go = useNavigate(),
    { rows, project, role, night, save, designs } = useData(),
    [floor, F] = S(0),
    [split, X] = S(false),
    [zoom, Z] = S(1),
    [key, K] = S(0),
    [scroll, L] = S(0),
    [time, T] = S(0),
    [play, P] = S(false),
    [menu, M] = S(false),
    [query, Q] = S(""),
    [toast, N] = S(""),
    [filter, H] = S(""),
    [edit, A] = S<Row | null>(null),
    [extra, W] = S(0);
  const reduce = useReducedMotion();
  E(() => {
    if (reduce) return;
    function ripple(e: PointerEvent) {
      const target = (e.target as Element).closest("button,a");
      if (!target || target.matches(":disabled") || e.button !== 0) return;
      const ring = document.createElement("span");
      Object.assign(ring.style, {
        position: "fixed",
        left: e.clientX + "px",
        top: e.clientY + "px",
        pointerEvents: "none",
        borderRadius: "100%",
        width: "36px",
        height: "36px",
        zIndex: "999",
        boxShadow: "0 0 0 1px #63ab9b88,inset 0 0 0 1px #ffffff99",
        background: "#b3f8e328",
      });
      const parent = target.closest("dialog") || document.body;
      parent.appendChild(ring);
      const anim = ring.animate(
        [
          { opacity: 1, transform: "translate(-50%,-50%) scale(.18)" },
          { opacity: 0, transform: "translate(-50%,-50%) scale(1.85)" },
        ],
        { duration: 455, easing: "ease-out" },
      );
      anim.onfinish = () => ring.remove();
    }
    document.addEventListener("pointerdown", ripple);
    return () => document.removeEventListener("pointerdown", ripple);
  }, [reduce]);
  let hero = !page,
    manager = role === roles[0],
    client = role === roles[2],
    allowed = pages.filter(
      (p) =>
        manager ||
        !(
          client
            ? ["Workers", "Materials", "Contractors"]
            : ["Budget", "Reports", "Studio"]
        ).includes(p),
    ),
    list = (kind): Row[] =>
      rows.filter(
        (r) =>
          r.kind === kind && (kind === "Projects" || r.project === project),
      ),
    get = (id) => rows.find((r) => r.id === id),
    proj = get(project),
    tasks = list("Tasks"),
    progress = mean(tasks),
    paid = list("Budget").filter((t) => t.status === "Paid"),
    sum = (a) => a.reduce((v, t) => v + t.amount, 0),
    spent = sum(paid),
    workers = list("Workers").filter((w) => w.attendance === "Present").length,
    alerts = [
      ...tasks.filter((t) => status(t) === "Delayed"),
      ...list("Issues").filter((i) => i.status !== "Closed"),
    ].map((t) => t.name + " · " + (t.status || status(t)));
  // smart
  let projected = progress ? (spent * 100) / progress : 0;
  if (projected > proj.budget)
    alerts.push("Forecast over budget by " + money(projected - proj.budget));
  list("Materials").forEach((m) => {
    let demand = Math.ceil(
      tasks
        .filter((t) => t.material === m.id && t.progress < 100)
        .reduce((v, t) => v + t.quantity * (1 - t.progress / 100), 0),
    );
    if (m.stock < demand || m.stock <= m.reorder)
      alerts.push(
        m.name +
          " · " +
          m.stock +
          " available / " +
          demand +
          " needed · reorder",
      );
  });
  const committed = sum(list("Budget"));
  if (committed > proj.budget)
    alerts.push("Invoices exceed budget by " + money(committed - proj.budget));
  let forecasts: Row[] = tasks
    .filter((t) => t.progress < 100)
    .map((t) => {
      let elapsed = days(day(), t.start),
        rate =
          elapsed > 0 && t.progress
            ? t.progress / elapsed
            : 100 / Math.max(1, days(t.due, t.start)),
        finish = day(
          Math.max(0, -elapsed) +
            Math.ceil(
              (((100 - t.progress) / rate) * (workers || 1)) /
                (extra + (workers || 1)),
            ),
        );
      return { ...t, finish, rate, elapsed };
    });
  for (const f of forecasts) {
    if (f.due >= day() && f.finish > f.due)
      alerts.push(
        f.name +
          " · projected " +
          days(f.finish, f.due) +
          " days late at " +
          f.rate.toFixed(1) +
          "% per day",
      );
  }
  let smart = (
    <article>
      <h3>
        Completion forecast ·{" "}
        {forecasts
          .map((f) => f.finish)
          .sort()
          .pop() || "Complete"}
      </h3>
      <label>
        Add {extra} workers
        <input
          type="range"
          min={0}
          max={20}
          value={extra}
          onChange={(e) => W(+e.target.value)}
        />
      </label>
      <p>
        Assumes parallel work and linear productivity from {workers || 1}{" "}
        workers. Uses planned pace until progress is recorded.
      </p>
      {forecasts.map((f: any) => (
        <p key={f.id}>
          {f.name} · {f.finish} ·{" "}
          {f.finish > f.due ? days(f.finish, f.due) + " days late" : "On track"}{" "}
          · {f.rate.toFixed(1)}%/day{" "}
          {f.progress && f.elapsed > 0 ? "actual" : "assumed"} vs{" "}
          {(100 / Math.max(1, days(f.due, f.start))).toFixed(1)}% planned
        </p>
      ))}
      <p>
        Cost forecast · {progress ? money(projected) : "Awaiting progress"} ·
        paid divided by completed fraction
      </p>
    </article>
  );
  let date = day(time),
    levels = [1, 2, 3, 4, 5].map((floor) => {
      let a = tasks.filter((t) => t.floor === floor),
        p = mean(
          a.map((t) => ({
            ...t,
            progress:
              time < 0
                ? (t.progress * Math.max(0, days(date, t.start))) /
                  Math.max(1, days(day(), t.start))
                : time > 0
                  ? Math.max(t.progress, plan(t, date))
                  : t.progress,
          })),
        );
      return {
        floor,
        p: hero
          ? Math.min(100, Math.max(0, reduce ? 100 : scroll * 0.36 + 12))
          : p,
        state:
          p === 100
            ? "Completed"
            : a.some((t) => status(t) === "Delayed")
              ? "Delayed"
              : a.some((t) => status(t) === "At risk")
                ? "At risk"
                : "In progress",
      };
    });
  E(() => {
    window.onscroll = () => {
      if (!page && !reduce) L(Math.min(window.scrollY, 600));
    };
    T(0);
    F(0);
    W(0);
    window.scrollTo(0, 0);
    M(false);
    Q(route.state?.searchRecord || "");
    H("");
    A(null);
    P(false);
  }, [page]);
  E(() => {
    if (play) {
      let id = setInterval(() => T((t) => (t >= 60 ? -90 : t + 1)), 120);
      return () => clearInterval(id);
    }
  }, [play]);
  E(() => {
    let id = setTimeout(() => N(""), 2400);
    return () => clearTimeout(id);
  }, [toast]);
  let open = (p) => go("/" + p),
    login = () => open("Login"),
    reset = () => {
      F(0);
      X(false);
      Z(1);
      K(key + 1);
      T(0);
      P(false);
    };
  let scene = (
    <div className="scene">
      <Suspense
        fallback={<article className="animate-pulse">Building site…</article>}
      >
        {web ? (
          <Scene
            {...{ night, hero, zoom, split }}
            key={key}
            levels={levels.filter((l) => !floor || hero || floor === l.floor)}
            select={hero ? login : F}
          />
        ) : (
          <article>
            {levels
              .slice()
              .reverse()
              .map((l) => (
                <button
                  key={l.floor}
                  style={{ borderLeft: "12px solid " + colors[l.state] }}
                  onClick={() => (hero ? login() : F(l.floor))}
                >
                  Floor {l.floor} · {l.p}%
                </button>
              ))}
          </article>
        )}
      </Suspense>
    </div>
  );
  let tools = (
    <nav className="tools">
      {[
        [Plus, () => Z(Math.min(2, zoom + 0.15)), "Zoom in"],
        [Minus, () => Z(Math.max(0.5, zoom - 0.15)), "Zoom out"],
        [RotateCcw, reset, "Reset view"],
        [Layers, () => X(!split), "Explode floors"],
      ].map(([Icon, fn, title]: any) => (
        <button key={title} title={title} onClick={fn}>
          <Icon />
        </button>
      ))}
    </nav>
  );
  let demo = (
    <button className="primary" onClick={login}>
      Open demo <ArrowRight />
    </button>
  );
  let overview = (
    <>
      <div className="grid4">
        {[
          ["Overall progress", progress + "%"],
          ["Budget used", Math.round((spent / proj.budget) * 100) + "%"],
          [
            "Delayed tasks",
            tasks.filter((t) => status(t) === "Delayed").length,
          ],
          ["Workers on site", workers],
        ].map(([label, v]) => (
          <article key={label}>
            {label}
            <Counter value={v} />
          </article>
        ))}
      </div>
      <article className="viewer">
        {scene}
        {tools}
        <select value={floor} onChange={(e) => F(+e.target.value)}>
          <option value={0}>All floors</option>
          {levels.map((l) => (
            <option key={l.floor} value={l.floor}>
              L{l.floor} · {l.state}
            </option>
          ))}
        </select>
        {floor > 0 && (
          <article className="detail">
            L{floor} · {levels[floor - 1].p}%
            {tasks
              .filter((t) => t.floor === floor)
              .map((t) => (
                <p key={t.id}>
                  {t.name} · {get(t.contractor)?.name} · {get(t.material)?.name}{" "}
                  · contractor paid{" "}
                  {money(
                    sum(paid.filter((i) => i.contractor === t.contractor)),
                  )}
                </p>
              ))}
            Open issues{" "}
            {
              list("Issues").filter(
                (i) => i.floor === floor && i.status !== "Closed",
              ).length
            }
            <button onClick={() => F(0)}>Show all</button>
          </article>
        )}
        <nav className="timeline">
          <button onClick={() => P(!play)}>
            {play ? <Pause /> : <Play />}
          </button>
          <input
            type="range"
            min="-90"
            max="60"
            value={time}
            onChange={(e) => T(+e.target.value)}
          />
          {date}
        </nav>
      </article>
      <div className="grid2">
        <article>
          <h3>Planned vs actual (%)</h3>
          <ResponsiveContainer width="100%" height={190}>
            <BarChart
              data={tasks.map((t) => ({
                name: "L" + t.floor,
                planned: plan(t),
                actual: t.progress,
              }))}
            >
              <XAxis dataKey="name" />
              <Tooltip />
              <Bar
                isAnimationActive={!reduce}
                dataKey="planned"
                fill="#c8cabe"
              />
              <Bar
                isAnimationActive={!reduce}
                dataKey="actual"
                fill="#139584"
              />
            </BarChart>
          </ResponsiveContainer>
        </article>
        <article>
          <h3>Site alerts</h3>
          {alerts.length
            ? alerts.map((a, i) => <p key={i}>{a}</p>)
            : "All clear"}
        </article>
      </div>
      {smart}
    </>
  );
  let content = overview;
  const [in3D, show3D] = S(web);
  let [room, R] = S("Living room"),
    dk = project + room,
    d = designs[dk] || {
      wall: "#d2b392",
      flooring: "Oak",
      lighting: "Warm",
      furniture: "Sofa",
      x: 35,
      y: 42,
    },
    cost =
      (d.flooring === "Oak" ? 54000 : 78000) +
      (d.lighting === "Warm" ? 7000 : 9000) +
      (d.furniture === "Sofa" ? 32000 : 19000);
  let design = (patch) =>
    save({ designs: { ...designs, [dk]: { ...d, ...patch } } });
  if (page === "Studio" && allowed.includes(page))
    content = (
      <div className="grid2">
        <article>
          <h3>Interior Studio · L2</h3>
          <select value={room} onChange={(e) => R(e.target.value)}>
            <option>Living room</option>
            <option>Study</option>
          </select>
          <label>
            Walls
            <input
              disabled={d.approved}
              type="color"
              value={d.wall}
              onChange={(e) => design({ wall: e.target.value })}
            />
          </label>
          {Object.entries({
            flooring: ["Oak", "Marble"],
            lighting: ["Warm", "Cool"],
            furniture: ["Sofa", "Desk"],
          }).map(([k, a]) => (
            <label key={k}>
              {k}
              <select
                disabled={d.approved}
                value={d[k]}
                onChange={(e) => design({ [k]: e.target.value })}
              >
                {a.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          ))}
          <p>
            20 m² flooring {money(d.flooring === "Oak" ? 54000 : 78000)}
            <br />
            Lighting {money(d.lighting === "Warm" ? 7000 : 9000)} ·{" "}
            {d.furniture} {money(d.furniture === "Sofa" ? 32000 : 19000)}
          </p>
          <h2 key={cost} className="cost-pop">
            {money(d.cost ?? cost)}
          </h2>
          {d.approved ? (
            <div className="approval">
              <b>Approved · installation scheduled</b>
              <p>
                {d.cost
                  ? "Task, material request and pending invoice saved."
                  : "Task and material request saved."}
              </p>
              <button className="primary" onClick={() => open("Overview")}>
                Back to overview <ArrowRight />
              </button>
            </div>
          ) : client ? (
            <button
              className="primary"
              onClick={() => {
                let id = crypto.randomUUID(),
                  base = { project, floor: 2 },
                  contractor =
                    list("Contractors").find((r) => r.name === "Arc Interiors")
                      ?.id ||
                    list("Contractors")[0]?.id ||
                    "";
                save(
                  {
                    rows: [
                      ...rows,
                      {
                        ...base,
                        kind: "Materials",
                        id,
                        name: room + " " + d.flooring + " (m²)",
                        used: 0,
                        stock: 0,
                        reorder: 20,
                        requested: 20,
                      },
                      {
                        ...base,
                        kind: "Tasks",
                        id: crypto.randomUUID(),
                        name:
                          room +
                          " · " +
                          d.furniture +
                          " / " +
                          d.lighting +
                          " / " +
                          d.wall,
                        material: id,
                        quantity: 20,
                        start: day(1),
                        due: day(15),
                        contractor,
                        dependency: "",
                        type: "Task",
                        progress: 0,
                      },
                      {
                        kind: "Budget",
                        project,
                        id: crypto.randomUUID(),
                        name: room + " · " + d.flooring + " interior",
                        amount: cost,
                        contractor,
                        category: "Interiors",
                        status: "Pending",
                      },
                    ],
                    designs: {
                      ...designs,
                      [dk]: { ...d, cost, approved: true },
                    },
                  },
                  room +
                    " approved · " +
                    money(cost) +
                    " · L2 installation, 20 m² " +
                    d.flooring +
                    " and pending invoice added",
                );
                N("Approved · project updated");
              }}
            >
              Approve design
            </button>
          ) : (
            <button
              className="primary"
              onClick={() => save({ role: roles[2] })}
            >
              Review as Client
            </button>
          )}
        </article>
        <article>
          {web && (
            <div className="row room-tabs">
              <button
                className={in3D ? "primary" : ""}
                onClick={() => show3D(true)}
              >
                3D review
              </button>
              <button
                className={!in3D ? "primary" : ""}
                onClick={() => show3D(false)}
              >
                Floor plan
              </button>
            </div>
          )}
          {in3D ? (
            <>
              <div className="room-preview">
                <Suspense fallback={<p>Preparing the room…</p>}>
                  <RoomView d={d} />
                </Suspense>
              </div>
              <p>
                Drag to orbit. Scroll to zoom. Use Floor plan to move furniture.
              </p>
            </>
          ) : (
            <>
              <div
                style={{
                  aspectRatio: "1",
                  position: "relative",
                  border: "24px solid " + d.wall,
                  background:
                    "radial-gradient(circle at 70% 25%," +
                    (d.lighting === "Warm" ? "#ffe39ccc" : "#d5edffcc") +
                    ",transparent 70%),repeating-linear-gradient(90deg,transparent 0 9%,#39281625 9% 9.5%)," +
                    (d.flooring === "Oak" ? "#b98454" : "#eeeae3"),
                  boxShadow: "inset 12px 16px 26px #37241950",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    inset: "23%",
                    background: "#fff6e466",
                    borderRadius: "50%",
                  }}
                />
                <div
                  className="seat"
                  style={{
                    left: d.x + "%",
                    top: d.y + "%",
                    background: d.furniture === "Sofa" ? "#355f58" : "#814b32",
                    borderRadius: d.furniture === "Sofa" ? 19 : 2,
                  }}
                  onPointerDown={(e) =>
                    e.currentTarget.setPointerCapture(e.pointerId)
                  }
                  onPointerMove={(e) => {
                    if (
                      !d.approved &&
                      e.currentTarget.hasPointerCapture(e.pointerId)
                    ) {
                      let el = e.currentTarget.parentElement,
                        r = el.getBoundingClientRect();
                      design({
                        x: Math.min(
                          66,
                          Math.max(
                            0,
                            ((e.clientX - r.left - 24) / el.clientWidth) * 100 -
                              17,
                          ),
                        ),
                        y: Math.min(
                          80,
                          Math.max(
                            0,
                            ((e.clientY - r.top - 24) / el.clientHeight) * 100 -
                              10,
                          ),
                        ),
                      });
                    }
                  }}
                >
                  {d.furniture}
                </div>
              </div>
              {!d.approved && <p>Drag furniture to reposition</p>}
            </>
          )}
        </article>
      </div>
    );
  // modules
  let templates = seed(),
    form = useForm(),
    opt: any = {
      status: (
        {
          Projects: ["Active", "Paused"],
          Sites: ["Active", "Closed"],
          Budget: ["Pending", "Approved", "Paid"],
          Issues: ["Open", "Resolved", "Closed"],
        } as any
      )[page],
      floor: [1, 2, 3, 4, 5],
      priority: ["Low", "Medium", "High"],
      type: ["Task", "Milestone"],
      attendance: ["Away", "Present"],
      shift: ["Day", "Night"],
    };
  let ref = {
    assignee: "Contractors",
    contractor: "Contractors",
    dependency: "Tasks",
    material: "Materials",
  };
  let fields = (r) =>
      Object.keys(r).filter((k) => !["kind", "id", "project"].includes(k)),
    show = (r, k) =>
      ref[k] ? get(r[k])?.name || "—" : k === "photo" ? "" : String(r[k]);
  let update = (r) => {
    save({ rows: [...rows.filter((a) => a.id !== r.id), r] });
    A(null);
    N("Saved");
  };
  let matches = (r) =>
    fields(r).some((k) =>
      show(r, k).toLowerCase().includes(query.toLowerCase()),
    );
  let csv = () => {
    let a = document.createElement("a");
    a.href =
      "data:text/csv;charset=utf-8," +
      encodeURIComponent(
        [
          "Section,Record,Field,Value",
          ...rows
            .filter((r) => r.project === project && allowed.includes(r.kind))
            .flatMap((r) =>
              fields(r)
                .filter((k) => k !== "photo")
                .map((k) =>
                  [r.kind, r.name, k, show(r, k)]
                    .map(
                      (v) =>
                        '"' +
                        String(v)
                          .replace(/^[=+@-]/, "'$&")
                          .replaceAll('"', '""') +
                        '"',
                    )
                    .join(","),
                ),
            ),
        ].join("\n"),
      );
    a.download = "Neev.csv";
    a.click();
  };
  if (page === "Settings")
    content = (
      <article>
        <button onClick={login}>Switch role</button>
        <button
          onClick={() => {
            if (confirm("Replace all local data?")) {
              save({
                rows: seed(),
                project: "p",
                designs: {},
                bookmarks: {},
                historyLog: [],
                recentTask: {},
              });
              N("Demo restored");
            }
          }}
        >
          Reset demo data
        </button>
      </article>
    );
  if (page === "Search")
    content = (
      <article>
        <input
          autoFocus
          placeholder="Search workspace"
          value={query}
          onChange={(e) => Q(e.target.value)}
        />
        {rows
          .filter((r) => allowed.includes(r.kind) && matches(r))
          .map((r) => (
            <button
              key={r.id}
              onClick={() => {
                save({ project: r.kind === "Projects" ? r.id : r.project });
                open(r.kind);
              }}
            >
              {r.kind} · {r.name}
            </button>
          ))}
        {!rows.some((r) => allowed.includes(r.kind) && matches(r)) &&
          "No matches"}
      </article>
    );
  if (page === "Alerts")
    content = <article>{alerts.join(" • ") || "All clear"}</article>;
  if (page === "Reports" && allowed.includes(page))
    content = (
      <>
        <button onClick={csv}>Export CSV</button>
        <button onClick={() => window.print()}>Print summary</button>
        <h3>
          {proj.name} · {day()} · {money(spent)} paid
        </h3>
        {overview}
        {tasks.map((t) => (
          <p key={t.id}>
            {t.name} · {t.progress}% · {status(t)}
          </p>
        ))}
      </>
    );
  if (allowed.includes(page) && templates.some((r) => r.kind === page)) {
    let sample = templates.find((r) => r.kind === page),
      can =
        manager ||
        (!client && ["Tasks", "Workers", "Issues", "Materials"].includes(page)),
      records = list(page).filter(
        (r) =>
          matches(r) &&
          (!filter || (r.status || r.attendance || status(r)) === filter),
      ),
      start = tasks.map((t) => t.start).sort()[0],
      end = tasks
        .map((t) => t.due)
        .sort()
        .pop(),
      span = Math.max(1, days(end, start));
    let begin = (r) => {
      form.reset(r);
      A(r);
    };
    content = (
      <>
        <div className="row">
          <input
            placeholder={"Search " + page}
            value={query}
            onChange={(e) => Q(e.target.value)}
          />
          {(sample.status || sample.attendance || page === "Tasks") && (
            <select value={filter} onChange={(e) => H(e.target.value)}>
              <option value="">All statuses</option>
              {(
                opt.status ||
                (sample.attendance ? opt.attendance : Object.keys(colors))
              ).map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          )}
          {can && (
            <button
              className="primary"
              onClick={() =>
                begin({
                  ...Object.fromEntries(
                    fields(sample).map((k) => [
                      k,
                      opt[k]?.[0] ??
                        (typeof sample[k] === "number"
                          ? 0
                          : ["start", "due"].includes(k)
                            ? day()
                            : ""),
                    ]),
                  ),
                  kind: page,
                  project,
                  id: "",
                })
              }
            >
              <Plus /> Add {page === "Budget" ? "invoice" : "record"}
            </button>
          )}
        </div>
        {["Materials", "Budget"].includes(page) &&
          alerts.map((a) => <p key={a}>{a}</p>)}
        {page === "Budget" && (
          <article>
            <h3>
              {money(spent)} paid of {money(proj.budget)}
            </h3>
            {Array.from(new Set(list(page).map((i) => i.category))).map((c) => (
              <p key={c}>
                {c} · {money(sum(list(page).filter((i) => i.category === c)))}
              </p>
            ))}
            {sum(list(page)) > proj.budget && "Over budget"}
          </article>
        )}
        {page === "Tasks" && tasks.length > 0 && (
          <article>
            <h3>
              Timeline · {start} to {end}
            </h3>
            {records.map((t) => (
              <div key={t.id}>
                {t.type === "Milestone" ? "◆ " : ""}
                {t.name} · Planned {plan(t)}% / Actual {t.progress}% ·{" "}
                {status(t)}
                <div
                  style={{
                    margin: "6px 0 12px",
                    marginLeft: (100 * days(t.start, start)) / span + "%",
                    width:
                      Math.max(1, (100 * days(t.due, t.start)) / span) + "%",
                    background: "#a5bcb955",
                    borderRadius: 9,
                  }}
                >
                  <div
                    style={{
                      height: 10,
                      borderRadius: 9,
                      width: t.progress + "%",
                      background: colors[status(t)],
                    }}
                  />
                </div>
              </div>
            ))}
          </article>
        )}
        {edit && (
          <form
            onSubmit={form.handleSubmit(async (values) => {
              let r: Row = { ...edit };
              for (let k of fields(sample)) {
                let v = values[k];
                if (k === "photo") {
                  if (v?.[0] instanceof File) {
                    if (v[0].size > 500000)
                      return N("Choose a photo under 500 KB");
                    r[k] = await new Promise((resolve) => {
                      let f = new FileReader();
                      f.onload = () => resolve(f.result);
                      f.readAsDataURL(v[0]);
                    });
                  }
                  continue;
                }
                if (
                  k !== "dependency" &&
                  !z
                    .string()
                    .trim()
                    .min(1)
                    .safeParse(String(v ?? "")).success
                )
                  return N("Required · " + k);
                r[k] = typeof sample[k] === "number" ? Number(v) : v;
              }
              if (r.due < r.start || r.budget === 0)
                return N("Check dates or budget");
              for (let d = r.dependency; d; d = get(d)?.dependency)
                if (d === r.id) return N("Circular dependency");
              r.id ||= crypto.randomUUID();
              if (page === "Projects") r.project = r.id;
              update(r);
            })}
          >
            <article>
              <h3>
                {edit.id ? "Edit" : "New"} · {page}
              </h3>
              {fields(sample).map((k) => (
                <label key={k}>
                  {k}
                  {ref[k] || opt[k] ? (
                    <select {...form.register(k)} defaultValue={edit[k]}>
                      <option value="">Select</option>
                      {ref[k]
                        ? list(ref[k])
                            .filter((r) => r.id !== edit.id)
                            .map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.name}
                              </option>
                            ))
                        : opt[k].map((v) => <option key={v}>{v}</option>)}
                    </select>
                  ) : k === "photo" ? (
                    <input type="file" accept="image/*" {...form.register(k)} />
                  ) : (
                    <input
                      {...form.register(k)}
                      type={
                        typeof sample[k] === "number"
                          ? "number"
                          : ["start", "due"].includes(k)
                            ? "date"
                            : "text"
                      }
                      min={0}
                      max={
                        [
                          "progress",
                          "quality",
                          "timeliness",
                          "costRating",
                        ].includes(k)
                          ? 100
                          : undefined
                      }
                    />
                  )}
                </label>
              ))}
              <div className="row">
                <button className="primary">Save</button>
                <button type="button" onClick={() => A(null)}>
                  Cancel
                </button>
              </div>
            </article>
          </form>
        )}
        <div className="grid3">
          {!records.length && "No matching records"}
          {records.map((r) => (
            <article key={r.id}>
              <h3>{r.name}</h3>
              {fields(r)
                .slice(1)
                .filter((k) => k !== "photo")
                .map((k) => (
                  <label key={k}>
                    {k}
                    <b>{show(r, k)}</b>
                  </label>
                ))}
              {r.photo && <img src={r.photo} />}
              {page === "Contractors" && (
                <p>
                  Score{" "}
                  {Math.round((r.quality + r.timeliness + r.costRating) / 3)}
                  /100 · Paid{" "}
                  {money(sum(paid.filter((i) => i.contractor === r.id)))} ·{" "}
                  {tasks
                    .filter((t) => t.contractor === r.id)
                    .map((t) => t.name)
                    .join(", ")}
                </p>
              )}
              {page === "Projects" && (
                <button
                  onClick={() => {
                    save({ project: r.id });
                    open("Overview");
                  }}
                >
                  Open project
                </button>
              )}
              {can && (
                <div className="row">
                  <button onClick={() => begin(r)}>Edit</button>
                  {manager && (
                    <button
                      onClick={() => {
                        if (
                          r.id === project ||
                          rows.some((t) =>
                            Object.keys(ref).some((k) => t[k] === r.id),
                          )
                        )
                          return N("Active or linked record");
                        if (
                          confirm(
                            "Delete record and project contents if applicable?",
                          )
                        )
                          save({
                            rows: rows.filter(
                              (t) => t.id !== r.id && t.project !== r.id,
                            ),
                          });
                      }}
                    >
                      Delete
                    </button>
                  )}
                  {r.status === "Pending" && (
                    <button
                      onClick={() => update({ ...r, status: "Approved" })}
                    >
                      Approve
                    </button>
                  )}
                  {page === "Materials" && (
                    <button
                      onClick={() =>
                        update({ ...r, requested: r.requested + 50 })
                      }
                    >
                      Request 50
                    </button>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      </>
    );
  }
  if (page === "Operations")
    return (
      <Suspense
        fallback={
          <div
            style={{
              background: "#746554 url(/operations/atrium.webp) center / cover",
              height: "100dvh",
            }}
          />
        }
      >
        <Operations alerts={alerts} allowed={allowed} />
      </Suspense>
    );
  return (
    <main className={night ? "night" : ""}>
      <header>
        <button className="brand" onClick={() => go("/")}>
          <Layers />
          Neev
        </button>
        {hero && (
          <nav>
            <a className="active" onClick={() => window.scrollTo(0, 0)}>
              Home
            </a>
            <a
              onClick={() => document.querySelector("footer").scrollIntoView()}
            >
              Features
            </a>
            <a
              onClick={() => {
                document.querySelector("footer").scrollIntoView();
                X(true);
              }}
            >
              3D experience
            </a>
            <a href="#/Operations">Site Operations</a>
          </nav>
        )}
        {!hero && role && page !== "Login" && (
          <>
            <button onClick={() => M(!menu)}>
              <Menu /> {page}
            </button>
            {page === "Overview" && (
              <button className="primary" onClick={() => open("Operations")}>
                <Building2 />
                Site Operations
              </button>
            )}
            <select
              value={project}
              onChange={(e) => {
                save({ project: e.target.value });
                reset();
                A(null);
              }}
            >
              {list("Projects").map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            {[
              [Search, "Search"],
              [Bell, "Alerts"],
              [Settings, "Settings"],
            ].map(([I, p]: any) => (
              <button key={p} title={p} onClick={() => open(p)}>
                <I />
              </button>
            ))}
          </>
        )}
        <button title="Switch theme" onClick={() => save({ night: !night })}>
          {night ? <Sun /> : <Moon />}
        </button>
        {hero && demo}
      </header>
      {menu && (
        <article className="menu">
          <button onClick={() => open("Operations")}>Site Operations</button>
          {allowed.map((p) => (
            <button
              key={p}
              onClick={() => {
                open(p);
                M(false);
              }}
            >
              {p}
            </button>
          ))}
        </article>
      )}
      {hero ? (
        <>
          <div className="build-scroll">
            <section>
              {scene}
              {tools}
              <motion.div
                className="copy"
                initial={reduce ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <small>
                  <span /> CONSTRUCTION MANAGEMENT
                </small>
                <h1>
                  See your entire
                  <br />
                  project, live,
                  <br />
                  <em>in 3D.</em>
                </h1>
                <p>
                  Track progress, coordinate contractors and manage costs in one
                  interactive site model.
                </p>
                <div className="row">
                  {demo}
                  <button
                    className="glass"
                    onClick={() => {
                      if (!role) save({ role: roles[0] });
                      open("Operations");
                    }}
                  >
                    <Box /> Explore site
                  </button>
                </div>
              </motion.div>
              <article className="badge">
                <small>
                  <span /> LIVE SITE
                </small>
                <h3>{proj.name}</h3>
                {progress}% complete
                <progress value={progress} max="100" />
              </article>
              <button
                className="hint row"
                onClick={() =>
                  document.querySelector("footer").scrollIntoView()
                }
              >
                <Mouse /> Scroll to assemble
              </button>
            </section>
          </div>
          <footer className="grid3">
            {[
              [
                Building2,
                "Live construction",
                "Inspect each floor and follow its timeline.",
              ],
              [
                ChartNoAxesCombined,
                "Project control",
                "Track crews, costs and shortages.",
              ],
              [
                Armchair,
                "Interior Studio",
                "Arrange furniture and approve finishes.",
              ],
            ].map(([I, t, d]: any, i) => (
              <motion.article
                key={t}
                initial={reduce ? false : { opacity: 0, y: 32 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.52, delay: i * 0.1 }}
                viewport={{ once: true }}
              >
                <I />
                <h3>{t}</h3>
                {d}
                <button
                  onClick={() => {
                    save({ role: roles[i] });
                    open(["Overview", "Tasks", "Studio"][i]);
                  }}
                >
                  Explore <ArrowRight />
                </button>
              </motion.article>
            ))}
          </footer>
        </>
      ) : (
        <div className="wrap" key={page}>
          {!role || page === "Login" ? (
            <article>
              <small>DEMO WORKSPACE</small>
              <h2>Choose your role</h2>
              {roles.map((r) => (
                <button
                  key={r}
                  onClick={() => {
                    save({ role: r });
                    open("Overview");
                  }}
                >
                  {r}
                  <ArrowRight />
                </button>
              ))}
            </article>
          ) : (
            <>
              <small>
                {role} / {proj.city}
              </small>
              <div className="title-line">
                <h2>{page}</h2>
                {[
                  "Overview",
                  "Tasks",
                  "Sites",
                  "Projects",
                  "Workers",
                  "Issues",
                  "Materials",
                ].includes(page) && <ProjectTools key={project} />}
              </div>
              {content}
            </>
          )}
        </div>
      )}
      {toast && <article className="toast">{toast}</article>}
    </main>
  );
}
createRoot(document.querySelector("#root")!).render(
  <HashRouter>
    <App />
  </HashRouter>,
);
function Counter({ value }) {
  const reduced = useReducedMotion();
  let [n, set] = S(0);
  E(() => {
    if (reduced) {
      set(parseInt(value));
      return;
    }
    let i = 0,
      id = setInterval(() => {
        set(Math.round((parseInt(value) * ++i) / 16));
        if (i === 16) clearInterval(id);
      }, 24);
    return () => clearInterval(id);
  }, [value, reduced]);
  return (
    <h2>
      {n}
      {String(value).includes("%") ? "%" : ""}
    </h2>
  );
}
