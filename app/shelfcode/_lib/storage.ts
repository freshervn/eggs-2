import { SEED_CATALOG, type Product } from "../_data/catalog";

export type Placement = {
  code: string;
  slotId: string;
  placedAt: number;
};

export type ShelfcodeState = {
  catalog: Product[];
  placements: Placement[];
};

export const STORAGE_KEY = "shelfcode.v1";

export function defaultState(): ShelfcodeState {
  return {
    catalog: SEED_CATALOG,
    placements: [
      { code: "8934567890701", slotId: "produce-1", placedAt: Date.now() - 86_400_000 },
      { code: "8934567890001", slotId: "dairy-1", placedAt: Date.now() - 50_000_000 },
      { code: "8934567890301", slotId: "aisle-b-1", placedAt: Date.now() - 20_000_000 },
      { code: "8934567890602", slotId: "aisle-c-2", placedAt: Date.now() - 10_000_000 },
      { code: "8934567890401", slotId: "aisle-d-1", placedAt: Date.now() - 5_000_000 },
    ],
  };
}

export function readState(): ShelfcodeState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<ShelfcodeState>;
    const catalog =
      Array.isArray(parsed.catalog) && parsed.catalog.length > 0
        ? parsed.catalog
        : SEED_CATALOG;
    const placements = Array.isArray(parsed.placements) ? parsed.placements : [];
    return { catalog, placements };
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
  slotId: string,
): ShelfcodeState {
  const without = state.placements.filter((p) => p.code !== code);
  return {
    ...state,
    placements: [...without, { code, slotId, placedAt: Date.now() }],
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
