"use client";

import Link from "next/link";
import {
  FormEvent,
  PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Modal from "@/app/_components/Modal";

type PartSize = "small" | "medium" | "large" | "xlarge";

interface LayoutPart {
  id: string;
  name: string;
  area: string;
  color: string;
  size: PartSize;
}

const STORAGE_KEY = "store-layout-v1";

const PALETTE = [
  "#C7E8D4",
  "#C5D9F5",
  "#F5DFB8",
  "#D8CFF0",
  "#F5C9CF",
  "#B8E8E5",
  "#F5D4BC",
  "#E5C9E8",
  "#DCFCE7",
  "#FEF3C7",
];

const SIZE_STYLES: Record<
  PartSize,
  { span: string; minH: string; label: string }
> = {
  small: { span: "col-span-1", minH: "min-h-[5rem]", label: "Nhỏ" },
  medium: { span: "col-span-1 sm:col-span-2", minH: "min-h-[6rem]", label: "Vừa" },
  large: { span: "col-span-2", minH: "min-h-[7rem]", label: "Lớn" },
  xlarge: {
    span: "col-span-2 sm:col-span-4",
    minH: "min-h-[9rem]",
    label: "Rất lớn",
  },
};

const SIZE_OPTIONS: PartSize[] = ["small", "medium", "large", "xlarge"];

const createId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `part_${Date.now()}${Math.random().toString(36).slice(2, 8)}`;
};

// Seeded from the uploaded store floor plan. IDs are deterministic so the
// server and client render identical markup (no hydration mismatch); only
// user-added parts use random ids.
const defaultLayout = (): LayoutPart[] => [
  { id: "seed-thuc-pham-tuoi", name: "Thực phẩm tươi", area: "347 m²", color: PALETTE[0], size: "large" },
  { id: "seed-hyper", name: "Hyper", area: "3322 m²", color: PALETTE[1], size: "xlarge" },
  { id: "seed-deli-sale", name: "Deli Sale", area: "108 m²", color: PALETTE[2], size: "small" },
  { id: "seed-seating", name: "Seating", area: "268 m²", color: PALETTE[3], size: "medium" },
  { id: "seed-telesale", name: "Telesale", area: "54 m²", color: PALETTE[4], size: "small" },
  { id: "seed-total-promo", name: "Total Promo", area: "184 m²", color: PALETTE[5], size: "medium" },
  { id: "seed-hba", name: "HBA", area: "194 m²", color: PALETTE[6], size: "medium" },
  { id: "seed-home-line", name: "Home Line", area: "351 m²", color: PALETTE[7], size: "large" },
  { id: "seed-hard-line", name: "Hard Line", area: "129 m²", color: PALETTE[8], size: "small" },
  { id: "seed-soft-line", name: "Soft Line", area: "210 m²", color: PALETTE[9], size: "medium" },
];

function sanitizeParts(value: unknown): LayoutPart[] | null {
  if (!Array.isArray(value)) return null;
  const parts: LayoutPart[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") continue;
    const r = raw as Record<string, unknown>;
    const name = String(r.name ?? "").trim();
    if (!name) continue;
    const size = SIZE_OPTIONS.includes(r.size as PartSize)
      ? (r.size as PartSize)
      : "medium";
    const color =
      typeof r.color === "string" && /^#[0-9A-Fa-f]{6}$/.test(r.color)
        ? r.color
        : PALETTE[parts.length % PALETTE.length];
    parts.push({
      id: typeof r.id === "string" && r.id ? r.id : createId(),
      name: name.slice(0, 40),
      area: String(r.area ?? "").trim().slice(0, 24),
      color,
      size,
    });
  }
  return parts;
}

// --- localStorage-backed store (read via useSyncExternalStore) ---------------
// A module-level store keeps the layout in localStorage so it survives reloads
// without any backend. useSyncExternalStore gives SSR-safe reads (no hydration
// mismatch) and avoids setState-in-effect.

const subscribers = new Set<() => void>();

let defaultsRef: LayoutPart[] | null = null;
const getDefaults = (): LayoutPart[] => {
  if (!defaultsRef) defaultsRef = defaultLayout();
  return defaultsRef;
};

let cachedRaw: string | null | undefined;
let cachedParts: LayoutPart[] = [];

