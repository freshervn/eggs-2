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
  // Kho storage / dock
  { id: "rack", name: "Kệ kho", short: "KỆ", tone: "#8b6914" },
  { id: "dock", name: "Delivery dock", short: "DOCK", tone: "#5b7a4a" },
  { id: "loading", name: "Bãi xuất nhập", short: "BÃI", tone: "#6a7a4a" },
  { id: "lift", name: "Goods lift", short: "LIFT", tone: "#6b7c8d" },
  { id: "carton", name: "Carton", short: "CTN", tone: "#a08050" },
  { id: "waste", name: "Phòng rác", short: "RÁC", tone: "#7a6a5a" },
  { id: "service", name: "Kỹ thuật / WC", short: "KT", tone: "#8a96a3" },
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
 * Cửa hàng — đúng 3 bản vẽ HYPER / thực phẩm tươi / LABO:
 * LABO + chế biến (trên) · đảo tủ mát + trái cây · kệ xanh/bách hóa +
 * TOTAL PROMO · HBA · HOME/HARD/SOFT · checkout 18 COC.
 */
export const STORE_FLOOR: FloorPlan = {
  id: "cua-hang",
  name: "Cửa hàng",
  cols: 18,
  rows: 16,
  slots: [
    // —— Hàng LABO / chế biến (mép trên bản HYPER) ——
    { id: "ch-dong", zoneId: "frozen", label: "Phòng đông lạnh 37m²", col: 0, row: 0, w: 2, h: 2 },
    { id: "ch-labo", zoneId: "labo", label: "LABO 424m²", col: 2, row: 0, w: 4, h: 2 },
    { id: "ch-deli-cold", zoneId: "deli", label: "Gỏi deli cold", col: 6, row: 0, w: 2, h: 1 },
    { id: "ch-deli-boh", zoneId: "deli", label: "Gỏi deli BOH", col: 8, row: 0, w: 2, h: 1 },
    { id: "ch-sushi", zoneId: "deli", label: "Sushi BOH", col: 10, row: 0, w: 2, h: 1 },
    { id: "ch-cold-dairy", zoneId: "cold", label: "Cold dairy + thịt CB", col: 12, row: 0, w: 3, h: 2 },
    { id: "ch-rua", zoneId: "wash", label: "Rửa chén", col: 15, row: 0, w: 1, h: 1 },
    { id: "ch-co-1", zoneId: "checkout", label: "CO 1–3", col: 16, row: 0, w: 2, h: 1 },

    { id: "ch-rau-lanh", zoneId: "green-cold", label: "Rau quả tươi lạnh", col: 0, row: 2, w: 2, h: 1 },
    { id: "ch-ca", zoneId: "fishery", label: "Chế biến cá", col: 6, row: 1, w: 2, h: 1 },
    { id: "ch-thit", zoneId: "butchery", label: "Chế biến thịt", col: 8, row: 1, w: 2, h: 1 },
    { id: "ch-cold-ca", zoneId: "cold", label: "P. lạnh hải sản", col: 10, row: 1, w: 2, h: 1 },
    { id: "ch-cold-thit", zoneId: "cold", label: "P. lạnh thịt", col: 15, row: 1, w: 1, h: 1 },
    { id: "ch-co-2", zoneId: "checkout", label: "CO 4–6", col: 16, row: 1, w: 2, h: 1 },

    { id: "ch-bakery", zoneId: "bakery", label: "Chế biến bánh mì", col: 6, row: 2, w: 4, h: 1 },
    { id: "ch-cake", zoneId: "bakery", label: "Labo bánh ngọt", col: 10, row: 2, w: 2, h: 1 },
    { id: "ch-cold-bakery", zoneId: "cold", label: "P. lạnh bánh", col: 12, row: 2, w: 2, h: 1 },
    { id: "ch-trolley", zoneId: "bakery", label: "Bakery trolley", col: 14, row: 2, w: 2, h: 1 },
    { id: "ch-co-3", zoneId: "checkout", label: "CO 7–9", col: 16, row: 2, w: 2, h: 1 },

    // —— Đảo tủ mát bán (CRYSTAL) + thực phẩm tươi ——
    { id: "ch-wall-l", zoneId: "cooler", label: "Tủ tường deli", col: 0, row: 4, w: 1, h: 5 },
    { id: "ch-lau", zoneId: "cooler", label: "Lẩu", col: 1, row: 4, w: 2, h: 1 },
    { id: "ch-thit-tu", zoneId: "cooler", label: "Thịt", col: 3, row: 4, w: 2, h: 1 },
    { id: "ch-hai-san", zoneId: "cooler", label: "Hải sản", col: 5, row: 4, w: 2, h: 1 },
    { id: "ch-pha-che", zoneId: "cooler", label: "TP pha chế sẵn", col: 7, row: 4, w: 2, h: 1 },
    { id: "ch-nhan-rieng", zoneId: "cooler", label: "Nhãn hàng riêng", col: 9, row: 4, w: 1, h: 1 },
    { id: "ch-svaba", zoneId: "cooler", label: "SVABA H900", col: 11, row: 4, w: 2, h: 1 },
    { id: "ch-trai-tn", zoneId: "fruit", label: "Trái cây trong nước", col: 13, row: 4, w: 2, h: 1 },
    { id: "ch-su-kien", zoneId: "promo", label: "Khu sự kiện", col: 15, row: 4, w: 1, h: 2 },
    { id: "ch-co-4", zoneId: "checkout", label: "CO 10–12", col: 16, row: 4, w: 2, h: 1 },

    { id: "ch-rau", zoneId: "green-cold", label: "Rau củ", col: 1, row: 5, w: 2, h: 1 },
    { id: "ch-chay", zoneId: "green-cold", label: "TP chay", col: 3, row: 5, w: 2, h: 1 },
    { id: "ch-vien", zoneId: "cooler", label: "Các loại viên", col: 5, row: 5, w: 2, h: 1 },
    { id: "ch-dimsum", zoneId: "cooler", label: "Dimsum", col: 7, row: 5, w: 2, h: 1 },
    { id: "ch-kem", zoneId: "frozen", label: "Kem", col: 9, row: 5, w: 1, h: 1 },
    { id: "ch-thit-kho", zoneId: "dry-island", label: "Thịt / cá khô", col: 11, row: 5, w: 2, h: 1 },
    { id: "ch-trai-say", zoneId: "dry-island", label: "Trái sấy / hạt", col: 13, row: 5, w: 1, h: 1 },
    { id: "ch-trai-nk", zoneId: "fruit", label: "Trái cây nhập", col: 14, row: 5, w: 1, h: 1 },
    { id: "ch-co-5", zoneId: "checkout", label: "CO 13–15", col: 16, row: 5, w: 2, h: 1 },

    // —— Kệ xanh + TOTAL PROMO + bách hóa ——
    { id: "ch-blue-l1", zoneId: "grocery-blue", label: "Kệ xanh L · 1–7", col: 1, row: 7, w: 6, h: 1 },
    { id: "ch-promo", zoneId: "promo", label: "TOTAL PROMO 184m²", col: 8, row: 7, w: 1, h: 5 },
    { id: "ch-blue-r1", zoneId: "grocery-blue", label: "Kệ xanh R · 1–7", col: 10, row: 7, w: 5, h: 1 },
    { id: "ch-co-6", zoneId: "checkout", label: "CO 16–18", col: 16, row: 7, w: 2, h: 1 },

    { id: "ch-blue-l2", zoneId: "grocery-blue", label: "Kệ xanh L · 8–14", col: 1, row: 8, w: 6, h: 1 },
    { id: "ch-blue-r2", zoneId: "grocery-blue", label: "Kệ xanh R · 8–14", col: 10, row: 8, w: 5, h: 1 },

    { id: "ch-bh-l1", zoneId: "grocery", label: "Dầu ăn · gia vị", col: 1, row: 9, w: 6, h: 1 },
    { id: "ch-bh-r1", zoneId: "grocery", label: "Bánh kẹo", col: 10, row: 9, w: 5, h: 1 },

    { id: "ch-bh-l2", zoneId: "grocery", label: "Gạo · đồ khô · mì", col: 1, row: 10, w: 6, h: 1 },
    { id: "ch-hba", zoneId: "hba", label: "HBA 194m²", col: 10, row: 10, w: 5, h: 2 },

    { id: "ch-bh-l3", zoneId: "grocery", label: "Snack · bánh", col: 1, row: 11, w: 6, h: 1 },

    // —— HOME / HARD / SOFT ——
    { id: "ch-home-1", zoneId: "home", label: "Home 1", col: 0, row: 13, w: 2, h: 3 },
    { id: "ch-home-2", zoneId: "home", label: "Home 2", col: 2, row: 13, w: 2, h: 3 },
    { id: "ch-home-3", zoneId: "home", label: "Home 3", col: 4, row: 13, w: 2, h: 3 },
    { id: "ch-hard-1", zoneId: "hard", label: "Hard 1", col: 6, row: 13, w: 2, h: 3 },
    { id: "ch-hard-2", zoneId: "hard", label: "Hard 2", col: 8, row: 13, w: 2, h: 3 },
    { id: "ch-hard-3", zoneId: "hard", label: "Hard 3", col: 10, row: 13, w: 2, h: 3 },
    { id: "ch-soft-1", zoneId: "soft", label: "Soft 1", col: 12, row: 13, w: 2, h: 3 },
    { id: "ch-soft-2", zoneId: "soft", label: "Soft 2", col: 14, row: 13, w: 2, h: 3 },
    { id: "ch-soft-3", zoneId: "soft", label: "Soft 3", col: 16, row: 13, w: 2, h: 3 },
  ],
};

