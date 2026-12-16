"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { CATALOG, CATALOG_BY_TYPE, type HouseObject } from "../_lib/catalog";
import { buildDemoHouse } from "../_lib/demo";
import { useDesigner } from "../_lib/store";
import Scene from "./Scene";

const GROUPS = ["Structure", "Openings", "Furniture", "Outdoor"] as const;

/** Arrow key → [dx, dz] on the floor plan (north / up is -Z). */
const ARROW_DIRECTIONS: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

function btn(active = false) {
  return `rounded-lg border px-2.5 py-1.5 text-xs font-medium transition disabled:opacity-40 ${
    active
      ? "border-amber-400 bg-amber-400/15 text-amber-200"
      : "border-slate-700 bg-slate-800/70 text-slate-200 hover:bg-slate-700"
  }`;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-b border-slate-800 p-3">
      <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{title}</h2>
      {children}
    </section>
  );
}

/** Uncontrolled number input that commits on blur / Enter (one undo step per edit). */
function NumberField({
  label,
  value,
  step = 0.05,
  min,
  onCommit,
}: {
  label: string;
  value: number;
  step?: number;
  min?: number;
  onCommit: (v: number) => void;
}) {
  const commit = (raw: string) => {
    const v = Number(raw);
    if (!Number.isFinite(v)) return;
    const next = min !== undefined ? Math.max(min, v) : v;
    if (next !== value) onCommit(next);
  };
  return (
    <label className="flex flex-col gap-1 text-[11px] text-slate-400">
      {label}
      <input
        key={value}
        type="number"
        step={step}
        defaultValue={Math.round(value * 1000) / 1000}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit((e.target as HTMLInputElement).value);
        }}
        className="w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-slate-100 outline-none focus:border-sky-500"
      />
    </label>
  );
}

function PropertiesPanel({ obj }: { obj: HouseObject }) {
  const { update, updateLive, checkpoint, remove, duplicate, select } = useDesigner.getState();
  const entry = CATALOG_BY_TYPE[obj.type];
  const sizeLabels = entry.sizeLabels ?? ["Width", "Height", "Depth"];
  const set = (patch: Partial<HouseObject>) => update(obj.id, patch);

  return (
    <>
      <Section title={`${entry.icon} ${entry.label}`}>
        <label className="flex flex-col gap-1 text-[11px] text-slate-400">
          Name
          <input
            key={obj.id + obj.name}
            defaultValue={obj.name}
            onBlur={(e) => e.target.value !== obj.name && set({ name: e.target.value })}
            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
            className="rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-sm text-slate-100 outline-none focus:border-sky-500"
          />
        </label>
      </Section>

      <Section title="Position (m)">
        <div className="grid grid-cols-3 gap-2">
          {(["X", "Elevation", "Z"] as const).map((label, i) => (
            <NumberField
              key={label}
              label={label}
              value={obj.position[i]}
              step={0.25}
              min={i === 1 ? 0 : undefined}
              onCommit={(v) => {
                const position = [...obj.position] as HouseObject["position"];
                position[i] = v;
                set({ position });
              }}
            />
          ))}
        </div>
        <div className="mt-2">
          <NumberField
            label="Rotation (°)"
            value={Math.round((obj.rotationY * 180) / Math.PI * 10) / 10}
            step={15}
            onCommit={(deg) => set({ rotationY: (deg * Math.PI) / 180 })}
          />
        </div>
      </Section>

      <Section title="Size (m)">
        <div className="grid grid-cols-3 gap-2">
          {sizeLabels.map((label, i) => (
            <NumberField
              key={label}
              label={label}
              value={obj.size[i]}
              min={0.02}
              onCommit={(v) => {
                const size = [...obj.size] as HouseObject["size"];
                size[i] = v;
                set({ size });
              }}
            />
          ))}
        </div>
        {obj.type === "floor" && (
          <p className="mt-2 text-xs text-slate-400">Area: {(obj.size[0] * obj.size[2]).toFixed(2)} m²</p>
        )}
      </Section>

      <Section title="Appearance">
        <div className="flex items-center gap-3">
          <input
            type="color"
            value={obj.color}
            onFocus={checkpoint}
            onChange={(e) => updateLive(obj.id, { color: e.target.value })}
            className="h-9 w-14 cursor-pointer rounded border border-slate-700 bg-transparent"
          />
          <span className="font-mono text-xs text-slate-400">{obj.color}</span>
        </div>
      </Section>

      <div className="flex flex-wrap gap-2 p-3">
        <button className={btn()} onClick={() => duplicate(obj.id)}>Duplicate</button>
        <button className={btn()} onClick={() => set({ hidden: !obj.hidden })}>{obj.hidden ? "Show" : "Hide"}</button>
        <button className={btn()} onClick={() => select(null)}>Deselect</button>
        <button
          className="rounded-lg border border-rose-700 bg-rose-900/40 px-2.5 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-800/60"
          onClick={() => remove(obj.id)}
        >
          Delete
        </button>
      </div>
    </>
  );
}

