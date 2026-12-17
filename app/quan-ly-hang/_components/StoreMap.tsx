"use client";

import {
  FLOOR_COLS,
  FLOOR_ROWS,
  FLOOR_SLOTS,
  zoneById,
  type FloorSlot,
} from "../_data/floor";
import type { Product } from "../_data/catalog";
import type { Placement } from "../_lib/storage";

type StoreMapProps = {
  placements: Placement[];
  catalog: Product[];
  selectedSlotId: string | null;
  highlightCodes: string[];
  placing: boolean;
  onSelectSlot: (slot: FloorSlot) => void;
};

function shortCode(code: string) {
  return code.slice(-4);
}

export default function StoreMap({
  placements,
  catalog,
  selectedSlotId,
  highlightCodes,
  placing,
  onSelectSlot,
}: StoreMapProps) {
  const bySlot = new Map<string, Placement[]>();
  for (const p of placements) {
    const list = bySlot.get(p.slotId) ?? [];
    list.push(p);
    bySlot.set(p.slotId, list);
  }

  const productByCode = new Map(catalog.map((p) => [p.code, p]));
  const highlightSet = new Set(highlightCodes);

  return (
    <div className="shelfcode-map" role="application" aria-label="Sơ đồ mặt bằng siêu thị">
      <div
        className="shelfcode-grid"
        style={{
          gridTemplateColumns: `repeat(${FLOOR_COLS}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${FLOOR_ROWS}, minmax(4.6rem, 1fr))`,
        }}
      >
        {FLOOR_SLOTS.map((slot) => {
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

              {top.length > 0 ? (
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
      </div>
    </div>
  );
}
