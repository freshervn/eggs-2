export type FloorSlot = {
  id: string;
  zoneId: string;
  label: string;
  col: number;
  row: number;
  w: number;
  h: number;
};

export type FloorZone = {
  id: string;
  name: string;
  short: string;
  tone: string;
};

export type FloorPlan = {
  id: string;
  name: string;
  cols: number;
  rows: number;
  slots: FloorSlot[];
};

/** Bảng màu khu vực dùng chung cho mọi mặt sàn. */
export const ZONE_PALETTE: FloorZone[] = [
  { id: "entrance", name: "Cửa vào", short: "VÀO", tone: "#5b7c8d" },
  { id: "produce", name: "Rau củ quả", short: "RC", tone: "#3f8f5a" },
  { id: "dairy", name: "Tủ mát sữa", short: "SỮA", tone: "#4a7eb5" },
  { id: "meat", name: "Thịt & hải sản", short: "THỊT", tone: "#b85a4a" },
  { id: "bakery", name: "Tiệm bánh", short: "BÁNH", tone: "#c4923a" },
  { id: "aisle-a", name: "Lối A · Bách hóa", short: "A", tone: "#2f6f6a" },
  { id: "aisle-b", name: "Lối B · Đồ uống", short: "B", tone: "#2f6f6a" },
  { id: "aisle-c", name: "Lối C · Snack", short: "C", tone: "#2f6f6a" },
  { id: "aisle-d", name: "Lối D · Gia dụng", short: "D", tone: "#2f6f6a" },
  { id: "checkout", name: "Thu ngân", short: "RA", tone: "#6b5b4a" },
  { id: "receiving", name: "Nhận hàng", short: "NHẬN", tone: "#6a7a4a" },
  { id: "rack-a", name: "Kệ kho A", short: "KA", tone: "#3d6b7a" },
  { id: "rack-b", name: "Kệ kho B", short: "KB", tone: "#3d6b7a" },
  { id: "rack-c", name: "Kệ kho C", short: "KC", tone: "#3d6b7a" },
  { id: "cold", name: "Kho lạnh", short: "LẠNH", tone: "#3a6fa0" },
  { id: "staging", name: "Khu chờ xuất", short: "XUẤT", tone: "#8a6a3a" },
  { id: "packing", name: "Đóng gói", short: "GÓI", tone: "#6b5b8a" },
  { id: "custom", name: "Tùy chỉnh", short: "Ô", tone: "#5a6b62" },
];

export function zoneById(id: string): FloorZone {
  return ZONE_PALETTE.find((z) => z.id === id) ?? ZONE_PALETTE[ZONE_PALETTE.length - 1];
}

export function slotById(
  floor: FloorPlan | undefined,
  slotId: string,
): FloorSlot | undefined {
  return floor?.slots.find((s) => s.id === slotId);
}

export function floorById(
  floors: FloorPlan[],
  floorId: string,
): FloorPlan | undefined {
  return floors.find((f) => f.id === floorId);
}

export function cellsCovered(slot: FloorSlot): Array<{ col: number; row: number }> {
  const cells: Array<{ col: number; row: number }> = [];
  for (let r = 0; r < slot.h; r += 1) {
    for (let c = 0; c < slot.w; c += 1) {
      cells.push({ col: slot.col + c, row: slot.row + r });
    }
  }
  return cells;
}

export function isCellFree(
  floor: FloorPlan,
  col: number,
  row: number,
  ignoreSlotId?: string,
): boolean {
  if (col < 0 || row < 0 || col >= floor.cols || row >= floor.rows) return false;
  for (const slot of floor.slots) {
    if (ignoreSlotId && slot.id === ignoreSlotId) continue;
    if (
      col >= slot.col &&
      col < slot.col + slot.w &&
      row >= slot.row &&
      row < slot.row + slot.h
    ) {
      return false;
    }
  }
  return true;
}