function toolHint(toolKind: string, blueprint: boolean) {
  if (toolKind === "wall")
    return "Click to start a wall, click again to finish (walls chain). Shift = straight. Esc / right-click to stop.";
  if (toolKind === "place") return "Click the ground to place. Hold Shift to place several. Esc to cancel.";
  return blueprint
    ? "Click an object to select · arrow keys to nudge (Shift = 1 m) · drag to pan · scroll to zoom"
    : "Click an object to select · arrow keys to nudge (Shift = 1 m) · drag to orbit · right-drag to pan";
}

export default function HouseDesigner() {
  const objects = useDesigner((s) => s.objects);
  const selectedId = useDesigner((s) => s.selectedId);
  const view = useDesigner((s) => s.view);
  const tool = useDesigner((s) => s.tool);
  const transformMode = useDesigner((s) => s.transformMode);
  const snap = useDesigner((s) => s.snap);
  const canUndo = useDesigner((s) => s.past.length > 0);
  const canRedo = useDesigner((s) => s.future.length > 0);
  const actions = useDesigner.getState();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const selected = objects.find((o) => o.id === selectedId);
  const blueprint = view === "blueprint";

  const stats = useMemo(() => {
    const floors = objects.filter((o) => o.type === "floor");
    const area = floors.reduce((sum, f) => sum + f.size[0] * f.size[2], 0);
    const wallLength = objects.filter((o) => o.type === "wall").reduce((sum, w) => sum + w.size[0], 0);
    return { rooms: floors.length, area, wallLength };
  }, [objects]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") return;
      const s = useDesigner.getState();
      const mod = e.metaKey || e.ctrlKey;
      const arrow = ARROW_DIRECTIONS[e.key];
      const target = s.objects.find((o) => o.id === s.selectedId);
      if (arrow && target && !mod) {
        e.preventDefault();
        const step = e.shiftKey ? 1 : s.snap ? 0.25 : 0.05;
        const [x, y, z] = target.position;
        const round = (v: number) => Math.round(v * 1000) / 1000;
        s.update(target.id, {
          position: [round(x + arrow[0] * step), y, round(z + arrow[1] * step)],
        });
      } else if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) s.redo();
        else s.undo();
      } else if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        s.redo();
      } else if (mod && e.key.toLowerCase() === "d" && s.selectedId) {
        e.preventDefault();
        s.duplicate(s.selectedId);
      } else if ((e.key === "Delete" || e.key === "Backspace") && s.selectedId) {
        s.remove(s.selectedId);
      } else if (e.key === "Escape") {
        if (s.tool.kind !== "select") s.setTool({ kind: "select" });
        else s.select(null);
      } else if (!mod && e.key.toLowerCase() === "w") {
        s.setTool({ kind: "wall" });
      } else if (!mod && e.key.toLowerCase() === "m") {
        s.setTransformMode("translate");
      } else if (!mod && e.key.toLowerCase() === "r") {
        s.setTransformMode("rotate");
      } else if (!mod && e.key.toLowerCase() === "v") {
        s.setView(s.view === "3d" ? "blueprint" : "3d");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const download = (href: string, filename: string) => {
    const a = document.createElement("a");
    a.href = href;
    a.download = filename;
    a.click();
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ version: 1, objects }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    download(url, "house-design.json");
    URL.revokeObjectURL(url);
  };

  const importJson = async (file: File) => {
    try {
      const data = JSON.parse(await file.text());
      const list = Array.isArray(data) ? data : data.objects;
      if (!Array.isArray(list)) throw new Error("No objects array");
      actions.replaceAll(list as HouseObject[]);
    } catch (err) {
      alert(`Could not import file: ${(err as Error).message}`);
    }
  };

  const exportPng = () => {
    const canvas = canvasRef.current;
    if (canvas) download(canvas.toDataURL("image/png"), blueprint ? "house-blueprint.png" : "house-3d.png");
  };

  return (
    <div className="flex h-dvh flex-col bg-slate-950 text-slate-100">
      <header className="flex flex-wrap items-center gap-2 border-b border-slate-800 bg-slate-900/80 px-3 py-2">
        <Link href="/" className={btn()}>← Home</Link>
        <h1 className="mr-2 text-sm font-semibold tracking-tight">House Designer</h1>

        <div className="flex overflow-hidden rounded-lg border border-slate-700">
          {(["3d", "blueprint"] as const).map((v) => (
            <button
              key={v}
              onClick={() => actions.setView(v)}
              className={`px-3 py-1.5 text-xs font-medium ${view === v ? "bg-sky-500 text-white" : "bg-slate-800/70 text-slate-300 hover:bg-slate-700"}`}
            >
              {v === "3d" ? "3D view" : "Blueprint"}
            </button>
          ))}
        </div>

        <div className="mx-1 h-6 w-px bg-slate-700" />
        <button className={btn(transformMode === "translate")} onClick={() => actions.setTransformMode("translate")} title="Move (M)">✥ Move</button>
        <button className={btn(transformMode === "rotate")} onClick={() => actions.setTransformMode("rotate")} title="Rotate (R)">⟳ Rotate</button>
        <button className={btn(snap)} onClick={() => actions.setSnap(!snap)} title="Snap to 25 cm grid / 15°">⊞ Snap</button>
        <div className="mx-1 h-6 w-px bg-slate-700" />
        <button className={btn()} disabled={!canUndo} onClick={actions.undo} title="Undo (Ctrl+Z)">↶ Undo</button>
        <button className={btn()} disabled={!canRedo} onClick={actions.redo} title="Redo (Ctrl+Shift+Z)">↷ Redo</button>

        <div className="ml-auto flex flex-wrap gap-2">
          <button
            className={btn()}
            onClick={() => confirm("Replace the current design with the demo house?") && actions.replaceAll(buildDemoHouse())}
          >
            Demo house
          </button>
          <button className={btn()} onClick={() => confirm("Clear everything?") && actions.replaceAll([])}>New</button>
          <button className={btn()} onClick={() => fileRef.current?.click()}>Import</button>
          <button className={btn()} onClick={exportJson}>Export JSON</button>
          <button className={btn()} onClick={exportPng}>Save PNG</button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) importJson(file);
              e.target.value = "";
            }}
          />
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <aside className="order-2 max-h-[40vh] overflow-y-auto border-slate-800 bg-slate-900/60 lg:order-1 lg:max-h-none lg:w-64 lg:shrink-0 lg:border-r">
          <Section title="Tools">
            <div className="grid grid-cols-2 gap-2">
              <button className={btn(tool.kind === "select")} onClick={() => actions.setTool({ kind: "select" })}>↖ Select</button>
              <button className={btn(tool.kind === "wall")} onClick={() => actions.setTool({ kind: "wall" })} title="W">▭ Draw walls</button>
            </div>
          </Section>

          {GROUPS.map((group) => (
            <Section key={group} title={group}>
              <div className="grid grid-cols-2 gap-2">
                {CATALOG.filter((c) => c.group === group).map((c) => {
                  const active = tool.kind === "place" && tool.type === c.type;
                  return (
                    <button
                      key={c.type}
                      className={`${btn(active)} flex items-center gap-1.5 text-left`}
                      onClick={() => actions.setTool(active ? { kind: "select" } : { kind: "place", type: c.type })}
                    >
                      <span className="w-4 text-center">{c.icon}</span>
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </Section>
          ))}

          <Section title={`Objects (${objects.length})`}>
            <ul className="flex flex-col gap-0.5">
              {objects.map((o) => (
                <li key={o.id} className="flex items-center gap-1">
                  <button
                    onClick={() => actions.select(o.id)}
                    className={`flex flex-1 items-center gap-2 truncate rounded px-2 py-1 text-left text-xs ${
                      o.id === selectedId ? "bg-amber-400/15 text-amber-200" : "text-slate-300 hover:bg-slate-800"
                    } ${o.hidden ? "opacity-40" : ""}`}
                  >
                    <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: o.color }} />
                    <span className="truncate">{o.name}</span>
                  </button>
                  <button
                    onClick={() => actions.update(o.id, { hidden: !o.hidden })}
                    className="rounded px-1.5 py-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                    title={o.hidden ? "Show" : "Hide"}
                  >
                    {o.hidden ? "◌" : "●"}
                  </button>
                </li>
              ))}
            </ul>
          </Section>
        </aside>

        <main className="relative order-1 min-h-[55vh] flex-1 lg:order-2 lg:min-h-0">
          <Scene canvasRef={canvasRef} />

          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3">
            <div className="rounded-full bg-slate-900/85 px-4 py-1.5 text-center text-xs text-slate-200 shadow-lg">
              {toolHint(tool.kind, blueprint)}
            </div>
          </div>

          {blueprint && (
            <div className="pointer-events-none absolute right-3 top-3 border-2 border-sky-100/80 bg-[#0b3a75]/90 font-mono text-[11px] text-sky-100">
              <div className="border-b border-sky-100/60 px-3 py-1.5 text-sm font-bold tracking-widest">FLOOR PLAN</div>
              <div className="grid grid-cols-2 gap-x-4 px-3 py-1.5">
                <span>Rooms</span><span className="text-right">{stats.rooms}</span>
                <span>Floor area</span><span className="text-right">{stats.area.toFixed(1)} m²</span>
                <span>Wall length</span><span className="text-right">{stats.wallLength.toFixed(1)} m</span>
                <span>Grid</span><span className="text-right">0.5 m</span>
              </div>
              <div className="border-t border-sky-100/60 px-3 py-1 text-[10px] opacity-80">
                N ↑ · {new Date().toLocaleDateString()}
              </div>
            </div>
          )}
        </main>

        {selected && (
          <aside className="order-3 max-h-[40vh] overflow-y-auto border-slate-800 bg-slate-900/60 lg:max-h-none lg:w-72 lg:shrink-0 lg:border-l">
            <PropertiesPanel key={selected.id} obj={selected} />
          </aside>
        )}
      </div>
    </div>
  );
}
