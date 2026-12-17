export type Product = {
  code: string;
  name: string;
  category: string;
};

/** Danh mục mẫu siêu thị — mã vạch + tên hàng. */
export const SEED_CATALOG: Product[] = [
  { code: "8934567890001", name: "Sữa tươi Vinamilk 1L", category: "Sữa" },
  { code: "8934567890002", name: "Sữa TH True Milk 180ml", category: "Sữa" },
  { code: "8934567890003", name: "Sữa chua Dutch Lady", category: "Sữa" },
  { code: "8934567890010", name: "Bơ Anchor 200g", category: "Sữa" },
  { code: "8934567890101", name: "Bánh mì mềm Kinh Đô", category: "Bánh" },
  { code: "8934567890102", name: "Bánh sandwich Otto", category: "Bánh" },
  { code: "8934567890201", name: "Gạo Jasmine Sunrice 5kg", category: "Bách hóa" },
  { code: "8934567890202", name: "Dầu ăn Simply 1L", category: "Bách hóa" },
  { code: "8934567890203", name: "Bột ngọt Ajinomoto 400g", category: "Bách hóa" },
  { code: "8934567890301", name: "Coca-Cola 1.5L", category: "Đồ uống" },
  { code: "8934567890302", name: "Nước Lavie 500ml", category: "Đồ uống" },
  { code: "8934567890303", name: "Number One Energy", category: "Đồ uống" },
  { code: "8934567890401", name: "Bột giặt Omo 2.7kg", category: "Gia dụng" },
  { code: "8934567890402", name: "Nước xả Comfort 800ml", category: "Gia dụng" },
  { code: "8934567890501", name: "Kem đánh răng P/S 180g", category: "Chăm sóc" },
  { code: "8934567890502", name: "Nước rửa tay Lifebuoy", category: "Chăm sóc" },
  { code: "8934567890601", name: "Orion Choco Pie 12 cái", category: "Snack" },
  { code: "8934567890602", name: "Snack Lay's Classic 95g", category: "Snack" },
  { code: "8934567890701", name: "Trứng gà loại A hộp 10", category: "Tươi sống" },
  { code: "8934567890702", name: "Hành tây đỏ 1kg", category: "Tươi sống" },
  { code: "8934567890703", name: "Chuối nải", category: "Tươi sống" },
  { code: "8934567890801", name: "Đùi gà CP 500g", category: "Thịt" },
  { code: "8934567890802", name: "Ba chỉ Vissan 300g", category: "Thịt" },
];

export function findByCode(
  catalog: Product[],
  code: string,
): Product | undefined {
  const normalized = code.trim();
  return catalog.find((p) => p.code === normalized);
}

export function searchCatalog(catalog: Product[], query: string): Product[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return catalog.filter(
    (p) =>
      p.code.includes(q) ||
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q),
  );
}
