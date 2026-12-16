export type Product = {
  code: string;
  name: string;
  category: string;
};

/** Sample supermarket catalog — barcode-style codes + readable names. */
export const SEED_CATALOG: Product[] = [
  { code: "8934567890001", name: "Vinamilk Fresh Milk 1L", category: "Dairy" },
  { code: "8934567890002", name: "TH True Milk 180ml", category: "Dairy" },
  { code: "8934567890003", name: "Dutch Lady Yogurt", category: "Dairy" },
  { code: "8934567890010", name: "Anchor Butter 200g", category: "Dairy" },
  { code: "8934567890101", name: "Kinh Do Soft Bread", category: "Bakery" },
  { code: "8934567890102", name: "Otto Sandwich Loaf", category: "Bakery" },
  { code: "8934567890201", name: "Sunrice Jasmine 5kg", category: "Dry goods" },
  { code: "8934567890202", name: "Simply Cooking Oil 1L", category: "Dry goods" },
  { code: "8934567890203", name: "Ajinomoto Seasoning 400g", category: "Dry goods" },
  { code: "8934567890301", name: "Coca-Cola 1.5L", category: "Drinks" },
  { code: "8934567890302", name: "Lavie Water 500ml", category: "Drinks" },
  { code: "8934567890303", name: "Number One Energy", category: "Drinks" },
  { code: "8934567890401", name: "Omo Detergent 2.7kg", category: "Household" },
  { code: "8934567890402", name: "Comfort Softener 800ml", category: "Household" },
  { code: "8934567890501", name: "P/S Toothpaste 180g", category: "Personal care" },
  { code: "8934567890502", name: "Lifebuoy Hand Wash", category: "Personal care" },
  { code: "8934567890601", name: "Orion Choco Pie 12pcs", category: "Snacks" },
  { code: "8934567890602", name: "Lay's Classic 95g", category: "Snacks" },
  { code: "8934567890701", name: "Fresh Eggs Grade A 10", category: "Produce" },
  { code: "8934567890702", name: "Red Onion 1kg", category: "Produce" },
  { code: "8934567890703", name: "Banana Bunch", category: "Produce" },
  { code: "8934567890801", name: "CP Chicken Thigh 500g", category: "Meat" },
  { code: "8934567890802", name: "Vissan Pork Belly 300g", category: "Meat" },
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
