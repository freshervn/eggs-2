import { SEED_CATALOG, type Product } from "../_data/catalog";
import {
  DEFAULT_FLOORS,
  STORE_FLOOR,
  type FloorPlan,
  type FloorSlot,
} from "../_data/floor";

export type Placement = {
  code: string;
  floorId: string;
  slotId: string;
  placedAt: number;
};

export type ShelfcodeState = {
  catalog: Product[];
  floors: FloorPlan[];
  activeFloorId: string;
  placements: Placement[];
};

export const STORAGE_KEY = "shelfcode.v5";
const LEGACY_KEYS = ["shelfcode.v4", "shelfcode.v3", "shelfcode.v2"];

export function defaultState(): ShelfcodeState {
  return {
    catalog: SEED_CATALOG,
    floors: structuredClone(DEFAULT_FLOORS),
    activeFloorId: STORE_FLOOR.id,
    placements: [
      {
        code: "8934567890701",
        floorId: "cua-hang",
        slotId: "produce-1",
        placedAt: Date.now() - 86_400_000,
      },
      {
        code: "8934567890001",
        floorId: "cua-hang",
        slotId: "dairy-1",
        placedAt: Date.now() - 50_000_000,
      },
      {
        code: "8934567890301",
        floorId: "cua-hang",
        slotId: "aisle-b-1",
        placedAt: Date.now() - 20_000_000,
      },
      {
        code: "8934567890602",
        floorId: "cua-hang",
        slotId: "aisle-c-2",
        placedAt: Date.now() - 10_000_000,
      },
      {
        code: "8934567890401",
        floorId: "cua-hang",
        slotId: "aisle-d-1",
        placedAt: Date.now() - 5_000_000,
      },
      {
        code: "8934567890201",
        floorId: "kho",
        slotId: "kho-mi-an-lien",
        placedAt: Date.now() - 4_000_000,
      },
      {
        code: "8934567890303",
        floorId: "kho",
        slotId: "kho-tang-luc",
        placedAt: Date.now() - 3_500_000,
      },
      {
        code: "8934567890402",
        floorId: "kho",
        slotId: "kho-nuoc-xa",
        placedAt: Date.now() - 3_000_000,
      },
      {
        code: "8934567890202",
        floorId: "san",
        slotId: "san-ctn-1",
        placedAt: Date.now() - 2_000_000,
      },
    ],
  };
}

function migrateLegacy(raw: string): ShelfcodeState | null {
  try {
    const parsed = JSON.parse(raw) as {
      catalog?: Product[];
      placements?: Array<{ code: string; slotId: string; placedAt: number }>;
    };
    const base = defaultState();
    return {
      ...base,
      catalog:
        Array.isArray(parsed.catalog) && parsed.catalog.length > 0
          ? parsed.catalog
          : base.catalog,
      placements: Array.isArray(parsed.placements)
        ? parsed.placements.map((p) => ({
            code: p.code,
            floorId: "cua-hang",
            slotId: p.slotId,
            placedAt: p.placedAt,
          }))
        : base.placements,
    };
  } catch {
    return null;
  }
}

export function readState(): ShelfcodeState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ShelfcodeState>;
      const floors =
        Array.isArray(parsed.floors) && parsed.floors.length > 0
          ? parsed.floors
          : structuredClone(DEFAULT_FLOORS);
      const activeFloorId =
        typeof parsed.activeFloorId === "string" &&
        floors.some((f) => f.id === parsed.activeFloorId)
          ? parsed.activeFloorId
          : floors[0].id;
      return {
        catalog:
          Array.isArray(parsed.catalog) && parsed.catalog.length > 0
            ? parsed.catalog
            : SEED_CATALOG,
        floors,
        activeFloorId,
        placements: Array.isArray(parsed.placements) ? parsed.placements : [],
      };
    }

    for (const key of LEGACY_KEYS) {
      const legacy = window.localStorage.getItem(key);
      if (!legacy) continue;
      // v3 đã có multi-floor: giữ catalog/placements cửa hàng, gắn layout Kho+Sân mới.
      try {
        const parsed = JSON.parse(legacy) as Partial<ShelfcodeState>;
        if (Array.isArray(parsed.floors) && parsed.floors.length > 0) {
          const base = defaultState();
          const savedStore = parsed.floors.find((f) => f.id === "cua-hang");
          const floors = structuredClone(DEFAULT_FLOORS).map((floor) =>
            floor.id === "cua-hang" && savedStore ? savedStore : floor,
          );
          const storePlacements = Array.isArray(parsed.placements)
            ? parsed.placements.filter((p) => p.floorId === "cua-hang")
            : [];
          const next: ShelfcodeState = {
            catalog:
              Array.isArray(parsed.catalog) && parsed.catalog.length > 0
                ? parsed.catalog
                : base.catalog,
            floors,
            activeFloorId: STORE_FLOOR.id,
            placements: [
              ...storePlacements,
              ...base.placements.filter((p) => p.floorId !== "cua-hang"),
            ],
          };
          writeState(next);
          return next;
        }
      } catch {
        // fall through
      }
      const migrated = migrateLegacy(legacy);
      if (migrated) {
        writeState(migrated);
        return migrated;
      }
    }
    return defaultState();
  } catch {
    return defaultState();
  }
}

