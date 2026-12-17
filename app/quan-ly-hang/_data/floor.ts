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

/** Bảng màu khu vực — màu khối để nhìn tổng thể. */
export const ZONE_PALETTE: FloorZone[] = [
  // Cửa hàng (HYPER)
  { id: "labo", name: "LABO / chế biến", short: "LABO", tone: "#6b7c8d" },
  { id: "fresh", name: "Thực phẩm tươi", short: "TƯƠI", tone: "#3f9b6a" },
  { id: "grocery-blue", name: "Kệ xanh", short: "XANH", tone: "#3d7eb8" },
  { id: "grocery", name: "Bách hóa", short: "BH", tone: "#c4853a" },
  { id: "promo", name: "TOTAL PROMO", short: "PROMO", tone: "#c5ccd4" },
  { id: "hba", name: "HBA", short: "HBA", tone: "#9b6b9e" },
  { id: "home", name: "Home Line", short: "HOME", tone: "#3d6fbf" },
  { id: "hard", name: "Hard Line", short: "HARD", tone: "#3aa0b8" },
  { id: "soft", name: "Soft Line", short: "SOFT", tone: "#c47a9a" },
  { id: "checkout", name: "Thu ngân", short: "CO", tone: "#6b5b4a" },
  { id: "fruit", name: "Trái cây", short: "TC", tone: "#4caf70" },
  { id: "dry-island", name: "Đảo khô", short: "KHÔ", tone: "#b8894a" },
  // Kho / LABO BOH
  { id: "frozen", name: "Phòng đông lạnh", short: "ĐÔNG", tone: "#3a6fa0" },
  { id: "cold", name: "Phòng lạnh", short: "LẠNH", tone: "#4a8ab5" },
  { id: "deli", name: "Deli / sushi", short: "DELI", tone: "#b87a9e" },
  { id: "fishery", name: "Chế biến cá", short: "CÁ", tone: "#3d7eb8" },
  { id: "butchery", name: "Chế biến thịt", short: "THỊT", tone: "#b85a4a" },
  { id: "bakery", name: "Chế biến bánh", short: "BÁNH", tone: "#c4923a" },
  { id: "cooler", name: "Tủ mát bán", short: "TỦ", tone: "#5b9bd5" },
  { id: "green-cold", name: "Rau quả lạnh", short: "RAU", tone: "#3f8f5a" },
  { id: "wash", name: "Rửa chén", short: "RỬA", tone: "#7a8a9a" },
  { id: "pillar", name: "Cột nhà", short: "CỘT", tone: "#1e1e1e" },
  // Sân
  { id: "yard", name: "Sân bãi", short: "SÂN", tone: "#7a8f6a" },
  { id: "container", name: "Container", short: "CTN", tone: "#3d5c6e" },
  { id: "gate", name: "Cổng sân", short: "CỔNG", tone: "#5b6b4a" },
  { id: "receiving", name: "Nhận hàng", short: "NHẬN", tone: "#6a7a4a" },
  { id: "staging", name: "Khu chờ xuất", short: "XUẤT", tone: "#8a6a3a" },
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

/**
 * Cửa hàng — theo sơ đồ HYPER:
 * LABO + thực phẩm tươi (trên) · kệ bách hóa + TOTAL PROMO ·
 * HOME / HARD / SOFT (dưới) · CHECKOUT (phải).
 */
export const STORE_FLOOR: FloorPlan = {
  id: "cua-hang",
  name: "Cửa hàng",
  cols: 16,
  rows: 14,
  slots: [
    // —— Trên: LABO trái · thực phẩm tươi phải ——
    { id: "ch-labo", zoneId: "labo", label: "LABO 424m²", col: 0, row: 0, w: 5, h: 2 },
    { id: "ch-tuoi-1", zoneId: "fresh", label: "Thực phẩm tươi", col: 6, row: 0, w: 2, h: 1 },
    { id: "ch-tuoi-2", zoneId: "fruit", label: "Trái cây trong nước", col: 8, row: 0, w: 2, h: 1 },
    { id: "ch-tuoi-3", zoneId: "fruit", label: "Trái cây nhập", col: 10, row: 0, w: 2, h: 1 },
    { id: "ch-su-kien", zoneId: "promo", label: "Khu sự kiện", col: 12, row: 0, w: 2, h: 2 },
    { id: "ch-co-1", zoneId: "checkout", label: "CO 1–3", col: 14, row: 0, w: 2, h: 1 },

    { id: "ch-svaba", zoneId: "cooler", label: "SVABA H900", col: 6, row: 1, w: 2, h: 1 },
    { id: "ch-thit-kho", zoneId: "dry-island", label: "Thịt / cá khô", col: 8, row: 1, w: 2, h: 1 },
    { id: "ch-trai-say", zoneId: "dry-island", label: "Trái cây sấy / hạt", col: 10, row: 1, w: 2, h: 1 },
    { id: "ch-co-2", zoneId: "checkout", label: "CO 4–6", col: 14, row: 1, w: 2, h: 1 },

    // —— Kệ xanh (hàng trên bách hóa) ——
    { id: "ch-blue-l1", zoneId: "grocery-blue", label: "Kệ xanh L1", col: 0, row: 3, w: 6, h: 1 },
    { id: "ch-promo", zoneId: "promo", label: "TOTAL PROMO 184m²", col: 7, row: 3, w: 1, h: 6 },
    { id: "ch-blue-r1", zoneId: "grocery-blue", label: "Kệ xanh R1", col: 9, row: 3, w: 4, h: 1 },
    { id: "ch-co-3", zoneId: "checkout", label: "CO 7–9", col: 14, row: 3, w: 2, h: 1 },

    { id: "ch-blue-l2", zoneId: "grocery-blue", label: "Kệ xanh L2", col: 0, row: 4, w: 6, h: 1 },
    { id: "ch-blue-r2", zoneId: "grocery-blue", label: "Kệ xanh R2", col: 9, row: 4, w: 4, h: 1 },
    { id: "ch-co-4", zoneId: "checkout", label: "CO 10–12", col: 14, row: 4, w: 2, h: 1 },

    // —— Bách hóa nâu ——
    { id: "ch-bh-l1", zoneId: "grocery", label: "Dầu ăn · gia vị", col: 0, row: 5, w: 6, h: 1 },
    { id: "ch-bh-r1", zoneId: "grocery", label: "Bánh kẹo", col: 9, row: 5, w: 4, h: 1 },
    { id: "ch-co-5", zoneId: "checkout", label: "CO 13–15", col: 14, row: 5, w: 2, h: 1 },

    { id: "ch-bh-l2", zoneId: "grocery", label: "Gạo · đồ khô · mì", col: 0, row: 6, w: 6, h: 1 },
    { id: "ch-bh-r2", zoneId: "grocery", label: "Đồ uống", col: 9, row: 6, w: 4, h: 1 },
    { id: "ch-co-6", zoneId: "checkout", label: "CO 16–18", col: 14, row: 6, w: 2, h: 1 },

    { id: "ch-bh-l3", zoneId: "grocery", label: "Snack · bánh", col: 0, row: 7, w: 6, h: 1 },
    { id: "ch-hba", zoneId: "hba", label: "HBA 194m²", col: 9, row: 7, w: 4, h: 2 },

    { id: "ch-bh-l4", zoneId: "grocery", label: "Gia dụng nhỏ", col: 0, row: 8, w: 6, h: 1 },

    { id: "ch-bh-l5", zoneId: "grocery", label: "Đồ hộp · sữa", col: 0, row: 9, w: 6, h: 1 },
    { id: "ch-bh-r3", zoneId: "grocery", label: "Chăm sóc cá nhân", col: 9, row: 9, w: 4, h: 1 },

    // —— Dưới: HOME / HARD / SOFT ——
    { id: "ch-home-1", zoneId: "home", label: "Home Line 1", col: 0, row: 11, w: 2, h: 2 },
    { id: "ch-home-2", zoneId: "home", label: "Home Line 2", col: 2, row: 11, w: 2, h: 2 },
    { id: "ch-home-3", zoneId: "home", label: "Home Line 3", col: 4, row: 11, w: 1, h: 2 },
    { id: "ch-hard-1", zoneId: "hard", label: "Hard Line 1", col: 6, row: 11, w: 2, h: 2 },
    { id: "ch-hard-2", zoneId: "hard", label: "Hard Line 2", col: 8, row: 11, w: 2, h: 2 },
    { id: "ch-hard-3", zoneId: "hard", label: "Hard Line 3", col: 10, row: 11, w: 1, h: 2 },
    { id: "ch-soft-1", zoneId: "soft", label: "Soft Line 1", col: 12, row: 11, w: 2, h: 2 },
    { id: "ch-soft-2", zoneId: "soft", label: "Soft Line 2", col: 14, row: 11, w: 2, h: 2 },

    { id: "ch-home-label", zoneId: "home", label: "HOME 351m²", col: 0, row: 13, w: 5, h: 1 },
    { id: "ch-hard-label", zoneId: "hard", label: "HARD 291m²", col: 6, row: 13, w: 5, h: 1 },
    { id: "ch-soft-label", zoneId: "soft", label: "SOFT 210m²", col: 12, row: 13, w: 4, h: 1 },
  ],
};

/**
 * Kho — theo sơ đồ LABO / phòng lạnh / chế biến:
 * đông lạnh · rau lạnh · LABO · deli/sushi · cá/thịt · bánh · tủ mát bán.
 */
export const WAREHOUSE_FLOOR: FloorPlan = {
  id: "kho",
  name: "Kho",
  cols: 16,
  rows: 12,
  slots: [
    // —— Hàng phòng lạnh / chế biến ——
    { id: "kho-dong", zoneId: "frozen", label: "Phòng đông lạnh 37m²", col: 0, row: 0, w: 3, h: 2 },
    { id: "kho-labo", zoneId: "labo", label: "LABO 424m²", col: 3, row: 0, w: 4, h: 2 },
    { id: "kho-deli-cold", zoneId: "deli", label: "Gỏi deli cold", col: 7, row: 0, w: 2, h: 1 },
    { id: "kho-deli-boh", zoneId: "deli", label: "Gỏi deli BOH", col: 9, row: 0, w: 2, h: 1 },
    { id: "kho-sushi", zoneId: "deli", label: "Sushi BOH", col: 11, row: 0, w: 2, h: 1 },
    { id: "kho-cold-dairy", zoneId: "cold", label: "Cold dairy + thịt chế biến", col: 13, row: 0, w: 3, h: 2 },

    { id: "kho-rau-lanh", zoneId: "green-cold", label: "Rau quả tươi lạnh", col: 0, row: 2, w: 3, h: 1 },
    { id: "kho-labo-floor", zoneId: "labo", label: "LABO sàn", col: 3, row: 2, w: 4, h: 1 },
    { id: "kho-ca", zoneId: "fishery", label: "Chế biến cá", col: 7, row: 2, w: 2, h: 1 },
    { id: "kho-thit", zoneId: "butchery", label: "Chế biến thịt", col: 9, row: 2, w: 2, h: 1 },
    { id: "kho-cold-ca", zoneId: "cold", label: "P. lạnh hải sản", col: 11, row: 2, w: 2, h: 1 },
    { id: "kho-cold-thit", zoneId: "cold", label: "P. lạnh thịt", col: 13, row: 2, w: 2, h: 1 },
    { id: "kho-rua", zoneId: "wash", label: "Rửa chén", col: 15, row: 2, w: 1, h: 1 },

    // —— Bakery ——
    { id: "kho-bakery", zoneId: "bakery", label: "Chế biến bánh mì", col: 7, row: 3, w: 4, h: 2 },
    { id: "kho-cake", zoneId: "bakery", label: "Labo bánh ngọt", col: 11, row: 3, w: 2, h: 1 },
    { id: "kho-cold-bakery", zoneId: "cold", label: "P. lạnh bánh", col: 13, row: 3, w: 2, h: 1 },
    { id: "kho-trolley", zoneId: "bakery", label: "Bakery trolley", col: 15, row: 3, w: 1, h: 2 },
    { id: "kho-cold-cake", zoneId: "cold", label: "P. lạnh bánh ngọt", col: 11, row: 4, w: 2, h: 1 },
    { id: "kho-clean", zoneId: "wash", label: "Cleaning", col: 13, row: 4, w: 2, h: 1 },

    // —— Hàng tủ mát bán (giữa LABO và sàn) ——
    { id: "kho-tu-proc", zoneId: "cooler", label: "Processed meat H2100", col: 0, row: 6, w: 3, h: 1 },
    { id: "kho-tu-meat", zoneId: "cooler", label: "Processed meat", col: 3, row: 6, w: 3, h: 1 },
    { id: "kho-tu-ca", zoneId: "cooler", label: "Cold fishery H2100", col: 6, row: 6, w: 3, h: 1 },
    { id: "kho-tu-thit", zoneId: "cooler", label: "Cold butchery H2100", col: 9, row: 6, w: 3, h: 1 },
    { id: "kho-tu-fruit", zoneId: "cooler", label: "Cold fruit", col: 12, row: 6, w: 4, h: 1 },

    // —— Đảo tủ lạnh bán / CRYSTAL ——
    { id: "kho-lau", zoneId: "cooler", label: "Lẩu", col: 0, row: 8, w: 2, h: 1 },
    { id: "kho-thit-tu", zoneId: "cooler", label: "Thịt", col: 2, row: 8, w: 2, h: 1 },
    { id: "kho-hai-san", zoneId: "cooler", label: "Hải sản", col: 4, row: 8, w: 2, h: 1 },
    { id: "kho-pha-che", zoneId: "cooler", label: "TP pha chế sẵn", col: 6, row: 8, w: 3, h: 1 },
    { id: "kho-nhan-rieng", zoneId: "cooler", label: "Nhãn hàng riêng", col: 9, row: 8, w: 3, h: 1 },
    { id: "kho-svaba-2", zoneId: "cooler", label: "SVABA", col: 13, row: 8, w: 3, h: 1 },

    { id: "kho-rau-cu", zoneId: "green-cold", label: "Rau củ", col: 0, row: 9, w: 2, h: 1 },
    { id: "kho-chay", zoneId: "green-cold", label: "Thực phẩm chay", col: 2, row: 9, w: 2, h: 1 },
    { id: "kho-vien", zoneId: "cooler", label: "Các loại viên", col: 4, row: 9, w: 2, h: 1 },
    { id: "kho-dimsum", zoneId: "cooler", label: "Điểm tâm dimsum", col: 6, row: 9, w: 3, h: 1 },
    { id: "kho-kem", zoneId: "frozen", label: "Kem", col: 9, row: 9, w: 3, h: 1 },

    // —— Đảo khô / trái ——
    { id: "kho-thit-kho", zoneId: "dry-island", label: "Thịt / cá khô", col: 0, row: 11, w: 3, h: 1 },
    { id: "kho-trai-say", zoneId: "dry-island", label: "Trái cây sấy / hạt", col: 3, row: 11, w: 3, h: 1 },
    { id: "kho-trai-tn", zoneId: "fruit", label: "Trái cây trong nước", col: 6, row: 11, w: 3, h: 1 },
    { id: "kho-trai-nk", zoneId: "fruit", label: "Trái cây nhập khẩu", col: 9, row: 11, w: 3, h: 1 },
    { id: "kho-tuong", zoneId: "dry-island", label: "Tương / dầu / nước mắm", col: 12, row: 11, w: 2, h: 1 },
    { id: "kho-gao", zoneId: "dry-island", label: "Gạo / đồ khô / mì", col: 14, row: 11, w: 2, h: 1 },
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
