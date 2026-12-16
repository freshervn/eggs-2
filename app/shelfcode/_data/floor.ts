export type ZoneId =
  | "entrance"
  | "produce"
  | "dairy"
  | "meat"
  | "bakery"
  | "aisle-a"
  | "aisle-b"
  | "aisle-c"
  | "aisle-d"
  | "checkout";

export type FloorSlot = {
  id: string;
  zoneId: ZoneId;
  label: string;
  /** Grid position on the floor plan (0-based). */
  col: number;
  row: number;
  w: number;
  h: number;
};

export type FloorZone = {
  id: ZoneId;
  name: string;
  short: string;
  tone: string;
};

export const FLOOR_ZONES: FloorZone[] = [
  { id: "entrance", name: "Entrance", short: "IN", tone: "#5b7c8d" },
  { id: "produce", name: "Produce", short: "PR", tone: "#3f8f5a" },
  { id: "dairy", name: "Dairy coolers", short: "DY", tone: "#4a7eb5" },
  { id: "meat", name: "Meat & seafood", short: "MT", tone: "#b85a4a" },
  { id: "bakery", name: "Bakery", short: "BK", tone: "#c4923a" },
  { id: "aisle-a", name: "Aisle A · Dry goods", short: "A", tone: "#2f6f6a" },
  { id: "aisle-b", name: "Aisle B · Drinks", short: "B", tone: "#2f6f6a" },
  { id: "aisle-c", name: "Aisle C · Snacks", short: "C", tone: "#2f6f6a" },
  { id: "aisle-d", name: "Aisle D · Household", short: "D", tone: "#2f6f6a" },
  { id: "checkout", name: "Checkout", short: "OUT", tone: "#6b5b4a" },
];

/** Store floor slots — designed for a phone-wide map. */
export const FLOOR_SLOTS: FloorSlot[] = [
  { id: "entrance-1", zoneId: "entrance", label: "Door", col: 0, row: 0, w: 2, h: 1 },
  { id: "produce-1", zoneId: "produce", label: "Fruit", col: 2, row: 0, w: 2, h: 1 },
  { id: "produce-2", zoneId: "produce", label: "Veg", col: 4, row: 0, w: 2, h: 1 },
  { id: "bakery-1", zoneId: "bakery", label: "Bakery", col: 6, row: 0, w: 2, h: 1 },

  { id: "dairy-1", zoneId: "dairy", label: "Milk", col: 0, row: 1, w: 1, h: 3 },
  { id: "aisle-a-1", zoneId: "aisle-a", label: "A1", col: 2, row: 1, w: 1, h: 1 },
  { id: "aisle-a-2", zoneId: "aisle-a", label: "A2", col: 3, row: 1, w: 1, h: 1 },
  { id: "aisle-b-1", zoneId: "aisle-b", label: "B1", col: 4, row: 1, w: 1, h: 1 },
  { id: "aisle-b-2", zoneId: "aisle-b", label: "B2", col: 5, row: 1, w: 1, h: 1 },
  { id: "meat-1", zoneId: "meat", label: "Meat", col: 7, row: 1, w: 1, h: 3 },

  { id: "aisle-a-3", zoneId: "aisle-a", label: "A3", col: 2, row: 2, w: 1, h: 1 },
  { id: "aisle-a-4", zoneId: "aisle-a", label: "A4", col: 3, row: 2, w: 1, h: 1 },
  { id: "aisle-b-3", zoneId: "aisle-b", label: "B3", col: 4, row: 2, w: 1, h: 1 },
  { id: "aisle-b-4", zoneId: "aisle-b", label: "B4", col: 5, row: 2, w: 1, h: 1 },

  { id: "aisle-c-1", zoneId: "aisle-c", label: "C1", col: 2, row: 3, w: 1, h: 1 },
  { id: "aisle-c-2", zoneId: "aisle-c", label: "C2", col: 3, row: 3, w: 1, h: 1 },
  { id: "aisle-d-1", zoneId: "aisle-d", label: "D1", col: 4, row: 3, w: 1, h: 1 },
  { id: "aisle-d-2", zoneId: "aisle-d", label: "D2", col: 5, row: 3, w: 1, h: 1 },

  { id: "dairy-2", zoneId: "dairy", label: "Yogurt", col: 0, row: 4, w: 2, h: 1 },
  { id: "aisle-c-3", zoneId: "aisle-c", label: "C3", col: 2, row: 4, w: 1, h: 1 },
  { id: "aisle-c-4", zoneId: "aisle-c", label: "C4", col: 3, row: 4, w: 1, h: 1 },
  { id: "aisle-d-3", zoneId: "aisle-d", label: "D3", col: 4, row: 4, w: 1, h: 1 },
  { id: "aisle-d-4", zoneId: "aisle-d", label: "D4", col: 5, row: 4, w: 1, h: 1 },
  { id: "checkout-1", zoneId: "checkout", label: "Till 1", col: 6, row: 4, w: 1, h: 1 },
  { id: "checkout-2", zoneId: "checkout", label: "Till 2", col: 7, row: 4, w: 1, h: 1 },
];

export const FLOOR_COLS = 8;
export const FLOOR_ROWS = 5;

export function zoneById(id: ZoneId): FloorZone {
  return FLOOR_ZONES.find((z) => z.id === id) ?? FLOOR_ZONES[0];
}

export function slotById(id: string): FloorSlot | undefined {
  return FLOOR_SLOTS.find((s) => s.id === id);
}