export function writeState(state: ShelfcodeState) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function upsertProduct(
  state: ShelfcodeState,
  product: Product,
): ShelfcodeState {
  const existing = state.catalog.findIndex((p) => p.code === product.code);
  const catalog =
    existing >= 0
      ? state.catalog.map((p, i) => (i === existing ? product : p))
      : [...state.catalog, product];
  return { ...state, catalog };
}

export function placeProduct(
  state: ShelfcodeState,
  code: string,
  floorId: string,
  slotId: string,
): ShelfcodeState {
  const without = state.placements.filter((p) => p.code !== code);
  return {
    ...state,
    placements: [...without, { code, floorId, slotId, placedAt: Date.now() }],
  };
}

export function removePlacement(
  state: ShelfcodeState,
  code: string,
): ShelfcodeState {
  return {
    ...state,
    placements: state.placements.filter((p) => p.code !== code),
  };
}

export function setActiveFloor(
  state: ShelfcodeState,
  floorId: string,
): ShelfcodeState {
  if (!state.floors.some((f) => f.id === floorId)) return state;
  return { ...state, activeFloorId: floorId };
}

export function updateFloor(
  state: ShelfcodeState,
  floorId: string,
  patch: Partial<Pick<FloorPlan, "name" | "cols" | "rows" | "slots">>,
): ShelfcodeState {
  return {
    ...state,
    floors: state.floors.map((f) =>
      f.id === floorId ? { ...f, ...patch } : f,
    ),
  };
}

export function upsertSlot(
  state: ShelfcodeState,
  floorId: string,
  slot: FloorSlot,
): ShelfcodeState {
  return {
    ...state,
    floors: state.floors.map((f) => {
      if (f.id !== floorId) return f;
      const idx = f.slots.findIndex((s) => s.id === slot.id);
      const slots =
        idx >= 0
          ? f.slots.map((s, i) => (i === idx ? slot : s))
          : [...f.slots, slot];
      return { ...f, slots };
    }),
  };
}

export function deleteSlot(
  state: ShelfcodeState,
  floorId: string,
  slotId: string,
): ShelfcodeState {
  return {
    ...state,
    floors: state.floors.map((f) =>
      f.id !== floorId
        ? f
        : { ...f, slots: f.slots.filter((s) => s.id !== slotId) },
    ),
    placements: state.placements.filter(
      (p) => !(p.floorId === floorId && p.slotId === slotId),
    ),
  };
}

export function resizeFloor(
  state: ShelfcodeState,
  floorId: string,
  cols: number,
  rows: number,
): ShelfcodeState {
  const nextCols = Math.min(14, Math.max(4, cols));
  const nextRows = Math.min(12, Math.max(3, rows));
  const floor = state.floors.find((f) => f.id === floorId);
  if (!floor) return state;
  const slots = floor.slots.filter(
    (s) => s.col + s.w <= nextCols && s.row + s.h <= nextRows,
  );
  const keptIds = new Set(slots.map((s) => s.id));
  return {
    ...state,
    floors: state.floors.map((f) =>
      f.id === floorId ? { ...f, cols: nextCols, rows: nextRows, slots } : f,
    ),
    placements: state.placements.filter(
      (p) =>
        p.floorId !== floorId || keptIds.has(p.slotId),
    ),
  };
}
