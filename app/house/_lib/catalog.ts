export type ObjectType =
  | "wall"
  | "floor"
  | "door"
  | "window"
  | "roof"
  | "stairs"
  | "bed"
  | "sofa"
  | "table"
  | "chair"
  | "cabinet"
  | "bathtub"
  | "tree"
  | "box";

export type Vec3 = [number, number, number];

/**
 * `position` is the center of the object's footprint at its base (y = elevation).
 * `size` is [width (local X), height (Y), depth (local Z)] in meters.
 */
export type HouseObject = {
  id: string;
  type: ObjectType;
  name: string;
  position: Vec3;
  rotationY: number;
  size: Vec3;
  color: string;
  hidden?: boolean;
};

export type CatalogEntry = {
  type: ObjectType;
  label: string;
  group: "Structure" | "Openings" | "Furniture" | "Outdoor";
  icon: string;
  size: Vec3;
  color: string;
  elevation?: number;
  sizeLabels?: [string, string, string];
};

export const CATALOG: CatalogEntry[] = [
  { type: "wall", label: "Wall", group: "Structure", icon: "▭", size: [4, 2.8, 0.2], color: "#e7e5e4", sizeLabels: ["Length", "Height", "Thickness"] },
  { type: "floor", label: "Room floor", group: "Structure", icon: "▦", size: [4, 0.1, 4], color: "#d6c3a5" },
  { type: "roof", label: "Gable roof", group: "Structure", icon: "⌂", size: [6, 2, 6], color: "#9a3412", elevation: 2.8, sizeLabels: ["Span", "Rise", "Length"] },
  { type: "stairs", label: "Stairs", group: "Structure", icon: "≣", size: [1, 2.8, 3.5], color: "#a8a29e" },
  { type: "door", label: "Door", group: "Openings", icon: "🚪", size: [0.9, 2.1, 0.3], color: "#7c4a21" },
  { type: "window", label: "Window", group: "Openings", icon: "🪟", size: [1.4, 1.2, 0.3], color: "#93c5fd", elevation: 0.9 },
  { type: "bed", label: "Bed", group: "Furniture", icon: "🛏", size: [1.6, 0.55, 2], color: "#60a5fa" },
  { type: "sofa", label: "Sofa", group: "Furniture", icon: "🛋", size: [2.2, 0.85, 0.9], color: "#475569" },
  { type: "table", label: "Table", group: "Furniture", icon: "▤", size: [1.6, 0.75, 0.9], color: "#a16207" },
  { type: "chair", label: "Chair", group: "Furniture", icon: "🪑", size: [0.45, 0.9, 0.45], color: "#78350f" },
  { type: "cabinet", label: "Cabinet", group: "Furniture", icon: "▥", size: [1.2, 0.9, 0.6], color: "#e2e8f0" },
  { type: "bathtub", label: "Bathtub", group: "Furniture", icon: "🛁", size: [1.7, 0.55, 0.75], color: "#f8fafc" },
  { type: "tree", label: "Tree", group: "Outdoor", icon: "🌳", size: [1.8, 4, 1.8], color: "#15803d" },
  { type: "box", label: "Box", group: "Outdoor", icon: "■", size: [1, 1, 1], color: "#f59e0b" },
];

export const CATALOG_BY_TYPE = Object.fromEntries(
  CATALOG.map((c) => [c.type, c]),
) as Record<ObjectType, CatalogEntry>;

export function newId() {
  return Math.random().toString(36).slice(2, 10);
}

export function createObject(
  type: ObjectType,
  overrides: Partial<Omit<HouseObject, "id" | "type">> = {},
): HouseObject {
  const entry = CATALOG_BY_TYPE[type];
  return {
    id: newId(),
    type,
    name: entry.label,
    position: [0, entry.elevation ?? 0, 0],
    rotationY: 0,
    size: [...entry.size],
    color: entry.color,
    ...overrides,
  };
}

/** World-space endpoints of a wall's center line. */
export function wallEndpoints(o: HouseObject): [[number, number], [number, number]] {
  const half = o.size[0] / 2;
  const dx = Math.cos(o.rotationY) * half;
  const dz = -Math.sin(o.rotationY) * half;
  return [
    [o.position[0] - dx, o.position[2] - dz],
    [o.position[0] + dx, o.position[2] + dz],
  ];
}

/** Builds wall placement (center, length, rotation) from two floor points. */
export function wallFromPoints(a: [number, number], b: [number, number]) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  return {
    position: [(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2] as Vec3,
    length: Math.hypot(dx, dz),
    rotationY: Math.atan2(-dz, dx),
  };
}