/**
 * Kho — đúng 2 bản vẽ:
 * bãi xuất nhập ø16m + delivery dock + goods lift +
 * STORAGE 492m² kệ nâu A–E (lối 2860 / 3600) + dải kỹ thuật.
 */
export const WAREHOUSE_FLOOR: FloorPlan = {
  id: "kho",
  name: "Kho",
  cols: 18,
  rows: 14,
  slots: [
    // —— Trái: bãi xuất nhập ——
    { id: "kho-loading", zoneId: "loading", label: "Bãi xuất nhập ø16m", col: 0, row: 0, w: 3, h: 5 },
    { id: "kho-truck-1", zoneId: "loading", label: "Xe 1", col: 0, row: 5, w: 3, h: 1 },
    { id: "kho-truck-2", zoneId: "loading", label: "Xe 2", col: 0, row: 6, w: 3, h: 1 },

    // —— Dock + phụ trợ ——
    { id: "kho-buffer", zoneId: "service", label: "Phòng đệm 4.4m²", col: 3, row: 0, w: 2, h: 1 },
    { id: "kho-waste-dry", zoneId: "waste", label: "Rác khô / độc hại 6.1m²", col: 5, row: 0, w: 2, h: 1 },
    { id: "kho-lift", zoneId: "lift", label: "Goods lift 27m²", col: 7, row: 0, w: 3, h: 2 },
    { id: "kho-stair", zoneId: "service", label: "Cầu thang DP150", col: 16, row: 0, w: 2, h: 1 },

    { id: "kho-dock", zoneId: "dock", label: "Delivery dock 104m²", col: 3, row: 1, w: 4, h: 4 },
    { id: "kho-receive", zoneId: "receiving", label: "Receiving 6m²", col: 7, row: 2, w: 2, h: 1 },
    { id: "kho-waste-pf", zoneId: "waste", label: "Rác thực phẩm 7m²", col: 7, row: 3, w: 2, h: 1 },
    { id: "kho-basket", zoneId: "service", label: "Cleaning basket 8m²", col: 7, row: 4, w: 2, h: 1 },

    { id: "kho-wc", zoneId: "service", label: "Female / WC", col: 3, row: 5, w: 2, h: 1 },
    { id: "kho-janitor", zoneId: "service", label: "Janitor", col: 5, row: 5, w: 2, h: 1 },
    { id: "kho-sink", zoneId: "service", label: "Sink", col: 3, row: 6, w: 2, h: 1 },
    { id: "kho-shower", zoneId: "service", label: "Shower", col: 5, row: 6, w: 2, h: 1 },

    // —— Dải kỹ thuật sát kệ (trái storage) ——
    { id: "kho-pf", zoneId: "service", label: "PF", col: 9, row: 2, w: 1, h: 1 },
    { id: "kho-fhc", zoneId: "waste", label: "FHC", col: 9, row: 3, w: 1, h: 1 },
    { id: "kho-svc-basket", zoneId: "service", label: "Basket", col: 9, row: 4, w: 1, h: 1 },
    { id: "kho-svc-janitor", zoneId: "service", label: "Janitor", col: 9, row: 5, w: 1, h: 1 },
    { id: "kho-svc-sink", zoneId: "service", label: "Sink", col: 9, row: 6, w: 1, h: 1 },
    { id: "kho-svc-shower", zoneId: "service", label: "Shower", col: 9, row: 7, w: 1, h: 1 },
    { id: "kho-manager", zoneId: "service", label: "Manager", col: 9, row: 8, w: 1, h: 1 },
    { id: "kho-electric", zoneId: "service", label: "Hyper electric 17m²", col: 9, row: 9, w: 1, h: 4 },

    // —— STORAGE 492m² · cột kệ nâu A–E ——
    { id: "kho-storage-label", zoneId: "rack", label: "STORAGE 492m²", col: 10, row: 0, w: 6, h: 1 },
    { id: "kho-carton", zoneId: "carton", label: "Carton 16m²", col: 16, row: 1, w: 2, h: 2 },

    // Cột A (gần kỹ thuật): 3 + 2 + 4
    { id: "kho-rack-a1", zoneId: "rack", label: "Kệ A1", col: 10, row: 2, w: 1, h: 3 },
    { id: "kho-rack-a2", zoneId: "rack", label: "Kệ A2", col: 10, row: 6, w: 1, h: 2 },
    { id: "kho-rack-a3", zoneId: "rack", label: "Kệ A3", col: 10, row: 9, w: 1, h: 4 },

    // Cột B: 4 + 4 + 2 · lối 2860
    { id: "kho-rack-b1", zoneId: "rack", label: "Kệ B1", col: 12, row: 2, w: 1, h: 3 },
    { id: "kho-rack-b2", zoneId: "rack", label: "Kệ B2", col: 12, row: 6, w: 1, h: 2 },
    { id: "kho-cot-1", zoneId: "pillar", label: "Cột", col: 12, row: 8, w: 1, h: 1 },
    { id: "kho-rack-b3", zoneId: "rack", label: "Kệ B3", col: 12, row: 9, w: 1, h: 4 },

    // Cột C+D đôi lưng-lưng
    { id: "kho-rack-c1", zoneId: "rack", label: "Kệ C1 · đôi", col: 13, row: 2, w: 1, h: 3 },
    { id: "kho-rack-d1", zoneId: "rack", label: "Kệ D1 · đôi", col: 14, row: 2, w: 1, h: 3 },
    { id: "kho-rack-c2", zoneId: "rack", label: "Kệ C2 · đôi", col: 13, row: 6, w: 1, h: 2 },
    { id: "kho-rack-d2", zoneId: "rack", label: "Kệ D2 · đôi", col: 14, row: 6, w: 1, h: 2 },
    { id: "kho-cot-2", zoneId: "pillar", label: "Cột", col: 13, row: 8, w: 1, h: 1 },
    { id: "kho-cot-3", zoneId: "pillar", label: "Cột", col: 14, row: 8, w: 1, h: 1 },
    { id: "kho-rack-c3", zoneId: "rack", label: "Kệ C3 · đôi", col: 13, row: 9, w: 1, h: 4 },
    { id: "kho-rack-d3", zoneId: "rack", label: "Kệ D3 · đôi", col: 14, row: 9, w: 1, h: 4 },

    // Cột E tường · lối 3600
    { id: "kho-rack-e1", zoneId: "rack", label: "Kệ E tường", col: 16, row: 3, w: 2, h: 10 },

    // —— Chờ xuất dưới dock ——
    { id: "kho-staging", zoneId: "staging", label: "Khu chờ xuất", col: 3, row: 8, w: 4, h: 2 },
    { id: "kho-pallet", zoneId: "receiving", label: "Pallet nhận", col: 7, row: 8, w: 2, h: 2 },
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