export function canPlaceSlot(
  floor: FloorPlan,
  slot: Pick<FloorSlot, "col" | "row" | "w" | "h">,
  ignoreSlotId?: string,
): boolean {
  for (let r = 0; r < slot.h; r += 1) {
    for (let c = 0; c < slot.w; c += 1) {
      if (!isCellFree(floor, slot.col + c, slot.row + r, ignoreSlotId)) {
        return false;
      }
    }
  }
  return true;
}

export function newSlotId(): string {
  return `slot-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/** Mặt sàn Cửa hàng — layout bán lẻ. */
export const STORE_FLOOR: FloorPlan = {
  id: "cua-hang",
  name: "Cửa hàng",
  cols: 8,
  rows: 5,
  slots: [
    { id: "entrance-1", zoneId: "entrance", label: "Cửa", col: 0, row: 0, w: 2, h: 1 },
    { id: "produce-1", zoneId: "produce", label: "Trái cây", col: 2, row: 0, w: 2, h: 1 },
    { id: "produce-2", zoneId: "produce", label: "Rau", col: 4, row: 0, w: 2, h: 1 },
    { id: "bakery-1", zoneId: "bakery", label: "Bánh", col: 6, row: 0, w: 2, h: 1 },
    { id: "dairy-1", zoneId: "dairy", label: "Sữa", col: 0, row: 1, w: 1, h: 3 },
    { id: "aisle-a-1", zoneId: "aisle-a", label: "A1", col: 2, row: 1, w: 1, h: 1 },
    { id: "aisle-a-2", zoneId: "aisle-a", label: "A2", col: 3, row: 1, w: 1, h: 1 },
    { id: "aisle-b-1", zoneId: "aisle-b", label: "B1", col: 4, row: 1, w: 1, h: 1 },
    { id: "aisle-b-2", zoneId: "aisle-b", label: "B2", col: 5, row: 1, w: 1, h: 1 },
    { id: "meat-1", zoneId: "meat", label: "Thịt", col: 7, row: 1, w: 1, h: 3 },
    { id: "aisle-a-3", zoneId: "aisle-a", label: "A3", col: 2, row: 2, w: 1, h: 1 },
    { id: "aisle-a-4", zoneId: "aisle-a", label: "A4", col: 3, row: 2, w: 1, h: 1 },
    { id: "aisle-b-3", zoneId: "aisle-b", label: "B3", col: 4, row: 2, w: 1, h: 1 },
    { id: "aisle-b-4", zoneId: "aisle-b", label: "B4", col: 5, row: 2, w: 1, h: 1 },
    { id: "aisle-c-1", zoneId: "aisle-c", label: "C1", col: 2, row: 3, w: 1, h: 1 },
    { id: "aisle-c-2", zoneId: "aisle-c", label: "C2", col: 3, row: 3, w: 1, h: 1 },
    { id: "aisle-d-1", zoneId: "aisle-d", label: "D1", col: 4, row: 3, w: 1, h: 1 },
    { id: "aisle-d-2", zoneId: "aisle-d", label: "D2", col: 5, row: 3, w: 1, h: 1 },
    { id: "dairy-2", zoneId: "dairy", label: "Sữa chua", col: 0, row: 4, w: 2, h: 1 },
    { id: "aisle-c-3", zoneId: "aisle-c", label: "C3", col: 2, row: 4, w: 1, h: 1 },
    { id: "aisle-c-4", zoneId: "aisle-c", label: "C4", col: 3, row: 4, w: 1, h: 1 },
    { id: "aisle-d-3", zoneId: "aisle-d", label: "D3", col: 4, row: 4, w: 1, h: 1 },
    { id: "aisle-d-4", zoneId: "aisle-d", label: "D4", col: 5, row: 4, w: 1, h: 1 },
    { id: "checkout-1", zoneId: "checkout", label: "Quầy 1", col: 6, row: 4, w: 1, h: 1 },
    { id: "checkout-2", zoneId: "checkout", label: "Quầy 2", col: 7, row: 4, w: 1, h: 1 },
  ],
};

/** Mặt sàn Kho — nhận hàng, kệ, lạnh, xuất. */
export const WAREHOUSE_FLOOR: FloorPlan = {
  id: "kho",
  name: "Kho",
  cols: 8,
  rows: 5,
  slots: [
    { id: "recv-1", zoneId: "receiving", label: "Cổng nhận", col: 0, row: 0, w: 3, h: 1 },
    { id: "stage-1", zoneId: "staging", label: "Chờ xuất", col: 3, row: 0, w: 3, h: 1 },
    { id: "pack-1", zoneId: "packing", label: "Đóng gói", col: 6, row: 0, w: 2, h: 1 },
    { id: "cold-1", zoneId: "cold", label: "Kho lạnh", col: 0, row: 1, w: 2, h: 3 },
    { id: "rack-a-1", zoneId: "rack-a", label: "A1", col: 2, row: 1, w: 1, h: 1 },
    { id: "rack-a-2", zoneId: "rack-a", label: "A2", col: 3, row: 1, w: 1, h: 1 },
    { id: "rack-b-1", zoneId: "rack-b", label: "B1", col: 4, row: 1, w: 1, h: 1 },
    { id: "rack-b-2", zoneId: "rack-b", label: "B2", col: 5, row: 1, w: 1, h: 1 },
    { id: "rack-c-1", zoneId: "rack-c", label: "C1", col: 6, row: 1, w: 1, h: 1 },
    { id: "rack-c-2", zoneId: "rack-c", label: "C2", col: 7, row: 1, w: 1, h: 1 },
    { id: "rack-a-3", zoneId: "rack-a", label: "A3", col: 2, row: 2, w: 1, h: 1 },
    { id: "rack-a-4", zoneId: "rack-a", label: "A4", col: 3, row: 2, w: 1, h: 1 },
    { id: "rack-b-3", zoneId: "rack-b", label: "B3", col: 4, row: 2, w: 1, h: 1 },
    { id: "rack-b-4", zoneId: "rack-b", label: "B4", col: 5, row: 2, w: 1, h: 1 },
    { id: "rack-c-3", zoneId: "rack-c", label: "C3", col: 6, row: 2, w: 1, h: 1 },
    { id: "rack-c-4", zoneId: "rack-c", label: "C4", col: 7, row: 2, w: 1, h: 1 },
    { id: "rack-a-5", zoneId: "rack-a", label: "A5", col: 2, row: 3, w: 1, h: 1 },
    { id: "rack-a-6", zoneId: "rack-a", label: "A6", col: 3, row: 3, w: 1, h: 1 },
    { id: "rack-b-5", zoneId: "rack-b", label: "B5", col: 4, row: 3, w: 1, h: 1 },
    { id: "rack-b-6", zoneId: "rack-b", label: "B6", col: 5, row: 3, w: 1, h: 1 },
    { id: "rack-c-5", zoneId: "rack-c", label: "C5", col: 6, row: 3, w: 1, h: 1 },
    { id: "rack-c-6", zoneId: "rack-c", label: "C6", col: 7, row: 3, w: 1, h: 1 },
    { id: "stage-2", zoneId: "staging", label: "Pallet", col: 0, row: 4, w: 2, h: 1 },
    { id: "rack-a-7", zoneId: "rack-a", label: "A7", col: 2, row: 4, w: 2, h: 1 },
    { id: "rack-b-7", zoneId: "rack-b", label: "B7", col: 4, row: 4, w: 2, h: 1 },
    { id: "pack-2", zoneId: "packing", label: "Băng tải", col: 6, row: 4, w: 2, h: 1 },
  ],
};

export const DEFAULT_FLOORS: FloorPlan[] = [STORE_FLOOR, WAREHOUSE_FLOOR];
