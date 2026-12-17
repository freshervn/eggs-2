"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import { zoneById, type FloorPlan, type FloorSlot } from "../_data/floor";
import type { Product } from "../_data/catalog";
import type { Placement } from "../_lib/storage";

type StoreMapProps = {
  floor: FloorPlan;
  placements: Placement[];
  catalog: Product[];
  selectedSlotId: string | null;
  highlightCodes: string[];
  placing: boolean;
  editing?: boolean;
  onSelectSlot: (slot: FloorSlot) => void;
  onSelectEmptyCell?: (col: number, row: number) => void;
};

const MIN_ZOOM = 1;
const MAX_ZOOM = 3.2;
const LABEL_ZOOM = 1.45;
const DETAIL_ZOOM = 2.05;

function shortCode(code: string) {
  return code.slice(-4);
}

function coveredCells(floor: FloorPlan): Set<string> {
  const set = new Set<string>();
  for (const slot of floor.slots) {
    for (let r = 0; r < slot.h; r += 1) {
      for (let c = 0; c < slot.w; c += 1) {
        set.add(`${slot.col + c},${slot.row + r}`);
      }
    }
  }
  return set;
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function detailLevel(zoom: number): "overview" | "labels" | "detail" {
  if (zoom >= DETAIL_ZOOM) return "detail";
  if (zoom >= LABEL_ZOOM) return "labels";
  return "overview";
}

export default function StoreMap({
  floor,
  placements,
  catalog,
  selectedSlotId,
  highlightCodes,
  placing,
  editing = false,
  onSelectSlot,
  onSelectEmptyCell,
}: StoreMapProps) {
  const floorPlacements = placements.filter((p) => p.floorId === floor.id);
  const bySlot = new Map<string, Placement[]>();
  for (const p of floorPlacements) {
    const list = bySlot.get(p.slotId) ?? [];
    list.push(p);
    bySlot.set(p.slotId, list);
  }

  const productByCode = new Map(catalog.map((p) => [p.code, p]));
  const highlightSet = new Set(highlightCodes);
  const covered = coveredCells(floor);

  const emptyCells: Array<{ col: number; row: number }> = [];
  if (editing) {
    for (let row = 0; row < floor.rows; row += 1) {
      for (let col = 0; col < floor.cols; col += 1) {
        if (!covered.has(`${col},${row}`)) emptyCells.push({ col, row });
      }
    }
  }

  const viewportRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchStart = useRef<{ dist: number; zoom: number } | null>(null);
  const dragStart = useRef<{ x: number; y: number; panX: number; panY: number } | null>(
    null,
  );
  const moved = useRef(false);

  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    resetView();
  }, [floor.id, resetView]);

  function setZoomAround(nextZoom: number, cx: number, cy: number) {
    const z = clamp(nextZoom, MIN_ZOOM, MAX_ZOOM);
    const ratio = z / zoom;
    setZoom(z);
    setPan((p) => ({
      x: cx - (cx - p.x) * ratio,
      y: cy - (cy - p.y) * ratio,
    }));
  }

  function onWheel(e: ReactWheelEvent<HTMLDivElement>) {
    if (!e.ctrlKey && Math.abs(e.deltaY) < 40) return;
    e.preventDefault();
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    setZoomAround(zoom * factor, cx, cy);
  }

  function onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved.current = false;

    if (pointers.current.size === 2) {
      const pts = [...pointers.current.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStart.current = { dist, zoom };
      dragStart.current = null;
      return;
    }

    if (zoom > 1.02) {
      dragStart.current = {
        x: e.clientX,
        y: e.clientY,
        panX: pan.x,
        panY: pan.y,
      };
    }
  }

  function onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size === 2 && pinchStart.current) {
      const pts = [...pointers.current.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const rect = viewportRef.current?.getBoundingClientRect();
      if (!rect || pinchStart.current.dist < 8) return;
      const midX = (pts[0].x + pts[1].x) / 2 - rect.left;
      const midY = (pts[0].y + pts[1].y) / 2 - rect.top;
      const next = pinchStart.current.zoom * (dist / pinchStart.current.dist);
      setZoomAround(next, midX, midY);
      moved.current = true;
      return;
    }

    if (dragStart.current && pointers.current.size === 1) {
      const dx = e.clientX - dragStart.current.x;
      const dy = e.clientY - dragStart.current.y;
      if (Math.hypot(dx, dy) > 6) moved.current = true;
      setPan({
        x: dragStart.current.panX + dx,
        y: dragStart.current.panY + dy,
      });
    }
  }

  function onPointerUp(e: ReactPointerEvent<HTMLDivElement>) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchStart.current = null;
    if (pointers.current.size === 0) dragStart.current = null;
  }

  const level = detailLevel(zoom);
  const dense = floor.cols >= 14 || floor.rows >= 12;
  const cellMin = dense ? "1.05rem" : "4.2rem";

  return (
    <div className="shelfcode-map" role="application" aria-label={`Sơ đồ mặt sàn ${floor.name}`}>
      <div className="shelfcode-map-toolbar">
        <span className="shelfcode-map-hint">
          {level === "overview"
            ? "Tổng thể · nhìn màu · chụm / + để phóng"
            : level === "labels"
              ? "Đã phóng · thấy nhãn khu"
              : "Phóng to · thấy chi tiết ô"}
        </span>
        <div className="shelfcode-zoom-btns">
          <button
            type="button"
            className="shelfcode-zoom-btn"
            aria-label="Thu nhỏ"
            onClick={() => {
              const rect = viewportRef.current?.getBoundingClientRect();
              if (!rect) return;
              setZoomAround(zoom / 1.25, rect.width / 2, rect.height / 2);
            }}
          >
            −
          </button>
          <button
            type="button"
            className="shelfcode-zoom-btn"
            aria-label="Phóng to"
            onClick={() => {
              const rect = viewportRef.current?.getBoundingClientRect();
              if (!rect) return;
              setZoomAround(zoom * 1.25, rect.width / 2, rect.height / 2);
            }}
          >
            +
          </button>
          <button
            type="button"
            className="shelfcode-zoom-btn"
            aria-label="Về tổng thể"
            onClick={resetView}
            disabled={zoom === 1 && pan.x === 0 && pan.y === 0}
          >
            1×
          </button>
        </div>
      </div>

      <div
        ref={viewportRef}
        className={`shelfcode-map-viewport is-${level}`}
        data-detail={level}
        onWheel={onWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div
          className="shelfcode-map-canvas"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: "0 0",
          }}
        >
          <div
            className={`shelfcode-grid${dense ? " is-dense" : ""}`}
            style={{
              gridTemplateColumns: `repeat(${floor.cols}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${floor.rows}, minmax(${cellMin}, 1fr))`,
            }}
          >
            {floor.slots.map((slot) => {
              const zone = zoneById(slot.zoneId);
              const items = bySlot.get(slot.id) ?? [];
              const isSelected = selectedSlotId === slot.id;
              const hasHit = items.some((i) => highlightSet.has(i.code));
              const top = items.slice(0, 2);
              const isPillar = slot.zoneId === "pillar";

              return (
                <button
                  key={slot.id}
                  type="button"
                  className={[
                    "shelfcode-slot",
                    isSelected ? "is-selected" : "",
                    hasHit ? "is-hit" : "",
                    placing ? "is-placing" : "",
                    editing ? "is-editing" : "",
                    isPillar ? "is-pillar" : "",
                    items.length ? "has-stock" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  style={{
                    gridColumn: `${slot.col + 1} / span ${slot.w}`,
                    gridRow: `${slot.row + 1} / span ${slot.h}`,
                    ["--slot-tone" as string]: zone.tone,
                  }}
                  onClick={() => {
                    if (moved.current) return;
                    onSelectSlot(slot);
                  }}
                  aria-pressed={isSelected}
                  aria-label={`${zone.name}, ${slot.label}${items.length ? `, ${items.length} sản phẩm` : ""}`}
                >
                  {level !== "overview" ? (
                    <span className="shelfcode-slot-meta">
                      <span className="shelfcode-slot-zone">{zone.short}</span>
                      {level === "detail" ? (
                        <span className="shelfcode-slot-label">{slot.label}</span>
                      ) : null}
                    </span>
                  ) : items.length > 0 ? (
                    <span className="shelfcode-dot" aria-hidden />
                  ) : null}

                  {level === "detail" ? (
                    editing ? (
                      <span className="shelfcode-slot-empty">Chỉnh sửa</span>
                    ) : top.length > 0 ? (
                      <span className="shelfcode-pins">
                        {top.map((item) => {
                          const product = productByCode.get(item.code);
                          const hit = highlightSet.has(item.code);
                          return (
                            <span
                              key={item.code}
                              className={`shelfcode-pin${hit ? " is-hit" : ""}`}
                            >
                              <span className="shelfcode-pin-name">
                                {product?.name ?? "Không rõ"}
                              </span>
                              <span className="shelfcode-pin-code">
                                #{shortCode(item.code)}
                              </span>
                            </span>
                          );
                        })}
                        {items.length > 2 ? (
                          <span className="shelfcode-pin-more">
                            +{items.length - 2}
                          </span>
                        ) : null}
                      </span>
                    ) : (
                      <span className="shelfcode-slot-empty">
                        {placing ? "Chạm để gắn" : "Trống"}
                      </span>
                    )
                  ) : null}
                </button>
              );
            })}

            {emptyCells.map(({ col, row }) => (
              <button
                key={`empty-${col}-${row}`}
                type="button"
                className="shelfcode-slot shelfcode-slot-ghost"
                style={{
                  gridColumn: `${col + 1} / span 1`,
                  gridRow: `${row + 1} / span 1`,
                }}
                onClick={() => {
                  if (moved.current) return;
                  onSelectEmptyCell?.(col, row);
                }}
                aria-label={`Ô trống cột ${col + 1} hàng ${row + 1}`}
              >
                {level === "detail" ? (
                  <span className="shelfcode-slot-empty">+ Thêm ô</span>
                ) : null}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
