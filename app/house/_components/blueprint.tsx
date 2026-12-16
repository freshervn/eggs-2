"use client";

import { Line, Text } from "@react-three/drei";
import type { HouseObject } from "../_lib/catalog";

export const BP_BG = "#0b3a75";
export const BP_LINE = "#e0f2fe";
export const BP_SELECTED = "#fbbf24";

type P3 = [number, number, number];

const LAYER: Record<HouseObject["type"], number> = {
  floor: 0.02,
  stairs: 0.04,
  bed: 0.04,
  sofa: 0.04,
  table: 0.04,
  chair: 0.045,
  cabinet: 0.04,
  bathtub: 0.04,
  box: 0.04,
  tree: 0.05,
  wall: 0.06,
  door: 0.08,
  window: 0.08,
  roof: 0.1,
};

function rect(w: number, d: number, y: number): P3[] {
  return [
    [-w / 2, y, -d / 2],
    [w / 2, y, -d / 2],
    [w / 2, y, d / 2],
    [-w / 2, y, d / 2],
    [-w / 2, y, -d / 2],
  ];
}

function Fill({ w, d, y, color, opacity = 1 }: { w: number; d: number; y: number; color: string; opacity?: number }) {
  return (
    <mesh position={[0, y, 0]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[w, d]} />
      <meshBasicMaterial color={color} transparent={opacity < 1} opacity={opacity} />
    </mesh>
  );
}

/** Plan symbol for one object, drawn in the object's local (rotated) frame. */
export function BlueprintSymbol({ obj, selected }: { obj: HouseObject; selected: boolean }) {
  const [w, , d] = obj.size;
  const y = LAYER[obj.type];
  const line = selected ? BP_SELECTED : BP_LINE;
  const width = selected ? 2.5 : 1.5;

  switch (obj.type) {
    case "floor":
      return (
        <>
          <Fill w={w} d={d} y={y} color={obj.color} opacity={0.15} />
          <Line points={rect(w, d, y)} color={line} lineWidth={selected ? 2 : 0.8} dashed dashSize={0.15} gapSize={0.1} />
        </>
      );
    case "wall":
      return (
        <>
          <Fill w={w} d={d} y={y} color={selected ? BP_SELECTED : "#bfdbfe"} />
          <Line points={rect(w, d, y + 0.001)} color={line} lineWidth={width} />
        </>
      );
    case "door": {
      const arc: P3[] = Array.from({ length: 17 }, (_, i) => {
        const a = (i / 16) * (Math.PI / 2);
        return [-w / 2 + Math.cos(a) * w, y, d / 2 + Math.sin(a) * w];
      });
      return (
        <>
          <Fill w={w} d={d} y={y} color={BP_BG} />
          <Line points={[[-w / 2, y, d / 2], [-w / 2, y, d / 2 + w]]} color={line} lineWidth={width} />
          <Line points={arc} color={line} lineWidth={1} dashed dashSize={0.08} gapSize={0.06} />
          <Line points={[[-w / 2, y, -d / 2], [-w / 2, y, d / 2]]} color={line} lineWidth={width} />
          <Line points={[[w / 2, y, -d / 2], [w / 2, y, d / 2]]} color={line} lineWidth={width} />
        </>
      );
    }
    case "window":
      return (
        <>
          <Fill w={w} d={d} y={y} color={BP_BG} />
          <Line points={rect(w, d * 0.7, y)} color={line} lineWidth={width} />
          <Line points={[[-w / 2, y, 0], [w / 2, y, 0]]} color={line} lineWidth={1} />
        </>
      );
    case "roof":
      return (
        <>
          <Line points={rect(w, d, y)} color={line} lineWidth={selected ? 2 : 1} dashed dashSize={0.3} gapSize={0.15} />
          <Line points={[[0, y, -d / 2], [0, y, d / 2]]} color={line} lineWidth={1} dashed dashSize={0.3} gapSize={0.15} />
        </>
      );
    case "stairs": {
      const steps = Math.max(3, Math.round(obj.size[1] / 0.18));
      return (
        <>
          <Fill w={w} d={d} y={y} color={BP_BG} />
          <Line points={rect(w, d, y)} color={line} lineWidth={width} />
          {Array.from({ length: steps - 1 }, (_, i) => {
            const z = -d / 2 + (d / steps) * (i + 1);
            return <Line key={i} points={[[-w / 2, y, z], [w / 2, y, z]]} color={line} lineWidth={0.8} />;
          })}
          <Line points={[[0, y, -d / 2 + 0.2], [0, y, d / 2 - 0.2], [-0.15, y, d / 2 - 0.4], [0, y, d / 2 - 0.2], [0.15, y, d / 2 - 0.4]]} color={line} lineWidth={1.2} />
        </>
      );
    }
    case "tree": {
      const r = w / 2;
      const circle: P3[] = Array.from({ length: 33 }, (_, i) => {
        const a = (i / 32) * Math.PI * 2;
        return [Math.cos(a) * r, y, Math.sin(a) * r];
      });
      return (
        <>
          <mesh position={[0, y, 0]} rotation-x={-Math.PI / 2}>
            <circleGeometry args={[r, 32]} />
            <meshBasicMaterial color="#14532d" transparent opacity={0.5} />
          </mesh>
          <Line points={circle} color={line} lineWidth={width} />
        </>
      );
    }
    default:
      return (
        <>
          <Fill w={w} d={d} y={y} color="#1e4f91" />
          <Line points={rect(w, d, y + 0.001)} color={line} lineWidth={width} />
          {obj.type === "bed" && (
            <Line points={[[-w / 2, y + 0.001, -d / 2 + 0.45], [w / 2, y + 0.001, -d / 2 + 0.45]]} color={line} lineWidth={1} />
          )}
          {obj.type === "sofa" && (
            <Line points={[[-w / 2, y + 0.001, -d / 2 + d * 0.25], [w / 2, y + 0.001, -d / 2 + d * 0.25]]} color={line} lineWidth={1} />
          )}
          {obj.type === "bathtub" && <Line points={rect(w - 0.14, d - 0.14, y + 0.001)} color={line} lineWidth={1} />}
        </>
      );
  }
}

