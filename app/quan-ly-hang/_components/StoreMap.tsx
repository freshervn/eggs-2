"use client";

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

  return (
    <div
      className="shelfcode-map"
      role="application"
      aria-label={`Sơ đồ mặt sàn ${floor.name}`}
    >
      <div
        className="shelfcode-grid"
        style={{
          gridTemplateColumns: `repeat(${floor.cols}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${floor.rows}, minmax(4.2rem, 1fr))`,
        }}
      >
        {floor.slots.map((slot) => {
          const zone = zoneById(slot.zoneId);
          const items = bySlot.get(slot.id) ?? [];
          const isSelected = selectedSlotId === slot.id;
          const hasHit = items.some((i) => highlightSet.has(i.code));
          const top = items.slice(0, 2);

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
              ]
                .filter(Boolean)
                .join(" ")}
              style={{
                gridColumn: `${slot.col + 1} / span ${slot.w}`,
                gridRow: `${slot.row + 1} / span ${slot.h}`,
                ["--slot-tone" as string]: zone.tone,
              }}
              onClick={() => onSelectSlot(slot)}
              aria-pressed={isSelected}
              aria-label={`${zone.name}, ${slot.label}${items.length ? `, ${items.length} sản phẩm` : ""}`}
            >
              <span className="shelfcode-slot-meta">
                <span className="shelfcode-slot-zone">{zone.short}</span>
                <span className="shelfcode-slot-label">{slot.label}</span>
              </span>

              {editing ? (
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
                    <span className="shelfcode-pin-more">+{items.length - 2}</span>
                  ) : null}
                </span>
              ) : (
                <span className="shelfcode-slot-empty">
                  {placing ? "Chạm để gắn" : "Trống"}
                </span>
              )}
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
            onClick={() => onSelectEmptyCell?.(col, row)}
            aria-label={`Ô trống cột ${col + 1} hàng ${row + 1}`}
          >
            <span className="shelfcode-slot-empty">+ Thêm ô</span>
          </button>
        ))}
      </div>
    </div>
  );
}
