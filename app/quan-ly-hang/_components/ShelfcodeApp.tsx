"use client";

import Link from "next/link";
import { Be_Vietnam_Pro, JetBrains_Mono } from "next/font/google";
import {
  startTransition,
  useDeferredValue,
  useEffect,
  useEffectEvent,
  useState,
} from "react";
import {
  findByCode,
  searchCatalog,
  type Product,
} from "../_data/catalog";
import {
  floorById,
  newSlotId,
  slotById,
  zoneById,
  type FloorSlot,
} from "../_data/floor";
import {
  defaultState,
  deleteSlot,
  placeProduct,
  readState,
  removePlacement,
  resizeFloor,
  setActiveFloor,
  updateFloor,
  upsertProduct,
  upsertSlot,
  writeState,
  type Placement,
  type ShelfcodeState,
} from "../_lib/storage";
import FloorEditor from "./FloorEditor";
import Scanner from "./Scanner";
import StoreMap from "./StoreMap";

const display = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["600", "700", "800"],
  variable: "--font-sc-display",
});

const sans = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sc-sans",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sc-mono",
});

type Mode = "browse" | "place" | "find" | "edit";

export default function ShelfcodeApp() {
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<ShelfcodeState>(defaultState);
  const [mode, setMode] = useState<Mode>("browse");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [draftName, setDraftName] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const deferredQuery = useDeferredValue(query);

  const persist = useEffectEvent((next: ShelfcodeState) => {
    writeState(next);
  });

  useEffect(() => {
    const loaded = readState();
    startTransition(() => {
      setState(loaded);
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (!ready) return;
    persist(state);
  }, [state, ready, persist]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(id);
  }, [toast]);

  const activeFloor =
    floorById(state.floors, state.activeFloorId) ?? state.floors[0];

  const highlightCodes =
    mode === "find" && deferredQuery.trim()
      ? searchCatalog(state.catalog, deferredQuery).map((p) => p.code)
      : activeProduct
        ? [activeProduct.code]
        : [];

  const selectedSlot = selectedSlotId
    ? slotById(activeFloor, selectedSlotId)
    : undefined;

  const slotPlacements: Array<Placement & { product?: Product }> = selectedSlot
    ? state.placements
        .filter(
          (p) =>
            p.floorId === activeFloor.id && p.slotId === selectedSlot.id,
        )
        .map((p) => ({
          ...p,
          product: state.catalog.find((c) => c.code === p.code),
        }))
    : [];

  const findResults =
    mode === "find" && deferredQuery.trim()
      ? searchCatalog(state.catalog, deferredQuery).slice(0, 8)
      : [];

  function commit(next: ShelfcodeState) {
    setState(next);
  }

  function switchFloor(floorId: string) {
    commit(setActiveFloor(state, floorId));
    setSelectedSlotId(null);
  }

  function handleScan(code: string) {
    setScannerOpen(false);
    const existing = findByCode(state.catalog, code);
    const product =
      existing ??
      ({
        code,
        name: "",
        category: "Chưa phân loại",
      } satisfies Product);

    setActiveProduct(product);
    setDraftName(product.name);
    setMode("place");

    const placed = state.placements.find((p) => p.code === code);
    if (placed) {
      if (placed.floorId !== state.activeFloorId) {
        commit(setActiveFloor(state, placed.floorId));
      }
      setSelectedSlotId(placed.slotId);
    } else {
      setSelectedSlotId(null);
    }

    setToast(
      existing ? `Đã tìm thấy ${existing.name}` : "Mã mới — hãy đặt tên hàng",
    );
  }

  function handleSelectSlot(slot: FloorSlot) {
    setSelectedSlotId(slot.id);

    if (mode === "place" && activeProduct) {
      const named: Product = {
        ...activeProduct,
        name:
          draftName.trim() ||
          activeProduct.name ||
          `Hàng ${activeProduct.code.slice(-4)}`,
      };
      let next = upsertProduct(state, named);
      next = placeProduct(next, named.code, activeFloor.id, slot.id);
      commit(next);
      setActiveProduct(named);
      setToast(
        `Đã gắn ${named.name} → ${activeFloor.name} · ${zoneById(slot.zoneId).name} · ${slot.label}`,
      );
    }
  }

  function handleSelectEmptyCell(col: number, row: number) {
    if (mode !== "edit") return;
    const slot: FloorSlot = {
      id: newSlotId(),
      zoneId: "custom",
      label: `Ô ${col + 1}-${row + 1}`,
      col,
      row,
      w: 1,
      h: 1,
    };
    commit(upsertSlot(state, activeFloor.id, slot));
    setSelectedSlotId(slot.id);
    setToast("Đã thêm ô mới");
  }

  function saveName() {
    if (!activeProduct) return;
    const named: Product = {
      ...activeProduct,
      name: draftName.trim() || `Hàng ${activeProduct.code.slice(-4)}`,
    };
    commit(upsertProduct(state, named));
    setActiveProduct(named);
    setToast("Đã lưu tên mã hàng");
  }

  function clearPlacement(code: string) {
    commit(removePlacement(state, code));
    if (activeProduct?.code === code) {
      setToast("Đã gỡ khỏi sơ đồ");
    }
  }

  function focusFindResult(product: Product) {
    setActiveProduct(product);
    setDraftName(product.name);
    const placed = state.placements.find((p) => p.code === product.code);
    if (placed) {
      if (placed.floorId !== state.activeFloorId) {
        commit(setActiveFloor(state, placed.floorId));
      }
      setSelectedSlotId(placed.slotId);
      const floor = floorById(state.floors, placed.floorId);
      setToast(`${product.name} · ${floor?.name ?? "Sơ đồ"}`);
    } else {
      setSelectedSlotId(null);
      setToast(`${product.name} chưa được gắn kệ`);
    }
  }

  function placementLabel(code: string) {
    const placed = state.placements.find((p) => p.code === code);
    if (!placed) return "Chưa gắn";
    const floor = floorById(state.floors, placed.floorId);
    const slot = slotById(floor, placed.slotId);
    if (!floor || !slot) return "Chưa gắn";
    return `${floor.name} · ${zoneById(slot.zoneId).short} · ${slot.label}`;
  }

  return (
    <div
      className={`${display.variable} ${sans.variable} ${mono.variable} shelfcode-root`}
    >
      <div className="shelfcode-atmosphere" aria-hidden="true" />

      <header className="shelfcode-top">
        <Link href="/" className="shelfcode-home">
          ← Eggs
        </Link>
        <div className="shelfcode-brand-block">
          <p className="shelfcode-brand">Quản lý hàng</p>
          <p className="shelfcode-tagline">
            Quét · đặt tên mã hàng · gắn lên sơ đồ
          </p>
        </div>

        <div className="shelfcode-floors" role="tablist" aria-label="Mặt sàn">
          {state.floors.map((floor) => (
            <button
              key={floor.id}
              type="button"
              role="tab"
              aria-selected={floor.id === activeFloor.id}
              className={`shelfcode-floor-tab${floor.id === activeFloor.id ? " is-active" : ""}`}
              onClick={() => switchFloor(floor.id)}
            >
              {floor.name}
            </button>
          ))}
        </div>
      </header>

      <main className="shelfcode-main">
        <section className="shelfcode-map-stage" aria-label="Sơ đồ mặt bằng">
          <StoreMap
            floor={activeFloor}
            placements={state.placements}
            catalog={state.catalog}
            selectedSlotId={selectedSlotId}
            highlightCodes={highlightCodes}
            placing={mode === "place" && !!activeProduct}
            editing={mode === "edit"}
            onSelectSlot={handleSelectSlot}
            onSelectEmptyCell={handleSelectEmptyCell}
          />
        </section>

        <section className="shelfcode-dock" aria-label="Công cụ nhân viên">
          <div className="shelfcode-modes" role="tablist" aria-label="Chế độ">
            {(
              [
                ["browse", "Sơ đồ"],
                ["place", "Gắn kệ"],
                ["find", "Tìm"],
                ["edit", "Sửa"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={mode === id}
                className={`shelfcode-mode${mode === id ? " is-active" : ""}`}
                onClick={() => {
                  setMode(id);
                  if (id === "place" && !activeProduct) setScannerOpen(true);
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {mode === "edit" ? (
            <FloorEditor
              floor={activeFloor}
              selectedSlot={selectedSlot ?? null}
              onRenameFloor={(name) =>
                commit(updateFloor(state, activeFloor.id, { name }))
              }
              onResize={(cols, rows) => {
                commit(resizeFloor(state, activeFloor.id, cols, rows));
                setSelectedSlotId(null);
              }}
              onChangeSlot={(slot) => {
                commit(upsertSlot(state, activeFloor.id, slot));
                setSelectedSlotId(slot.id);
              }}
              onDeleteSlot={(slotId) => {
                commit(deleteSlot(state, activeFloor.id, slotId));
                setSelectedSlotId(null);
                setToast("Đã xóa ô");
              }}
            />
          ) : null}

          {mode === "find" ? (
            <div className="shelfcode-find">
              <label htmlFor="shelfcode-find">Tìm theo tên hoặc mã</label>
              <input
                id="shelfcode-find"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Coca, sữa, 0001…"
                autoComplete="off"
              />
              {findResults.length > 0 ? (
                <ul className="shelfcode-results">
                  {findResults.map((product) => (
                    <li key={product.code}>
                      <button
                        type="button"
                        onClick={() => focusFindResult(product)}
                      >
                        <span className="shelfcode-result-name">
                          {product.name}
                        </span>
                        <span className="shelfcode-result-meta">
                          <span className="shelfcode-code">{product.code}</span>
                          <span>{placementLabel(product.code)}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}

          {mode === "place" && activeProduct ? (
            <div className="shelfcode-product">
              <div className="shelfcode-product-head">
                <p className="shelfcode-product-kicker">Mã hàng đang chọn</p>
                <button
                  type="button"
                  className="shelfcode-ghost"
                  onClick={() => setScannerOpen(true)}
                >
                  Quét mã khác
                </button>
              </div>
              <p className="shelfcode-active-name">
                {draftName.trim() || "Chưa đặt tên"}
              </p>
              <p className="shelfcode-code shelfcode-code-lg">
                {activeProduct.code}
              </p>
              <label htmlFor="shelfcode-name">Sửa tên hàng</label>
              <div className="shelfcode-name-row">
                <input
                  id="shelfcode-name"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="Nhập tên trên kệ"
                />
                <button
                  type="button"
                  className="shelfcode-primary"
                  onClick={saveName}
                >
                  Lưu
                </button>
              </div>
              <p className="shelfcode-hint">
                Đang gắn trên <strong>{activeFloor.name}</strong>. Chạm một ô
                trên sơ đồ để ghim. Ghim hiện tên và 4 số cuối của mã.
              </p>
            </div>
          ) : null}

          {mode === "browse" && selectedSlot ? (
            <div className="shelfcode-slot-detail">
              <p className="shelfcode-product-kicker">
                {activeFloor.name} · {zoneById(selectedSlot.zoneId).name} ·{" "}
                {selectedSlot.label}
              </p>
              {slotPlacements.length === 0 ? (
                <p className="shelfcode-hint">Ô này chưa có hàng.</p>
              ) : (
                <ul className="shelfcode-results">
                  {slotPlacements.map((row) => (
                    <li key={row.code}>
                      <div className="shelfcode-slot-row">
                        <button
                          type="button"
                          className="shelfcode-slot-row-main"
                          onClick={() => {
                            if (row.product) focusFindResult(row.product);
                          }}
                        >
                          <span className="shelfcode-result-name">
                            {row.product?.name ?? "Không rõ"}
                          </span>
                          <span className="shelfcode-code">{row.code}</span>
                        </button>
                        <button
                          type="button"
                          className="shelfcode-ghost"
                          onClick={() => clearPlacement(row.code)}
                        >
                          Gỡ
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}

          {mode !== "edit" ? (
            <div className="shelfcode-actions">
              <button
                type="button"
                className="shelfcode-scan-cta"
                onClick={() => setScannerOpen(true)}
              >
                Quét sản phẩm
              </button>
            </div>
          ) : null}
        </section>
      </main>

      {toast ? <div className="shelfcode-toast">{toast}</div> : null}

      <Scanner
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={handleScan}
      />

      <style jsx global>{`
        .shelfcode-root {
          --sc-ink: #10231f;
          --sc-muted: #4d635c;
          --sc-paper: #d9e4df;
          --sc-panel: rgba(247, 251, 248, 0.92);
          --sc-accent: #1f7a62;
          --sc-accent-2: #c6e26a;
          --sc-line: rgba(16, 35, 31, 0.14);
          --sc-danger: #9b3b2e;
          min-height: 100dvh;
          color: var(--sc-ink);
          font-family: var(--font-sc-sans), sans-serif;
          background:
            radial-gradient(120% 80% at 10% -10%, #b7d4c8 0%, transparent 55%),
            radial-gradient(90% 70% at 100% 0%, #e7f0a8 0%, transparent 45%),
            linear-gradient(180deg, #cfdcd6 0%, #e7eee9 42%, #f3f7f4 100%);
          position: relative;
          overflow-x: hidden;
        }

        .shelfcode-atmosphere {
          pointer-events: none;
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(16, 35, 31, 0.035) 1px, transparent 1px),
            linear-gradient(90deg, rgba(16, 35, 31, 0.035) 1px, transparent 1px);
          background-size: 28px 28px;
          mask-image: linear-gradient(180deg, rgba(0, 0, 0, 0.55), transparent 70%);
        }

        .shelfcode-top {
          position: relative;
          z-index: 2;
          padding: 1rem 1.1rem 0.4rem;
          display: grid;
          gap: 0.65rem;
        }

        .shelfcode-home {
          width: fit-content;
          color: var(--sc-muted);
          font-size: 0.85rem;
          font-weight: 600;
          text-decoration: none;
        }

        .shelfcode-brand-block {
          animation: shelfcode-rise 0.7s ease both;
        }

        .shelfcode-brand {
          margin: 0;
          font-family: var(--font-sc-display), sans-serif;
          font-size: clamp(1.9rem, 7.5vw, 2.8rem);
          font-weight: 800;
          letter-spacing: -0.03em;
          line-height: 1.05;
          color: var(--sc-ink);
        }

        .shelfcode-tagline {
          margin: 0.35rem 0 0;
          color: var(--sc-muted);
          font-size: 0.98rem;
          font-weight: 500;
        }

        .shelfcode-floors {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 0.4rem;
          animation: shelfcode-rise 0.75s 0.04s ease both;
        }

        .shelfcode-floor-tab {
          border: 1px solid var(--sc-line);
          background: rgba(255, 255, 255, 0.55);
          color: var(--sc-muted);
          font: inherit;
          font-weight: 700;
          padding: 0.7rem 0.75rem;
          cursor: pointer;
        }

        .shelfcode-floor-tab.is-active {
          background: var(--sc-ink);
          border-color: var(--sc-ink);
          color: #f4f8f5;
        }

        .shelfcode-main {
          position: relative;
          z-index: 2;
          display: grid;
          gap: 0.85rem;
          padding: 0.4rem 0.85rem 1.25rem;
        }

        .shelfcode-map-stage {
          border: 1px solid var(--sc-line);
          background:
            linear-gradient(160deg, rgba(255, 255, 255, 0.55), rgba(255, 255, 255, 0.18)),
            #9fb5ab;
          padding: 0.45rem;
          animation: shelfcode-rise 0.8s 0.08s ease both;
        }

        .shelfcode-map {
          width: 100%;
          display: grid;
          gap: 0.4rem;
        }

        .shelfcode-map-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.5rem;
        }

        .shelfcode-map-hint {
          font-size: 0.72rem;
          color: var(--sc-muted);
          line-height: 1.25;
        }

        .shelfcode-zoom-btns {
          display: flex;
          gap: 0.25rem;
          flex-shrink: 0;
        }

        .shelfcode-zoom-btn {
          width: 2rem;
          height: 2rem;
          border: 1px solid var(--sc-line);
          background: rgba(255, 255, 255, 0.75);
          color: var(--sc-ink);
          font: inherit;
          font-weight: 700;
          cursor: pointer;
          padding: 0;
        }

        .shelfcode-zoom-btn:disabled {
          opacity: 0.4;
          cursor: default;
        }

        .shelfcode-map-viewport {
          overflow: hidden;
          touch-action: none;
          border: 1px solid rgba(16, 35, 31, 0.12);
          background: #e8eee9;
          min-height: min(52dvh, 30rem);
          cursor: grab;
        }

        .shelfcode-map-viewport:active {
          cursor: grabbing;
        }

        .shelfcode-map-canvas {
          width: 100%;
          will-change: transform;
        }

        .shelfcode-grid {
          display: grid;
          gap: 0.28rem;
          min-height: min(52dvh, 30rem);
          padding: 0.2rem;
        }

        .shelfcode-grid.is-dense {
          gap: 0.1rem;
          min-height: min(58dvh, 34rem);
        }

        .shelfcode-slot {
          position: relative;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 0.2rem;
          border: 1px solid rgba(16, 35, 31, 0.16);
          background: color-mix(in srgb, var(--slot-tone) 78%, #f4f8f5);
          color: var(--sc-ink);
          text-align: left;
          padding: 0.22rem 0.28rem;
          cursor: pointer;
          min-width: 0;
          min-height: 0;
          overflow: hidden;
          transition:
            box-shadow 160ms ease,
            border-color 160ms ease,
            filter 160ms ease;
        }

        .shelfcode-map-viewport.is-overview .shelfcode-slot {
          background: color-mix(in srgb, var(--slot-tone) 88%, #ffffff);
          border-color: rgba(16, 35, 31, 0.1);
          padding: 0.08rem;
        }

        .shelfcode-slot.is-pillar {
          background: #1e1e1e;
          color: #eee;
          border-color: #111;
        }

        .shelfcode-dot {
          width: 0.35rem;
          height: 0.35rem;
          border-radius: 50%;
          margin: auto;
          background: rgba(16, 35, 31, 0.55);
        }

        .shelfcode-slot.has-stock .shelfcode-dot {
          background: var(--sc-accent);
        }

        .shelfcode-slot-ghost {
          background: rgba(255, 255, 255, 0.28);
          border-style: dashed;
          border-color: rgba(16, 35, 31, 0.28);
        }

        .shelfcode-slot.is-editing {
          border-style: dashed;
        }

        .shelfcode-slot:hover,
        .shelfcode-slot:focus-visible {
          outline: none;
          filter: brightness(1.06);
          box-shadow: 0 0 0 2px color-mix(in srgb, var(--sc-accent) 55%, white);
        }

        .shelfcode-slot.is-selected {
          border-color: var(--sc-ink);
          box-shadow: inset 0 0 0 2px var(--sc-ink);
        }

        .shelfcode-slot.is-hit {
          animation: shelfcode-pulse 1.2s ease infinite;
        }

        .shelfcode-slot.is-placing {
          border-style: dashed;
        }

        .shelfcode-slot-meta {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          gap: 0.25rem;
        }

        .shelfcode-slot-zone {
          font-family: var(--font-sc-mono), monospace;
          font-size: 0.68rem;
          font-weight: 600;
          letter-spacing: 0.04em;
          color: color-mix(in srgb, var(--slot-tone) 70%, #10231f);
        }

        .shelfcode-slot-label {
          font-size: 0.72rem;
          font-weight: 600;
          color: var(--sc-muted);
        }

        .shelfcode-slot-empty {
          font-size: 0.72rem;
          color: color-mix(in srgb, var(--sc-muted) 70%, transparent);
        }

        .shelfcode-pins {
          display: flex;
          flex-direction: column;
          gap: 0.22rem;
        }

        .shelfcode-pin {
          display: grid;
          gap: 0.05rem;
          background: rgba(16, 35, 31, 0.88);
          color: #f4f8f5;
          padding: 0.28rem 0.35rem;
          animation: shelfcode-pin-in 0.35s ease both;
        }

        .shelfcode-pin.is-hit {
          background: var(--sc-accent);
        }

        .shelfcode-pin-name {
          font-size: 0.68rem;
          font-weight: 600;
          line-height: 1.15;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .shelfcode-pin-code {
          font-family: var(--font-sc-mono), monospace;
          font-size: 0.62rem;
          letter-spacing: 0.03em;
          color: var(--sc-accent-2);
        }

        .shelfcode-pin-more {
          font-size: 0.68rem;
          font-weight: 700;
          color: var(--sc-ink);
        }

        .shelfcode-dock {
          background: var(--sc-panel);
          border: 1px solid var(--sc-line);
          backdrop-filter: blur(10px);
          padding: 0.85rem 0.9rem 1rem;
          display: grid;
          gap: 0.8rem;
          animation: shelfcode-rise 0.85s 0.14s ease both;
        }

        .shelfcode-modes {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 0.35rem;
        }

        .shelfcode-mode {
          border: 1px solid var(--sc-line);
          background: transparent;
          color: var(--sc-muted);
          font-weight: 600;
          padding: 0.55rem 0.25rem;
          cursor: pointer;
          font-size: 0.88rem;
        }

        .shelfcode-mode.is-active {
          background: var(--sc-ink);
          border-color: var(--sc-ink);
          color: #f4f8f5;
        }

        .shelfcode-find,
        .shelfcode-product,
        .shelfcode-slot-detail,
        .shelfcode-editor,
        .shelfcode-slot-edit {
          display: grid;
          gap: 0.45rem;
        }

        .shelfcode-find label,
        .shelfcode-product label,
        .shelfcode-manual label,
        .shelfcode-editor label,
        .shelfcode-slot-edit label {
          font-size: 0.78rem;
          font-weight: 600;
          color: var(--sc-muted);
        }

        .shelfcode-find input,
        .shelfcode-product input,
        .shelfcode-manual input,
        .shelfcode-editor input,
        .shelfcode-slot-edit input,
        .shelfcode-slot-edit select {
          width: 100%;
          border: 1px solid var(--sc-line);
          background: #fff;
          color: var(--sc-ink);
          padding: 0.7rem 0.75rem;
          font: inherit;
        }

        .shelfcode-find input:focus,
        .shelfcode-product input:focus,
        .shelfcode-manual input:focus,
        .shelfcode-editor input:focus,
        .shelfcode-slot-edit input:focus,
        .shelfcode-slot-edit select:focus {
          outline: 2px solid color-mix(in srgb, var(--sc-accent) 55%, white);
          outline-offset: 1px;
        }

        .shelfcode-size-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0.65rem;
        }

        .shelfcode-stepper {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.35rem;
          border: 1px solid var(--sc-line);
          background: #fff;
          padding: 0.35rem 0.5rem;
          font-family: var(--font-sc-mono), monospace;
          font-weight: 600;
        }

        .shelfcode-stepper .shelfcode-ghost {
          font-size: 1.1rem;
          min-width: 1.6rem;
        }

        .shelfcode-results {
          list-style: none;
          margin: 0;
          padding: 0;
          display: grid;
          gap: 0.35rem;
        }

        .shelfcode-results button,
        .shelfcode-slot-row-main {
          width: 100%;
          text-align: left;
          border: 1px solid var(--sc-line);
          background: #fff;
          padding: 0.65rem 0.7rem;
          cursor: pointer;
          display: grid;
          gap: 0.2rem;
        }

        .shelfcode-result-name {
          font-weight: 600;
          font-size: 0.95rem;
        }

        .shelfcode-result-meta {
          display: flex;
          justify-content: space-between;
          gap: 0.5rem;
          font-size: 0.75rem;
          color: var(--sc-muted);
        }

        .shelfcode-code {
          font-family: var(--font-sc-mono), monospace;
          font-size: 0.78rem;
          letter-spacing: 0.02em;
          color: var(--sc-accent);
        }

        .shelfcode-code-lg {
          font-size: 1.05rem;
          font-weight: 600;
          margin: 0;
        }

        .shelfcode-active-name {
          margin: 0;
          font-family: var(--font-sc-display), sans-serif;
          font-size: 1.35rem;
          font-weight: 700;
          letter-spacing: -0.02em;
          line-height: 1.15;
        }

        .shelfcode-product-head,
        .shelfcode-name-row,
        .shelfcode-manual-row,
        .shelfcode-slot-row {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        .shelfcode-name-row,
        .shelfcode-manual-row {
          align-items: stretch;
        }

        .shelfcode-name-row input,
        .shelfcode-manual-row input {
          flex: 1;
        }

        .shelfcode-product-kicker {
          margin: 0;
          font-size: 0.78rem;
          font-weight: 700;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          color: var(--sc-muted);
        }

        .shelfcode-hint {
          margin: 0;
          font-size: 0.82rem;
          color: var(--sc-muted);
          line-height: 1.4;
        }

        .shelfcode-actions {
          display: grid;
        }

        .shelfcode-scan-cta,
        .shelfcode-primary,
        .shelfcode-danger {
          border: none;
          background: var(--sc-accent);
          color: #f7fff9;
          font: inherit;
          font-weight: 700;
          padding: 0.9rem 1rem;
          cursor: pointer;
        }

        .shelfcode-danger {
          background: color-mix(in srgb, var(--sc-danger) 88%, black);
          margin-top: 0.25rem;
        }

        .shelfcode-scan-cta {
          background: linear-gradient(135deg, #186954, #249575);
          font-size: 1.05rem;
          letter-spacing: -0.01em;
        }

        .shelfcode-ghost {
          border: none;
          background: transparent;
          color: var(--sc-muted);
          font: inherit;
          font-weight: 600;
          font-size: 0.85rem;
          cursor: pointer;
          padding: 0.35rem 0.2rem;
          white-space: nowrap;
        }

        .shelfcode-toast {
          position: fixed;
          left: 50%;
          bottom: 1.2rem;
          transform: translateX(-50%);
          z-index: 40;
          background: var(--sc-ink);
          color: #f4f8f5;
          padding: 0.7rem 1rem;
          font-size: 0.9rem;
          font-weight: 600;
          max-width: min(92vw, 24rem);
          animation: shelfcode-rise 0.25s ease both;
        }

        .shelfcode-scanner {
          position: fixed;
          inset: 0;
          z-index: 50;
          background: rgba(10, 18, 16, 0.72);
          display: grid;
          align-items: end;
          padding: 0.75rem;
        }

        .shelfcode-scanner-frame {
          background: #f7fbf8;
          color: var(--sc-ink);
          border: 1px solid var(--sc-line);
          padding: 0.9rem;
          display: grid;
          gap: 0.75rem;
          max-width: 32rem;
          width: 100%;
          margin: 0 auto;
          animation: shelfcode-rise 0.28s ease both;
        }

        .shelfcode-scanner-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .shelfcode-scanner-kicker {
          margin: 0;
          font-family: var(--font-sc-display), sans-serif;
          font-size: 1.35rem;
          font-weight: 700;
        }

        .shelfcode-viewfinder {
          position: relative;
          aspect-ratio: 3 / 4;
          overflow: hidden;
          background: #10231f;
        }

        .shelfcode-video {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .shelfcode-reticle {
          position: absolute;
          inset: 18% 12%;
          border: 2px solid rgba(198, 226, 106, 0.9);
          box-shadow: 0 0 0 999px rgba(0, 0, 0, 0.28);
          pointer-events: none;
        }

        .shelfcode-viewfinder-hint,
        .shelfcode-scan-error,
        .shelfcode-scan-hint {
          margin: 0;
          font-size: 0.85rem;
          color: var(--sc-muted);
        }

        .shelfcode-scan-hint {
          color: var(--sc-accent);
          font-weight: 600;
        }

        .shelfcode-viewfinder-hint {
          position: absolute;
          left: 50%;
          bottom: 1rem;
          transform: translateX(-50%);
          color: #f4f8f5;
          background: rgba(16, 35, 31, 0.7);
          padding: 0.35rem 0.6rem;
        }

        .shelfcode-manual {
          display: grid;
          gap: 0.4rem;
        }

        .shelfcode-scan-actions {
          display: grid;
        }

        .shelfcode-file-input {
          position: absolute;
          width: 1px;
          height: 1px;
          opacity: 0;
          pointer-events: none;
        }

        @keyframes shelfcode-rise {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes shelfcode-pin-in {
          from {
            opacity: 0;
            transform: scale(0.94);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        @keyframes shelfcode-pulse {
          0%,
          100% {
            box-shadow: 0 0 0 0 rgba(31, 122, 98, 0.35);
          }
          50% {
            box-shadow: 0 0 0 4px rgba(31, 122, 98, 0.2);
          }
        }

        @media (min-width: 820px) {
          .shelfcode-main {
            grid-template-columns: 1.4fr 0.9fr;
            align-items: start;
            max-width: 1100px;
            margin: 0 auto;
          }

          .shelfcode-dock {
            position: sticky;
            top: 0.75rem;
          }

          .shelfcode-viewfinder {
            aspect-ratio: 16 / 10;
          }
        }
      `}</style>
    </div>
  );
}
