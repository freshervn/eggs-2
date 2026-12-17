"use client";

import {
  ZONE_PALETTE,
  canPlaceSlot,
  zoneById,
  type FloorPlan,
  type FloorSlot,
} from "../_data/floor";

type FloorEditorProps = {
  floor: FloorPlan;
  selectedSlot: FloorSlot | null;
  onRenameFloor: (name: string) => void;
  onResize: (cols: number, rows: number) => void;
  onChangeSlot: (slot: FloorSlot) => void;
  onDeleteSlot: (slotId: string) => void;
};

export default function FloorEditor({
  floor,
  selectedSlot,
  onRenameFloor,
  onResize,
  onChangeSlot,
  onDeleteSlot,
}: FloorEditorProps) {
  return (
    <div className="shelfcode-editor">
      <p className="shelfcode-product-kicker">Cấu hình mặt sàn</p>

      <label htmlFor="shelfcode-floor-name">Tên mặt sàn</label>
      <input
        id="shelfcode-floor-name"
        value={floor.name}
        onChange={(e) => onRenameFloor(e.target.value)}
        placeholder="vd. Cửa hàng"
      />

      <div className="shelfcode-size-row">
        <div>
          <label htmlFor="shelfcode-cols">Cột</label>
          <div className="shelfcode-stepper">
            <button
              type="button"
              className="shelfcode-ghost"
              onClick={() => onResize(floor.cols - 1, floor.rows)}
              aria-label="Giảm cột"
            >
              −
            </button>
            <span id="shelfcode-cols">{floor.cols}</span>
            <button
              type="button"
              className="shelfcode-ghost"
              onClick={() => onResize(floor.cols + 1, floor.rows)}
              aria-label="Tăng cột"
            >
              +
            </button>
          </div>
        </div>
        <div>
          <label htmlFor="shelfcode-rows">Hàng</label>
          <div className="shelfcode-stepper">
            <button
              type="button"
              className="shelfcode-ghost"
              onClick={() => onResize(floor.cols, floor.rows - 1)}
              aria-label="Giảm hàng"
            >
              −
            </button>
            <span id="shelfcode-rows">{floor.rows}</span>
            <button
              type="button"
              className="shelfcode-ghost"
              onClick={() => onResize(floor.cols, floor.rows + 1)}
              aria-label="Tăng hàng"
            >
              +
            </button>
          </div>
        </div>
      </div>

      <p className="shelfcode-hint">
        Chạm ô trống trên sơ đồ để thêm kệ. Chạm một ô có sẵn để sửa tên, khu vực
        hoặc kích thước.
      </p>

      {selectedSlot ? (
        <div className="shelfcode-slot-edit">
          <p className="shelfcode-product-kicker">
            Ô đang chọn · {zoneById(selectedSlot.zoneId).short} ·{" "}
            {selectedSlot.label}
          </p>

          <label htmlFor="shelfcode-slot-label">Nhãn ô</label>
          <input
            id="shelfcode-slot-label"
            value={selectedSlot.label}
            onChange={(e) =>
              onChangeSlot({ ...selectedSlot, label: e.target.value })
            }
          />

          <label htmlFor="shelfcode-slot-zone">Khu vực</label>
          <select
            id="shelfcode-slot-zone"
            value={selectedSlot.zoneId}
            onChange={(e) =>
              onChangeSlot({ ...selectedSlot, zoneId: e.target.value })
            }
          >
            {ZONE_PALETTE.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </select>

          <div className="shelfcode-size-row">
            <div>
              <label htmlFor="shelfcode-slot-w">Rộng</label>
              <div className="shelfcode-stepper">
                <button
                  type="button"
                  className="shelfcode-ghost"
                  onClick={() => {
                    const next = {
                      ...selectedSlot,
                      w: Math.max(1, selectedSlot.w - 1),
                    };
                    if (canPlaceSlot(floor, next, selectedSlot.id)) {
                      onChangeSlot(next);
                    }
                  }}
                >
                  −
                </button>
                <span id="shelfcode-slot-w">{selectedSlot.w}</span>
                <button
                  type="button"
                  className="shelfcode-ghost"
                  onClick={() => {
                    const next = { ...selectedSlot, w: selectedSlot.w + 1 };
                    if (canPlaceSlot(floor, next, selectedSlot.id)) {
                      onChangeSlot(next);
                    }
                  }}
                >
                  +
                </button>
              </div>
            </div>
            <div>
              <label htmlFor="shelfcode-slot-h">Cao</label>
              <div className="shelfcode-stepper">
                <button
                  type="button"
                  className="shelfcode-ghost"
                  onClick={() => {
                    const next = {
                      ...selectedSlot,
                      h: Math.max(1, selectedSlot.h - 1),
                    };
                    if (canPlaceSlot(floor, next, selectedSlot.id)) {
                      onChangeSlot(next);
                    }
                  }}
                >
                  −
                </button>
                <span id="shelfcode-slot-h">{selectedSlot.h}</span>
                <button
                  type="button"
                  className="shelfcode-ghost"
                  onClick={() => {
                    const next = { ...selectedSlot, h: selectedSlot.h + 1 };
                    if (canPlaceSlot(floor, next, selectedSlot.id)) {
                      onChangeSlot(next);
                    }
                  }}
                >
                  +
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="shelfcode-danger"
            onClick={() => onDeleteSlot(selectedSlot.id)}
          >
            Xóa ô này
          </button>
        </div>
      ) : (
        <p className="shelfcode-hint">Chưa chọn ô nào.</p>
      )}
    </div>
  );
}
