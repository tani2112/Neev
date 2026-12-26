import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  ClipboardList,
  HardHat,
  History,
  Armchair,
  ChevronRight,
  Plus,
  X,
  Check,
  ArrowUpRight,
} from "lucide-react";
import { day, money, roles, useData, type Row } from "./data";
import { createPortal } from "react-dom";

export default function ProjectTools({ compact = false }) {
  const {
    rows,
    project,
    role,
    save,
    historyLog = [],
    recentTask = {},
    night,
  } = useData();
  const manager = !role || role === roles[0],
    client = role === roles[2];
  const list = (kind: string): Row[] =>
    rows.filter((r) => r.project === project && r.kind === kind);
  const tasks = list("Tasks"),
    crew = list("Workers"),
    supplies = list("Materials"),
    vendors = list("Contractors");
  const proj = rows.find((r) => r.id === project);
  const events = historyLog.filter((e) => e.project === project);
  const go = useNavigate();
  const [panel, show] = useState(""),
    [error, notify] = useState(""),
    [message, finish] = useState("");
  const [taskId, choose] = useState("");
  const task = tasks.find((t) => t.id === taskId);
  const material = supplies.find((m) => m.id === task?.material);
  const modal = useRef<HTMLDialogElement>(null);
  function jump(p: string) {
    if (!role) save({ role: roles[0] });
    show("");
    go("/" + p);
  }
  function open(title: string) {
    choose(
      tasks.find((t) => t.id === recentTask[project])?.id ||
        tasks.find((t) => t.progress < 100)?.id ||
        tasks[0]?.id ||
        "",
    );
    notify("");
    finish("");
    show(title);
  }
  useEffect(() => {
    if (panel) modal.current?.showModal();
  }, [panel]);
  useEffect(() => {
    if (!message) return;
    show("");
    const timer = setTimeout(() => finish(""), 2600);
    return () => clearTimeout(timer);
  }, [message]);
  const link = (name: string) => (
    <button onClick={() => jump(name)}>
      {name}
      <ArrowUpRight />
    </button>
  );
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const value = (k: string) => String(form.get(k) || "").trim();
    const num = (k: string) => Number(value(k));
    if (panel === "Plan work" && manager) {
      if (!value("name") || value("due") < value("start"))
        return notify("Check the task name and dates");
      const next = {
        ...task,
        id: task?.id || crypto.randomUUID(),
        kind: "Tasks",
        project,
        name: value("name"),
        floor: num("floor"),
        start: value("start"),
        due: value("due"),
        contractor: value("contractor"),
        quantity: num("quantity"),
        material: value("material"),
        dependency: task?.dependency || "",
        type: task?.type || "Task",
        progress: task?.progress || 0,
      };
      save(
        {
          recentTask: { ...recentTask, [project]: next.id },
          rows: [
            ...rows
              .filter((r) => r.id !== next.id)
              .map((r) =>
                r.id === project ? { ...r, budget: num("budget") } : r,
              ),
            next,
          ],
        },
        "Plan saved · " +
          next.name +
          " · due " +
          next.due +
          " · " +
          money(num("budget")) +
          " budget",
      );
      finish("Plan saved for the site team");
    } else if (panel === "Site update" && task && !client) {
      const mat = supplies.find((m) => m.id === task.material),
        used = num("used");
      if (used > (mat?.stock || 0))
        return notify("Usage exceeds available stock");
      const changes = rows.map((r) => {
        if (r.id === task.id) return { ...r, progress: num("progress") };
        if (r.id === mat?.id)
          return { ...r, stock: r.stock - used, used: r.used + used };
        if (crew.some((c) => c.id === r.id))
          return {
            ...r,
            attendance: form.has("worker-" + r.id) ? "Present" : "Away",
          };
        return r;
      });
      const issue = value("issue");
      if (issue)
        changes.push({
          id: crypto.randomUUID(),
          kind: "Issues",
          name: issue,
          project,
          floor: task.floor,
          assignee: task.contractor,
          status: "Open",
          priority: value("priority"),
          photo: "",
        });
      const present = crew.filter((r) => form.has("worker-" + r.id)).length;
      save(
        { rows: changes, recentTask: { ...recentTask, [project]: task.id } },
        [
          task.name + " · " + num("progress") + "%",
          present + "/" + crew.length + " present",
          used ? used + " " + mat.name + " used" : "",
          issue ? "Issue · " + issue : "",
        ]
          .filter(Boolean)
          .join(" · "),
      );
      finish("Site update saved");
    }
  }
  const taskChoice = (
    <label>
      Task
      <select value={taskId} onChange={(e) => choose(e.target.value)}>
        {tasks.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
        {panel === "Plan work" && <option value="">+ New task</option>}
      </select>
    </label>
  );
  const options = (a: Row[]) =>
    a.map((r) => (
      <option key={r.id} value={r.id}>
        {r.name}
      </option>
    ));
  const tools = (
    <>
      {manager && (
        <button onClick={() => open("Plan work")}>
          <ClipboardList />
          Plan work
        </button>
      )}
      {!client && (
        <button onClick={() => open("Site update")}>
          <HardHat />
          Site update
        </button>
      )}
      {(manager || client) && (
        <button onClick={() => jump("Studio")}>
          <Armchair />
          Interior Studio
        </button>
      )}
      <button onClick={() => open("Activity")}>
        <History />
        Activity
      </button>
    </>
  );
  return (
    <>
      {compact ? (
        <button
          title="Project actions"
          aria-label="Project actions"
          onClick={() => open("Project actions")}
        >
          <Plus />
        </button>
      ) : (
        <div className="project-tools">{tools}</div>
      )}
      {createPortal(
        <>
          {message && (
            <div role="status" className="saved-note">
              <Check />
              {message}
            </div>
          )}
          {panel && (
            <dialog
              ref={modal}
              className={"project-drawer " + (night && !compact ? "dim" : "")}
              onCancel={() => show("")}
              onClick={(e) => {
                if (e.target === e.currentTarget) show("");
              }}
            >
              <div key={panel}>
                <div className="drawer-head">
                  <div>
                    <small>
                      {proj.name} · {role || roles[0]}
                    </small>
                    <h3>{panel}</h3>
                  </div>
                  <button aria-label="Close" onClick={() => show("")}>
                    <X />
                  </button>
                </div>
                {panel === "Project actions" && (
                  <div className="quick-links">{tools}</div>
                )}
                {panel === "Activity" && (
                  <div className="updates-list">
                    {events.length ? (
                      events.map((e) => (
                        <div key={e.id}>
                          <b>{e.text}</b>
                          <span>
                            {e.role} · {new Date(e.at).toLocaleString("en-IN")}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p>Changes to this project will appear here.</p>
                    )}
                  </div>
                )}
                {error && <p role="alert">{error}</p>}
                {panel === "Plan work" &&
                  manager &&
                  (!vendors.length || !supplies.length ? (
                    <>
                      <p>
                        Add a contractor and material before assigning work.
                      </p>
                      {link("Contractors")}
                      {link("Materials")}
                    </>
                  ) : (
                    <form key={taskId} onSubmit={submit}>
                      {taskChoice}
                      <div className="entry-fields">
                        <label>
                          Task name
                          <input
                            name="name"
                            required
                            defaultValue={task?.name}
                          />
                        </label>
                        <label>
                          Project budget (₹)
                          <input
                            name="budget"
                            type="number"
                            min="1"
                            required
                            defaultValue={proj.budget}
                          />
                        </label>
                        <label>
                          Start
                          <input
                            name="start"
                            type="date"
                            required
                            defaultValue={task?.start || day()}
                          />
                        </label>
                        <label>
                          Deadline
                          <input
                            name="due"
                            type="date"
                            required
                            defaultValue={task?.due || day(14)}
                          />
                        </label>
                        <label>
                          Contractor
                          <select
                            required
                            name="contractor"
                            defaultValue={task?.contractor}
                          >
                            {options(vendors)}
                          </select>
                        </label>
                        <label>
                          Floor
                          <select name="floor" defaultValue={task?.floor}>
                            {[1, 2, 3, 4, 5].map((n) => (
                              <option key={n}>{n}</option>
                            ))}
                          </select>
                        </label>
                        <label>
                          Material
                          <select
                            required
                            name="material"
                            defaultValue={task?.material}
                          >
                            {options(supplies)}
                          </select>
                        </label>
                        <label>
                          Required quantity
                          <input
                            name="quantity"
                            type="number"
                            required
                            min="0"
                            defaultValue={task?.quantity ?? 1}
                          />
                        </label>
                      </div>
                      <div className="row">
                        <button className="primary">
                          Save plan <ChevronRight />
                        </button>
                        <button
                          type="button"
                          disabled={!taskId}
                          onClick={() => choose("")}
                        >
                          <Plus />
                          New task
                        </button>
                      </div>
                    </form>
                  ))}
                {panel === "Site update" &&
                  !client &&
                  (!tasks.length ? (
                    <p>Assign a task before sending site updates.</p>
                  ) : (
                    <form key={taskId} onSubmit={submit}>
                      {taskChoice}
                      {task && (
                        <>
                          <div className="entry-fields">
                            <label>
                              Progress (%)
                              <input
                                required
                                name="progress"
                                type="number"
                                min="0"
                                max="100"
                                defaultValue={task.progress}
                              />
                            </label>
                            {material && (
                              <label>
                                Used · {material.name}
                                <input
                                  aria-label="Material used"
                                  required
                                  name="used"
                                  type="number"
                                  min="0"
                                  max={material.stock}
                                  defaultValue="0"
                                />
                              </label>
                            )}
                          </div>
                          <details open>
                            <summary>Attendance · mark present</summary>
                            <div className="team">
                              {crew.map((r) => (
                                <label key={r.id}>
                                  <input
                                    type="checkbox"
                                    name={"worker-" + r.id}
                                    defaultChecked={r.attendance === "Present"}
                                  />
                                  {r.name}
                                </label>
                              ))}
                              {!crew.length && "No workers assigned"}
                            </div>
                          </details>
                          <div className="entry-fields">
                            <label>
                              Issue (optional)
                              <input
                                name="issue"
                                placeholder="Describe an issue"
                              />
                            </label>
                            <label>
                              Priority
                              <select name="priority">
                                <option>Medium</option>
                                <option>High</option>
                                <option>Low</option>
                              </select>
                            </label>
                          </div>
                          <button className="primary">
                            Send update <ChevronRight />
                          </button>
                        </>
                      )}
                    </form>
                  ))}
              </div>
            </dialog>
          )}
        </>,
        document.body,
      )}
    </>
  );
}
