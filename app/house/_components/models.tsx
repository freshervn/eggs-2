"use client";

import { createContext, useContext, useMemo } from "react";
import * as THREE from "three";
import type { HouseObject } from "../_lib/catalog";

/** When true, models render semi-transparent (used for placement previews). */
export const GhostContext = createContext(false);

type V3 = [number, number, number];

function Mat({ color, roughness = 0.8, metalness = 0 }: { color: string; roughness?: number; metalness?: number }) {
  const ghost = useContext(GhostContext);
  return (
    <meshStandardMaterial
      color={color}
      roughness={roughness}
      metalness={metalness}
      transparent={ghost}
      opacity={ghost ? 0.45 : 1}
      depthWrite={!ghost}
    />
  );
}

function Box({ args, position, color, roughness, metalness }: { args: V3; position: V3; color: string; roughness?: number; metalness?: number }) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={args} />
      <Mat color={color} roughness={roughness} metalness={metalness} />
    </mesh>
  );
}

function shade(hex: string, amount: number) {
  return "#" + new THREE.Color(hex).offsetHSL(0, 0, amount).getHexString();
}

function Door({ size: [w, h, d], color }: HouseObject) {
  const f = 0.07;
  const frame = "#f5f5f4";
  return (
    <>
      <Box args={[f, h, d]} position={[-w / 2 + f / 2, h / 2, 0]} color={frame} />
      <Box args={[f, h, d]} position={[w / 2 - f / 2, h / 2, 0]} color={frame} />
      <Box args={[w, f, d]} position={[0, h - f / 2, 0]} color={frame} />
      <Box args={[w - 2 * f, h - f, d * 0.85]} position={[0, (h - f) / 2, 0]} color={color} roughness={0.6} />
      <mesh position={[w / 2 - f - 0.1, h * 0.48, d * 0.45]} castShadow>
        <sphereGeometry args={[0.035, 12, 12]} />
        <Mat color="#d4af37" roughness={0.3} metalness={0.8} />
      </mesh>
    </>
  );
}

function Window({ size: [w, h, d], color }: HouseObject) {
  const f = 0.07;
  const frame = "#fafaf9";
  return (
    <>
      <Box args={[f, h, d]} position={[-w / 2 + f / 2, h / 2, 0]} color={frame} />
      <Box args={[f, h, d]} position={[w / 2 - f / 2, h / 2, 0]} color={frame} />
      <Box args={[w, f, d]} position={[0, h - f / 2, 0]} color={frame} />
      <Box args={[w + 0.1, f, d + 0.08]} position={[0, f / 2, 0]} color={frame} />
      <Box args={[f * 0.6, h - 2 * f, d * 0.9]} position={[0, h / 2, 0]} color={frame} />
      <Box args={[w - 2 * f, h - 2 * f, d * 0.8]} position={[0, h / 2, 0]} color={color} roughness={0.1} metalness={0.4} />
    </>
  );
}

function Roof({ size: [w, h, d], color }: HouseObject) {
  const ghost = useContext(GhostContext);
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, 0);
    shape.lineTo(w / 2, 0);
    shape.lineTo(0, h);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
    g.translate(0, 0, -d / 2);
    return g;
  }, [w, h, d]);
  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial
        color={color}
        roughness={0.9}
        side={THREE.DoubleSide}
        transparent={ghost}
        opacity={ghost ? 0.45 : 1}
      />
    </mesh>
  );
}

function Stairs({ size: [w, h, d], color }: HouseObject) {
  const steps = Math.max(3, Math.round(h / 0.18));
  const rise = h / steps;
  const run = d / steps;
  return (
    <>
      {Array.from({ length: steps }, (_, i) => (
        <Box
          key={i}
          args={[w, rise * (i + 1), run]}
          position={[0, (rise * (i + 1)) / 2, -d / 2 + run * (i + 0.5)]}
          color={i % 2 ? color : shade(color, 0.05)}
        />
      ))}
    </>
  );
}

function Bed({ size: [w, h, d], color }: HouseObject) {
  const base = h * 0.45;
  const mattress = h - base;
  return (
    <>
      <Box args={[w, base, d]} position={[0, base / 2, 0]} color="#8b5e3c" />
      <Box args={[w, 1, 0.08]} position={[0, 0.5, -d / 2 + 0.04]} color="#6b4226" />
      <Box args={[w - 0.06, mattress, d - 0.12]} position={[0, base + mattress / 2, 0.03]} color="#ffffff" />
      <Box args={[w - 0.02, mattress * 0.3 + 0.02, d * 0.6]} position={[0, base + mattress, d * 0.2]} color={color} />
      <Box args={[w * 0.38, 0.12, 0.35]} position={[-w * 0.22, h + 0.04, -d / 2 + 0.3]} color="#f8fafc" />
      <Box args={[w * 0.38, 0.12, 0.35]} position={[w * 0.22, h + 0.04, -d / 2 + 0.3]} color="#f8fafc" />
    </>
  );
}

