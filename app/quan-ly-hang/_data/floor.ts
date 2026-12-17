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
  // Kho theo sơ đồ thực tế
  { id: "snack", name: "Bánh kẹo · snack", short: "BÁNH", tone: "#8b5a9e" },
  { id: "dry", name: "Gia vị · khô", short: "KHÔ", tone: "#d4a017" },
  { id: "noodle", name: "Mì · cháo · bún", short: "MÌ", tone: "#c9a227" },
  { id: "drink", name: "Đồ uống", short: "UỐNG", tone: "#3f9b6a" },
  { id: "hl", name: "Hàng HL", short: "HL", tone: "#d4a0b8" },
  { id: "house", name: "Hóa phẩm", short: "HP", tone: "#4a7eb5" },
  { id: "care", name: "Chăm sóc cá nhân", short: "CS", tone: "#c4a574" },
  { id: "milk", name: "Sữa", short: "SỮA", tone: "#5b8fd4" },
  { id: "pillar", name: "Cột nhà", short: "CỘT", tone: "#2a2a2a" },
  { id: "kho-zone", name: "Khu vực kho", short: "KHO", tone: "#6b7c8d" },
  // Sân / container
  { id: "yard", name: "Sân bãi", short: "SÂN", tone: "#7a8f6a" },
  { id: "container", name: "Container", short: "CTN", tone: "#3d5c6e" },
  { id: "gate", name: "Cổng sân", short: "CỔNG", tone: "#5b6b4a" },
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

/**
 * Mặt sàn Kho — theo sơ đồ thực tế (bánh kẹo, khô, mì, đồ uống, HL, hóa phẩm, sữa).
 * Lưới 12×9 tối ưu xem trên điện thoại.
 */
export const WAREHOUSE_FLOOR: FloorPlan = {
  id: "kho",
  name: "Kho",
  cols: 12,
  rows: 9,
  slots: [
    // Hàng trên — bánh kẹo / snack (tím)
    { id: "kho-banh-quy", zoneId: "snack", label: "Bánh quy", col: 0, row: 0, w: 2, h: 1 },
    { id: "kho-banh-keo", zoneId: "snack", label: "Bánh kẹo", col: 2, row: 0, w: 2, h: 1 },
    { id: "kho-ngu-coc", zoneId: "snack", label: "Ngũ cốc", col: 4, row: 0, w: 2, h: 1 },
    { id: "kho-ca-phe", zoneId: "snack", label: "Cà phê", col: 6, row: 0, w: 2, h: 1 },
    { id: "kho-tra", zoneId: "snack", label: "Trà", col: 8, row: 0, w: 2, h: 1 },
    { id: "kho-loi-vao", zoneId: "entrance", label: "Lối vào", col: 10, row: 0, w: 2, h: 1 },

    { id: "kho-banh-man", zoneId: "snack", label: "Bánh mặn", col: 0, row: 1, w: 3, h: 1 },
    { id: "kho-banh-ngot", zoneId: "snack", label: "Bánh ngọt", col: 3, row: 1, w: 3, h: 1 },
    { id: "kho-snack", zoneId: "snack", label: "Snack", col: 6, row: 1, w: 2, h: 1 },
    { id: "kho-sua-tuoi", zoneId: "milk", label: "Sữa tươi", col: 10, row: 1, w: 2, h: 1 },

    // Giữa trên — bánh mềm + gia vị khô (tím + vàng)
    { id: "kho-banh-mem", zoneId: "snack", label: "Bánh mềm", col: 0, row: 2, w: 2, h: 1 },
    { id: "kho-banh-quy-2", zoneId: "snack", label: "Bánh quy", col: 2, row: 2, w: 1, h: 1 },
    { id: "kho-dau-an", zoneId: "dry", label: "Dầu ăn", col: 4, row: 2, w: 2, h: 1 },
    { id: "kho-nuoc-mam", zoneId: "dry", label: "Nước mắm", col: 6, row: 2, w: 2, h: 1 },
    { id: "kho-hat-nem", zoneId: "dry", label: "Hạt nêm", col: 8, row: 2, w: 2, h: 1 },
    { id: "kho-sua-hat", zoneId: "milk", label: "Sữa hạt", col: 10, row: 2, w: 2, h: 1 },

    // Nông sản / mì + cột + gia vị nước
    { id: "kho-nong-san", zoneId: "dry", label: "Nông sản", col: 0, row: 3, w: 2, h: 1 },
    { id: "kho-mi-mien", zoneId: "noodle", label: "Mì miến", col: 2, row: 3, w: 1, h: 1 },
    { id: "kho-rong-bien", zoneId: "dry", label: "Rong biển", col: 3, row: 3, w: 1, h: 1 },
    { id: "kho-cot-1", zoneId: "pillar", label: "Cột", col: 4, row: 3, w: 1, h: 2 },
    { id: "kho-mi-ly", zoneId: "noodle", label: "Mì ly", col: 5, row: 3, w: 2, h: 1 },
    { id: "kho-chao", zoneId: "noodle", label: "Cháo", col: 7, row: 3, w: 1, h: 1 },
    { id: "kho-cot-2", zoneId: "pillar", label: "Cột", col: 8, row: 3, w: 1, h: 2 },
    { id: "kho-tuong-ot", zoneId: "dry", label: "Tương ớt", col: 9, row: 3, w: 1, h: 1 },
    { id: "kho-khu-kho", zoneId: "kho-zone", label: "Khu kho", col: 10, row: 3, w: 2, h: 3 },

    { id: "kho-mi-an-lien", zoneId: "noodle", label: "Mì ăn liền", col: 0, row: 4, w: 2, h: 1 },
    { id: "kho-bun-pho", zoneId: "noodle", label: "Bún phở", col: 2, row: 4, w: 2, h: 1 },
    { id: "kho-gia-vi", zoneId: "dry", label: "Gia vị", col: 5, row: 4, w: 2, h: 1 },
    { id: "kho-nuoc-tuong", zoneId: "dry", label: "Nước tương", col: 7, row: 4, w: 1, h: 1 },
    { id: "kho-dau-hao", zoneId: "dry", label: "Dầu hào", col: 9, row: 4, w: 1, h: 1 },

    // Đồ uống (xanh lá)
    { id: "kho-yen", zoneId: "drink", label: "Yến", col: 0, row: 5, w: 2, h: 1 },
    { id: "kho-bia", zoneId: "drink", label: "Bia", col: 2, row: 5, w: 2, h: 1 },
    { id: "kho-ruou", zoneId: "drink", label: "Rượu", col: 4, row: 5, w: 2, h: 1 },
    { id: "kho-nuoc-loc", zoneId: "drink", label: "Nước lọc", col: 6, row: 5, w: 2, h: 1 },
    { id: "kho-tang-luc", zoneId: "drink", label: "Tăng lực", col: 8, row: 5, w: 2, h: 1 },

    { id: "kho-nuoc-ngot", zoneId: "drink", label: "Nước ngọt", col: 0, row: 6, w: 3, h: 1 },
    { id: "kho-tra-chai", zoneId: "drink", label: "Trà chai", col: 3, row: 6, w: 3, h: 1 },
    { id: "kho-nuoc-ep", zoneId: "drink", label: "Nước ép", col: 6, row: 6, w: 2, h: 1 },
    { id: "kho-sua-lua", zoneId: "milk", label: "Sữa lúa", col: 10, row: 6, w: 2, h: 1 },

    // HL (hồng)
    { id: "kho-hl-1", zoneId: "hl", label: "HL 1", col: 0, row: 7, w: 2, h: 1 },
    { id: "kho-hl-2", zoneId: "hl", label: "HL 2", col: 2, row: 7, w: 2, h: 1 },
    { id: "kho-hl-3", zoneId: "hl", label: "HL 3", col: 4, row: 7, w: 2, h: 1 },
    { id: "kho-hl-4", zoneId: "hl", label: "HL 4", col: 6, row: 7, w: 2, h: 1 },
    { id: "kho-hl-5", zoneId: "hl", label: "HL 5", col: 8, row: 7, w: 2, h: 1 },
    { id: "kho-total", zoneId: "kho-zone", label: "TOTAL", col: 10, row: 7, w: 2, h: 1 },

    // Hóa phẩm + chăm sóc (xanh dương + nâu)
    { id: "kho-nuoc-giat", zoneId: "house", label: "Nước giặt", col: 0, row: 8, w: 2, h: 1 },
    { id: "kho-nuoc-xa", zoneId: "house", label: "Nước xả", col: 2, row: 8, w: 2, h: 1 },
    { id: "kho-rua-chen", zoneId: "house", label: "Rửa chén", col: 4, row: 8, w: 2, h: 1 },
    { id: "kho-lau-san", zoneId: "house", label: "Lau sàn", col: 6, row: 8, w: 2, h: 1 },
    { id: "kho-tam-goi", zoneId: "care", label: "Tắm gội", col: 8, row: 8, w: 2, h: 1 },
    { id: "kho-rang-mieng", zoneId: "care", label: "Răng miệng", col: 10, row: 8, w: 2, h: 1 },
  ],
};

