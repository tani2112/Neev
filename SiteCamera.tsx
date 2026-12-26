import { useEffect, useRef, useState } from "react";
import { areas, anchor, limit, home, zoneAt, type View } from "./siteModel";
type Engine = Awaited<ReturnType<typeof import("./SiteRenderer").createSite>>;
export function useCamera(initial: number) {
  const [{ w, h }, resize] = useState({ w: innerWidth, h: innerHeight });
  const [view, set] = useState<View>(home);
  const [angle, rotate] = useState<number | null>(null);
  const [ready, loaded] = useState(false);
  const [moving, move] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine>(null),
    animation = useRef<number>(0);
  const drag = useRef<{
    x: number;
    y: number;
    view: View;
    angle: number;
    dragged: boolean;
  }>(null);
  const visit = angle !== null;
  const fit = Math.max(w / 26.2, h / 18.7);
  const minZoom = Math.max(w / 36, h / 24) / fit;
  const pixels = fit * view.k;
  const point = anchor(view.area);
  const screenX = w / 2 + (point.x - view.x) * pixels;
  const screenY = h / 2 + (point.y - view.y) * pixels;
  const bounds = (v: View) => {
    const k = limit(v.k, minZoom, 2.8);
    const mx = Math.max(0, 18 - w / (fit * k * 2)),
      my = Math.max(0, 12 - h / (fit * k * 2));
    return { ...v, k, x: limit(v.x, -mx, mx), y: limit(v.y, -my, my) };
  };
  function fly(target: View, ms = 440) {
    cancelAnimationFrame(animation.current);
    const to = bounds(target);
    if (
      (visit && engine.current?.software) ||
      !ms ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      set(to);
      return;
    }
    const start = performance.now();
    const frame = (now: number) => {
      const t = limit((now - start) / ms, 0, 1);
      const ease = (a: number, b: number) => b + (a - b) * (1 - t) ** 3;
      set({
        area: to.area,
        k: ease(view.k, to.k),
        x: ease(view.x, to.x),
        y: ease(view.y, to.y),
      });
      if (t < 1) animation.current = requestAnimationFrame(frame);
    };
    animation.current = requestAnimationFrame(frame);
  }
  function reset() {
    rotate(null);
    fly(home);
  }
  function select(i: number, ms = 460) {
    const p = anchor(i);
    const k = visit ? 2 : 1.31;
    fly({ x: p.x, y: p.y + (w < 760 ? 1.65 : 0.13), k, area: i }, ms);
  }
  function zoom(d: number) {
    const k = limit(view.k * 1.19 ** d, minZoom, 2.8);
    fly(
      {
        ...view,
        k,
        x: point.x - ((point.x - view.x) * view.k) / k,
        y: point.y - ((point.y - view.y) * view.k) / k,
      },
      215,
    );
  }
  function pan(dx: number, dy: number) {
    fly(
      {
        ...view,
        x: view.x + (dx * w * 0.09) / pixels,
        y: view.y + (dy * h * 0.102) / pixels,
      },
      260,
    );
  }
  function pick(x: number, y: number) {
    const px = view.x + (x - w * 0.5) / pixels,
      py = view.y + (y - h * 0.5) / pixels;
    // Invert the projection onto the fit-out plane for no-WebGL browsers.
    const tx = 0.839 * px + (0.544 * py) / 0.573,
      ty = 0.544 * px - (0.839 * py) / 0.573;
    select(engine.current?.pick(x / w, y / h) ?? zoneAt(tx, ty));
  }
  useEffect(() => {
    const listener = () => {
      resize({ w: innerWidth, h: innerHeight });
    };
    window.addEventListener("resize", listener);
    if (initial >= 0) select(initial, 0);
    let active = true;
    const el = canvas.current!;
    const lost = () => {
      el.style.opacity = "0";
      loaded(false);
    };
    el.addEventListener("webglcontextlost", lost);
    if (
      el.getContext("webgl2", {
        antialias: false,
        powerPreference: "low-power",
      })
    ) {
      import("./SiteRenderer")
        .then((mod) => mod.createSite(el))
        .then((api) => {
          if (active) {
            engine.current = api;
            loaded(true);
          } else api.dispose();
        })
        .catch(lost);
    }
    return () => {
      active = false;
      engine.current?.dispose();
      cancelAnimationFrame(animation.current);
      window.removeEventListener("resize", listener);
      el.removeEventListener("webglcontextlost", lost);
    };
  }, []);
  useEffect(() => {
    set(bounds(view));
  }, [w, h]);
  useEffect(() => {
    if (!ready) return;
    const api = engine.current,
      el = canvas.current;
    const draw = () => {
      api.render(view, pixels, angle, w, h);
      el.style.opacity = "1";
    };
    if (!api.software) {
      draw();
      return;
    }
    if (!visit) el.style.opacity = "0";
    // SwiftShader can queue seconds of stale frames. Reuse the matching
    // camera plate while panning and resolve the mesh once motion settles.
    const id = setTimeout(draw, visit ? 65 : 115);
    return () => clearTimeout(id);
  }, [ready, view, pixels, angle, w, h]);
  const back = (
    <div
      className="op-scene"
      style={{
        backgroundImage: "url(/operations/atrium.webp)",
        backgroundSize: 36 * pixels + "px " + 24 * pixels + "px",
        backgroundPosition:
          w / 2 -
          (18 + view.x) * pixels +
          "px " +
          (h / 2 - (12 + view.y) * pixels) +
          "px",
      }}
      onWheel={(e) => {
        if (Math.abs(e.deltaY) > 2) zoom(-Math.sign(e.deltaY));
      }}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = {
          x: e.clientX,
          y: e.clientY,
          view,
          angle,
          dragged: false,
        };
        cancelAnimationFrame(animation.current);
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        const d = drag.current,
          dx = e.clientX - d.x,
          dy = e.clientY - d.y;
        if (!d.dragged && Math.hypot(dx, dy) < 5) return;
        d.dragged = true;
        move(true);
        if (visit && ready) rotate(d.angle - dx / 140);
        else
          set(
            bounds({
              ...d.view,
              x: d.view.x - dx / pixels,
              y: d.view.y - dy / pixels,
            }),
          );
      }}
      onPointerUp={(e) => {
        if (drag.current && !drag.current.dragged) pick(e.clientX, e.clientY);
        drag.current = null;
        move(false);
      }}
      onPointerCancel={() => {
        drag.current = null;
        move(false);
      }}
    >
      <canvas
        ref={canvas}
        aria-label="Palm Heights interactive site model"
        style={{ cursor: moving ? "grabbing" : "grab" }}
      />
    </div>
  );
  return {
    back,
    angle,
    visit,
    ready,
    view,
    reset,
    zoom,
    pan,
    select,
    fly,
    w,
    h,
    minZoom,
    screenX,
    screenY,
    pixels,
    enter: () => {
      rotate(0);
      fly({ ...point, area: view.area, k: 2.15 }, 0);
    },
    leave: () => {
      rotate(null);
      fly({ ...point, area: view.area, k: 1.31 });
    },
    rotate,
    onMap: (x: number, y: number) => {
      const tx = x * 30,
        ty = (y * 30 * 418) / 640;
      const nearest = areas.map((_, i) =>
        Math.hypot(tx - anchor(i).x, ty - anchor(i).y),
      );
      select(nearest.indexOf(Math.min(...nearest)));
    },
  };
}