function Sofa({ size: [w, h, d], color }: HouseObject) {
  const seat = h * 0.5;
  const arm = 0.18;
  return (
    <>
      <Box args={[w, seat, d]} position={[0, seat / 2, 0]} color={color} />
      <Box args={[w, h, d * 0.25]} position={[0, h / 2, -d / 2 + d * 0.125]} color={color} />
      <Box args={[arm, h * 0.72, d]} position={[-w / 2 + arm / 2, (h * 0.72) / 2, 0]} color={shade(color, -0.05)} />
      <Box args={[arm, h * 0.72, d]} position={[w / 2 - arm / 2, (h * 0.72) / 2, 0]} color={shade(color, -0.05)} />
      <Box args={[(w - 2 * arm) / 2 - 0.02, 0.1, d * 0.7]} position={[-(w - 2 * arm) / 4, seat + 0.05, d * 0.1]} color={shade(color, 0.08)} />
      <Box args={[(w - 2 * arm) / 2 - 0.02, 0.1, d * 0.7]} position={[(w - 2 * arm) / 4, seat + 0.05, d * 0.1]} color={shade(color, 0.08)} />
    </>
  );
}

function Legs({ w, d, h, inset, thickness, color }: { w: number; d: number; h: number; inset: number; thickness: number; color: string }) {
  const x = w / 2 - inset;
  const z = d / 2 - inset;
  return (
    <>
      {[[-x, -z], [x, -z], [-x, z], [x, z]].map(([lx, lz], i) => (
        <Box key={i} args={[thickness, h, thickness]} position={[lx, h / 2, lz]} color={color} />
      ))}
    </>
  );
}

function Table({ size: [w, h, d], color }: HouseObject) {
  const top = 0.05;
  return (
    <>
      <Box args={[w, top, d]} position={[0, h - top / 2, 0]} color={color} roughness={0.5} />
      <Legs w={w} d={d} h={h - top} inset={0.07} thickness={0.06} color={shade(color, -0.1)} />
    </>
  );
}

function Chair({ size: [w, h, d], color }: HouseObject) {
  const seatY = h * 0.5;
  return (
    <>
      <Box args={[w, 0.05, d]} position={[0, seatY, 0]} color={color} />
      <Legs w={w} d={d} h={seatY} inset={0.03} thickness={0.04} color={color} />
      <Box args={[w, h - seatY, 0.05]} position={[0, seatY + (h - seatY) / 2, -d / 2 + 0.025]} color={color} />
    </>
  );
}

function Cabinet({ size: [w, h, d], color }: HouseObject) {
  const doors = Math.max(1, Math.round(w / 0.6));
  const dw = w / doors;
  return (
    <>
      <Box args={[w, h, d]} position={[0, h / 2, 0]} color={color} />
      {Array.from({ length: doors }, (_, i) => (
        <Box
          key={i}
          args={[0.025, Math.min(0.2, h * 0.3), 0.03]}
          position={[-w / 2 + dw * (i + 0.5) + (i % 2 ? -dw * 0.35 : dw * 0.35), h * 0.6, d / 2 + 0.015]}
          color="#9ca3af"
          metalness={0.7}
          roughness={0.3}
        />
      ))}
    </>
  );
}

function Bathtub({ size: [w, h, d], color }: HouseObject) {
  return (
    <>
      <Box args={[w, h, d]} position={[0, h / 2, 0]} color={color} roughness={0.2} />
      <Box args={[w - 0.14, 0.01, d - 0.14]} position={[0, h + 0.005, 0]} color="#7dd3fc" roughness={0.05} metalness={0.2} />
    </>
  );
}

function Tree({ size: [w, h], color }: HouseObject) {
  const trunkH = h * 0.4;
  const r = w / 2;
  return (
    <>
      <mesh position={[0, trunkH / 2, 0]} castShadow>
        <cylinderGeometry args={[w * 0.05, w * 0.07, trunkH, 8]} />
        <Mat color="#6b4226" />
      </mesh>
      <mesh position={[0, h - r, 0]} castShadow>
        <dodecahedronGeometry args={[r, 1]} />
        <Mat color={color} />
      </mesh>
    </>
  );
}

export function Model3D(obj: HouseObject) {
  const [w, h, d] = obj.size;
  switch (obj.type) {
    case "door":
      return <Door {...obj} />;
    case "window":
      return <Window {...obj} />;
    case "roof":
      return <Roof {...obj} />;
    case "stairs":
      return <Stairs {...obj} />;
    case "bed":
      return <Bed {...obj} />;
    case "sofa":
      return <Sofa {...obj} />;
    case "table":
      return <Table {...obj} />;
    case "chair":
      return <Chair {...obj} />;
    case "cabinet":
      return <Cabinet {...obj} />;
    case "bathtub":
      return <Bathtub {...obj} />;
    case "tree":
      return <Tree {...obj} />;
    default:
      return <Box args={[w, h, d]} position={[0, h / 2, 0]} color={obj.color} />;
  }
}