/** Keeps label text readable (never upside down) for a given object rotation. */
function readableAngle(rotationY: number) {
  let r = ((rotationY % Math.PI) + Math.PI) % Math.PI;
  if (r > Math.PI / 2) r -= Math.PI;
  return r;
}

/** World-space text annotations: wall lengths, room names/areas, furniture names. */
export function BlueprintLabel({ obj }: { obj: HouseObject }) {
  const [x, , z] = obj.position;
  const [w, , d] = obj.size;
  const y = 0.12;

  if (obj.type === "wall") {
    const r = readableAngle(obj.rotationY);
    const offset = d / 2 + 0.22;
    return (
      <group position={[x, y, z]} rotation-y={r}>
        <Text rotation-x={-Math.PI / 2} position={[0, 0, -offset]} fontSize={0.2} color={BP_LINE} anchorX="center" anchorY="middle">
          {w.toFixed(2)} m
        </Text>
      </group>
    );
  }
  if (obj.type === "floor") {
    return (
      <group position={[x, y, z]}>
        <Text rotation-x={-Math.PI / 2} fontSize={0.32} color={BP_LINE} anchorX="center" anchorY="bottom">
          {obj.name.toUpperCase()}
        </Text>
        <Text rotation-x={-Math.PI / 2} position={[0, 0, 0.1]} fontSize={0.22} color="#93c5fd" anchorX="center" anchorY="top">
          {`${(w * d).toFixed(1)} m²  ·  ${w.toFixed(1)} × ${d.toFixed(1)}`}
        </Text>
      </group>
    );
  }
  if (obj.type === "door" || obj.type === "window" || obj.type === "roof" || obj.type === "tree") return null;

  return (
    <group position={[x, y, z]} rotation-y={readableAngle(obj.rotationY)}>
      <Text rotation-x={-Math.PI / 2} fontSize={Math.min(0.16, w / 6)} color="#bfdbfe" anchorX="center" anchorY="middle" maxWidth={w}>
        {obj.name}
      </Text>
    </group>
  );
}
