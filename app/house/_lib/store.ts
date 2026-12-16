import { create } from "zustand";
import { persist } from "zustand/middleware";
import { newId, type HouseObject, type ObjectType } from "./catalog";
import { buildDemoHouse } from "./demo";

export type ViewMode = "3d" | "blueprint";
export type Tool = { kind: "select" } | { kind: "wall" } | { kind: "place"; type: ObjectType };
export type TransformMode = "translate" | "rotate";

const HISTORY_LIMIT = 100;

type DesignerStore = {
  objects: HouseObject[];
  past: HouseObject[][];
  future: HouseObject[][];
  selectedId: string | null;
  view: ViewMode;
  tool: Tool;
  transformMode: TransformMode;
  snap: boolean;

  setView: (view: ViewMode) => void;
  setTool: (tool: Tool) => void;
  setTransformMode: (mode: TransformMode) => void;
  setSnap: (snap: boolean) => void;
  select: (id: string | null) => void;

  add: (obj: HouseObject, select?: boolean) => void;
  update: (id: string, patch: Partial<HouseObject>) => void;
  /** Saves an undo point without changing anything; pair with `updateLive`. */
  checkpoint: () => void;
  /** Updates without recording history (for continuous edits like color dragging). */
  updateLive: (id: string, patch: Partial<HouseObject>) => void;
  remove: (id: string) => void;
  duplicate: (id: string) => void;
  replaceAll: (objects: HouseObject[]) => void;
  undo: () => void;
  redo: () => void;
};

export const useDesigner = create<DesignerStore>()(
  persist(
    (set, get) => {
      /** Applies a change to `objects` and records the previous state for undo. */
      const commit = (next: HouseObject[], extra: Partial<DesignerStore> = {}) =>
        set((s) => ({
          objects: next,
          past: [...s.past, s.objects].slice(-HISTORY_LIMIT),
          future: [],
          ...extra,
        }));

      return {
        objects: buildDemoHouse(),
        past: [],
        future: [],
        selectedId: null,
        view: "3d",
        tool: { kind: "select" },
        transformMode: "translate",
        snap: true,

        setView: (view) => set({ view }),
        setTool: (tool) => set({ tool }),
        setTransformMode: (transformMode) => set({ transformMode }),
        setSnap: (snap) => set({ snap }),
        select: (selectedId) => set({ selectedId }),

        add: (obj, select = true) =>
          commit([...get().objects, obj], select ? { selectedId: obj.id } : {}),
        update: (id, patch) =>
          commit(get().objects.map((o) => (o.id === id ? { ...o, ...patch } : o))),
        checkpoint: () => commit(get().objects),
        updateLive: (id, patch) =>
          set((s) => ({ objects: s.objects.map((o) => (o.id === id ? { ...o, ...patch } : o)) })),
        remove: (id) =>
          commit(
            get().objects.filter((o) => o.id !== id),
            get().selectedId === id ? { selectedId: null } : {},
          ),
        duplicate: (id) => {
          const src = get().objects.find((o) => o.id === id);
          if (!src) return;
          const copy: HouseObject = {
            ...src,
            id: newId(),
            name: `${src.name} copy`,
            position: [src.position[0] + 0.5, src.position[1], src.position[2] + 0.5],
          };
          commit([...get().objects, copy], { selectedId: copy.id });
        },
        replaceAll: (objects) => commit(objects, { selectedId: null }),

        undo: () =>
          set((s) => {
            const prev = s.past[s.past.length - 1];
            if (!prev) return s;
            return {
              objects: prev,
              past: s.past.slice(0, -1),
              future: [s.objects, ...s.future],
              selectedId: prev.some((o) => o.id === s.selectedId) ? s.selectedId : null,
            };
          }),
        redo: () =>
          set((s) => {
            const next = s.future[0];
            if (!next) return s;
            return {
              objects: next,
              past: [...s.past, s.objects],
              future: s.future.slice(1),
              selectedId: next.some((o) => o.id === s.selectedId) ? s.selectedId : null,
            };
          }),
      };
    },
    {
      name: "house-designer",
      partialize: (s) => ({ objects: s.objects, view: s.view, snap: s.snap }),
    },
  ),
);