const readStorageRaw = (): string | null => {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

const getSnapshot = (): LayoutPart[] => {
  const raw = readStorageRaw();
  // Return a stable reference while the stored string is unchanged so React
  // doesn't loop re-rendering.
  if (raw === cachedRaw) return cachedParts;
  cachedRaw = raw;
  if (raw) {
    try {
      const parsed = sanitizeParts(JSON.parse(raw));
      cachedParts = parsed && parsed.length > 0 ? parsed : getDefaults();
    } catch {
      cachedParts = getDefaults();
    }
  } else {
    cachedParts = getDefaults();
  }
  return cachedParts;
};

// Stable sentinel for SSR and the first client (hydration) render. Keeping the
// same reference lets the component show a neutral skeleton on both, so there's
// no hydration mismatch and no flash of the default order before a returning
// user's saved layout loads from localStorage.
const SERVER_SNAPSHOT: LayoutPart[] = [];
const getServerSnapshot = (): LayoutPart[] => SERVER_SNAPSHOT;

const subscribe = (cb: () => void) => {
  subscribers.add(cb);
  if (typeof window !== "undefined") window.addEventListener("storage", cb);
  return () => {
    subscribers.delete(cb);
    if (typeof window !== "undefined") window.removeEventListener("storage", cb);
  };
};

const writeLayout = (parts: LayoutPart[]) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(parts));
  } catch {
    /* ignore quota errors */
  }
  cachedRaw = readStorageRaw();
  cachedParts = parts;
  subscribers.forEach((cb) => cb());
};

function GripIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
      <circle cx="7" cy="5" r="1.4" />
      <circle cx="13" cy="5" r="1.4" />
      <circle cx="7" cy="10" r="1.4" />
      <circle cx="13" cy="10" r="1.4" />
      <circle cx="7" cy="15" r="1.4" />
      <circle cx="13" cy="15" r="1.4" />
    </svg>
  );
}