/**
 * Mặt sàn Sân — bãi ngoài trời có container chứa hàng.
 */
export const YARD_FLOOR: FloorPlan = {
  id: "san",
  name: "Sân",
  cols: 8,
  rows: 5,
  slots: [
    { id: "san-cong", zoneId: "gate", label: "Cổng sân", col: 0, row: 0, w: 2, h: 1 },
    { id: "san-loi", zoneId: "yard", label: "Lối xe", col: 2, row: 0, w: 4, h: 1 },
    { id: "san-bao-ve", zoneId: "gate", label: "Bảo vệ", col: 6, row: 0, w: 2, h: 1 },

    { id: "san-bai-1", zoneId: "yard", label: "Bãi trống", col: 0, row: 1, w: 2, h: 2 },
    { id: "san-ctn-1", zoneId: "container", label: "Container 1", col: 2, row: 1, w: 3, h: 2 },
    { id: "san-ctn-2", zoneId: "container", label: "Container 2", col: 5, row: 1, w: 3, h: 2 },

    { id: "san-ctn-3", zoneId: "container", label: "Container 3", col: 0, row: 3, w: 3, h: 1 },
    { id: "san-xep-do", zoneId: "staging", label: "Xếp dỡ", col: 3, row: 3, w: 3, h: 1 },
    { id: "san-pallet", zoneId: "yard", label: "Pallet", col: 6, row: 3, w: 2, h: 1 },

    { id: "san-cho", zoneId: "yard", label: "Chờ xe", col: 0, row: 4, w: 3, h: 1 },
    { id: "san-ramp", zoneId: "receiving", label: "Ramp", col: 3, row: 4, w: 3, h: 1 },
    { id: "san-ctn-4", zoneId: "container", label: "Container 4", col: 6, row: 4, w: 2, h: 1 },
  ],
};

export const DEFAULT_FLOORS: FloorPlan[] = [
  STORE_FLOOR,
  WAREHOUSE_FLOOR,
  YARD_FLOOR,
];