export default function StoreLayoutPage() {
  const parts = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  // True on the server render and the first client (hydration) render, before
  // localStorage is read.
  const hydrating = parts === SERVER_SNAPSHOT;

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [draftArea, setDraftArea] = useState("");
  const [draftColor, setDraftColor] = useState(PALETTE[0]);
  const [draftSize, setDraftSize] = useState<PartSize>("medium");
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const editingPart = useMemo(
    () => parts.find((p) => p.id === editingId) ?? null,
    [parts, editingId]
  );

  const openEditor = useCallback((part: LayoutPart) => {
    setEditingId(part.id);
    setDraftName(part.name);
    setDraftArea(part.area);
    setDraftColor(part.color);
    setDraftSize(part.size);
  }, []);

  useEffect(() => {
    if (editingId) {
      const t = setTimeout(() => nameInputRef.current?.focus(), 50);
      return () => clearTimeout(t);
    }
  }, [editingId]);

  const closeEditor = () => setEditingId(null);

  const saveEditor = (e: FormEvent) => {
    e.preventDefault();
    const name = draftName.trim();
    if (!name) {
      nameInputRef.current?.focus();
      return;
    }
    writeLayout(
      parts.map((p) =>
        p.id === editingId
          ? {
              ...p,
              name: name.slice(0, 40),
              area: draftArea.trim().slice(0, 24),
              color: draftColor,
              size: draftSize,
            }
          : p
      )
    );
    setEditingId(null);
  };

  const deletePart = () => {
    if (!editingId) return;
    writeLayout(parts.filter((p) => p.id !== editingId));
    setEditingId(null);
  };

  const addPart = () => {
    const part: LayoutPart = {
      id: createId(),
      name: "Khu vực mới",
      area: "",
      color: PALETTE[parts.length % PALETTE.length],
      size: "medium",
    };
    writeLayout([...parts, part]);
    openEditor(part);
  };

  const resetLayout = () => {
    writeLayout(defaultLayout());
    setEditingId(null);
  };

  // --- drag-to-reorder (pointer-based, works with mouse and touch) ----------
  // The dragged block stays in place during the drag so its pointer capture
  // isn't lost (reordering the DOM node mid-drag drops capture); we only
  // highlight the drop target and reorder once on release.
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const displayParts = parts;

  const startDrag = (e: ReactPointerEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    setDraggingId(id);
    setOverId(null);
  };

  const moveDrag = (e: ReactPointerEvent) => {
    if (!draggingId) return;
    const target = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest("[data-part-id]");
    const id = target?.getAttribute("data-part-id") ?? null;
    setOverId(id && id !== draggingId ? id : null);
  };

  const endDrag = (e: ReactPointerEvent) => {
    if (!draggingId) return;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    if (overId && overId !== draggingId) {
      const from = parts.findIndex((p) => p.id === draggingId);
      if (from !== -1) {
        const next = [...parts];
        const [moved] = next.splice(from, 1);
        const insertAt = next.findIndex((p) => p.id === overId);
        if (insertAt !== -1) {
          next.splice(insertAt, 0, moved);
          writeLayout(next);
        }
      }
    }
    setDraggingId(null);
    setOverId(null);
  };

  return (
    <div className="min-h-dvh bg-gradient-to-b from-slate-100 to-slate-200/70 px-4 py-6">
      <div className="mx-auto w-full max-w-3xl">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="text-sm font-medium text-sky-700 hover:text-sky-900"
          >
            ← Home
          </Link>
          <button
            type="button"
            onClick={resetLayout}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm hover:bg-slate-50"
          >
            Đặt lại
          </button>
        </div>

        <header className="mt-4 text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Sơ đồ cửa hàng
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Nhấn vào một khu vực để đặt tên · kéo biểu tượng ⠿ để sắp xếp · thêm
            hoặc xoá tuỳ ý
          </p>
        </header>

        {hydrating ? (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="min-h-[6rem] animate-pulse rounded-2xl bg-slate-200/70"
              />
            ))}
          </div>
        ) : (
          <>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {displayParts.map((part) => {
            const style = SIZE_STYLES[part.size];
            const dragging = draggingId === part.id;
            const isOver = overId === part.id;
            return (
              <div
                key={part.id}
                data-part-id={part.id}
                role="button"
                tabIndex={0}
                onClick={() => openEditor(part)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openEditor(part);
                  }
                }}
                style={{ backgroundColor: part.color }}
                className={`${style.span} ${style.minH} relative flex cursor-pointer select-none flex-col items-center justify-center rounded-2xl border border-black/5 p-3 text-center shadow-sm transition hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 ${
                  dragging ? "scale-[0.97] opacity-50" : ""
                } ${
                  isOver
                    ? "ring-2 ring-sky-500 ring-offset-2 ring-offset-slate-100"
                    : ""
                }`}
              >
                <span
                  onPointerDown={(e) => startDrag(e, part.id)}
                  onPointerMove={moveDrag}
                  onPointerUp={endDrag}
                  onClick={(e) => e.stopPropagation()}
                  style={{ touchAction: "none" }}
                  className="absolute right-1 top-1 cursor-grab rounded-md p-1 text-slate-600/70 hover:bg-black/5 active:cursor-grabbing"
                  title="Kéo để sắp xếp"
                  aria-label="Kéo để sắp xếp"
                >
                  <GripIcon />
                </span>
                <span className="px-2 text-sm font-semibold leading-tight text-slate-900">
                  {part.name}
                </span>
                {part.area && (
                  <span className="mt-1 text-xs font-medium text-slate-700/80">
                    {part.area}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {parts.length === 0 && (
          <p className="mt-6 text-center text-sm text-slate-500">
            Chưa có khu vực nào. Nhấn “Thêm khu vực” để bắt đầu.
          </p>
        )}

        <button
          type="button"
          onClick={addPart}
          className="mt-5 w-full rounded-2xl border-2 border-dashed border-slate-300 bg-white/60 py-4 text-sm font-semibold text-slate-600 transition hover:border-sky-400 hover:text-sky-700"
        >
          ＋ Thêm khu vực
        </button>
          </>
        )}
      </div>

      <Modal isOpen={editingPart !== null} onRequestClose={closeEditor}>
        <h3 className="pr-6 text-lg font-semibold text-slate-900">
          Đặt tên khu vực
        </h3>
        <form onSubmit={saveEditor} className="mt-4 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Tên khu vực
            </label>
            <input
              ref={nameInputRef}
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              placeholder="VD: Thực phẩm tươi"
              maxLength={40}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Diện tích (tuỳ chọn)
            </label>
            <input
              value={draftArea}
              onChange={(e) => setDraftArea(e.target.value)}
              placeholder="VD: 347 m²"
              maxLength={24}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Kích thước
            </label>
            <div className="flex flex-wrap gap-2">
              {SIZE_OPTIONS.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setDraftSize(size)}
                  className={`rounded-lg border px-3 py-1.5 text-sm font-medium ${
                    draftSize === size
                      ? "border-sky-500 bg-sky-50 text-sky-700"
                      : "border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {SIZE_STYLES[size].label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Màu
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {PALETTE.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setDraftColor(color)}
                  style={{ backgroundColor: color }}
                  className={`h-8 w-8 rounded-lg border-2 transition-transform hover:scale-105 ${
                    draftColor.toLowerCase() === color.toLowerCase()
                      ? "border-slate-700 ring-2 ring-slate-400 ring-offset-1"
                      : "border-white/80 shadow-sm"
                  }`}
                  title={color}
                />
              ))}
              <input
                type="color"
                value={draftColor}
                onChange={(e) => setDraftColor(e.target.value)}
                className="h-8 w-10 cursor-pointer rounded border border-slate-200 bg-white p-0.5"
                title="Màu tuỳ chỉnh"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={deletePart}
              className="rounded-lg border border-rose-200 px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50"
            >
              Xoá
            </button>
            <button
              type="submit"
              disabled={!draftName.trim()}
              className="rounded-lg bg-sky-600 px-5 py-2 text-sm font-medium text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Lưu
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
