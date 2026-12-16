"use client";

import { Canvas, type ThreeEvent } from "@react-three/fiber";
import {
  ContactShadows,
  Edges,
  Grid,
  Html,
  OrbitControls,
  OrthographicCamera,
  PerspectiveCamera,
  TransformControls,
} from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef, useState, type Ref, type RefObject } from "react";
import * as THREE from "three";
import {
  CATALOG_BY_TYPE,
  createObject,
  wallEndpoints,
  wallFromPoints,
  type HouseObject,
} from "../_lib/catalog";
import { useDesigner } from "../_lib/store";
import { BP_BG, BlueprintLabel, BlueprintSymbol } from "./blueprint";
import { GhostContext, Model3D } from "./models";

const GRID_STEP = 0.25;
const ENDPOINT_SNAP = 0.35;

type P2 = [number, number];

function snapValue(v: number, on: boolean) {
  return on ? Math.round(v / GRID_STEP) * GRID_STEP : Math.round(v * 100) / 100;
}

function ObjectNode({
  obj,
  selected,
  blueprint,
  targetRef,
}: {
  obj: HouseObject;
  selected: boolean;
  blueprint: boolean;
  targetRef?: (o: THREE.Group | null) => void;
}) {
  const toolKind = useDesigner((s) => s.tool.kind);
  const select = useDesigner((s) => s.select);
  const [w, h, d] = obj.size;

  return (
    <group
      ref={targetRef}
      position={blueprint ? [obj.position[0], 0, obj.position[2]] : obj.position}
      rotation-y={obj.rotationY}
      onClick={(e) => {
        if (toolKind !== "select") return;
        e.stopPropagation();
        select(obj.id);
      }}
      onPointerOver={(e) => {
        if (toolKind !== "select") return;
        e.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto";
      }}
    >
      {blueprint ? (
        <BlueprintSymbol obj={obj} selected={selected} />
      ) : (
        <>
          {obj.type === "wall" || obj.type === "floor" ? (
            <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[w, h, d]} />
              <meshStandardMaterial color={obj.color} roughness={0.9} />
            </mesh>
          ) : (
            <Model3D {...obj} />
          )}
          {selected && (
            <mesh position={[0, h / 2, 0]} raycast={() => null}>
              <boxGeometry args={[w + 0.04, h + 0.04, d + 0.04]} />
              <meshBasicMaterial visible={false} />
              <Edges color="#f59e0b" lineWidth={2} />
            </mesh>
          )}
        </>
      )}
    </group>
  );
}

/** Invisible ground plane that handles placing objects and drawing walls. */
function GroundTool({ gizmoReleasedAt }: { gizmoReleasedAt: RefObject<number> }) {
  const tool = useDesigner((s) => s.tool);
  const snap = useDesigner((s) => s.snap);
  const objects = useDesigner((s) => s.objects);
  const view = useDesigner((s) => s.view);
  const { add, select, setTool } = useDesigner.getState();

  const [hover, setHover] = useState<P2 | null>(null);
  const [wallStart, setWallStart] = useState<P2 | null>(null);

  const endpoints = useMemo(
    () => objects.filter((o) => o.type === "wall").flatMap((o) => wallEndpoints(o)),
    [objects],
  );

  useEffect(() => {
    setWallStart(null);
  }, [tool.kind]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setWallStart(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toFloor = (e: ThreeEvent<PointerEvent | MouseEvent>): P2 => {
    let p: P2 = [snapValue(e.point.x, snap), snapValue(e.point.z, snap)];
    if (tool.kind === "wall") {
      for (const ep of endpoints) {
        if (Math.hypot(ep[0] - e.point.x, ep[1] - e.point.z) < ENDPOINT_SNAP) {
          p = [ep[0], ep[1]];
          break;
        }
      }
      // Hold shift for straight (axis-aligned) walls.
      if (wallStart && e.shiftKey) {
        const dx = Math.abs(p[0] - wallStart[0]);
        const dz = Math.abs(p[1] - wallStart[1]);
        p = dx > dz ? [p[0], wallStart[1]] : [wallStart[0], p[1]];
      }
    }
    return p;
  };

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (performance.now() - gizmoReleasedAt.current < 250) return;
    const p = toFloor(e);
    if (tool.kind === "select") {
      select(null);
    } else if (tool.kind === "place") {
      const entry = CATALOG_BY_TYPE[tool.type];
      const obj = createObject(tool.type, { position: [p[0], entry.elevation ?? 0, p[1]] });
      add(obj, !e.shiftKey);
      if (!e.shiftKey) setTool({ kind: "select" });
    } else if (tool.kind === "wall") {
      if (!wallStart) {
        setWallStart(p);
        return;
      }
      const { position, length, rotationY } = wallFromPoints(wallStart, p);
      if (length < 0.1) return;
      add(createObject("wall", { position, rotationY, size: [length, 2.8, 0.2] }), false);
      setWallStart(p);
    }
  };

  const ghost = useMemo(() => {
    if (!hover) return null;
    if (tool.kind === "place") {
      const entry = CATALOG_BY_TYPE[tool.type];
      return createObject(tool.type, { position: [hover[0], entry.elevation ?? 0, hover[1]] });
    }
    if (tool.kind === "wall" && wallStart) {
      const { position, length, rotationY } = wallFromPoints(wallStart, hover);
      if (length < 0.05) return null;
      return createObject("wall", { position, rotationY, size: [length, 2.8, 0.2] });
    }
    return null;
  }, [hover, tool, wallStart]);

  const blueprint = view === "blueprint";

  return (
    <>
      <mesh
        rotation-x={-Math.PI / 2}
        position-y={-0.001}
        onPointerMove={(e) => setHover(toFloor(e))}
        onPointerLeave={() => setHover(null)}
        onClick={onClick}
        onContextMenu={() => setWallStart(null)}
      >
        <planeGeometry args={[400, 400]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {tool.kind !== "select" && hover && (
        <mesh position={[hover[0], 0.13, hover[1]]} rotation-x={-Math.PI / 2} raycast={() => null}>
          <ringGeometry args={[0.08, 0.13, 24]} />
          <meshBasicMaterial color="#f59e0b" />
        </mesh>
      )}

      {ghost && (
        <GhostContext.Provider value>
          <group
            position={blueprint ? [ghost.position[0], 0, ghost.position[2]] : ghost.position}
            rotation-y={ghost.rotationY}
            raycast={() => null}
          >
            {blueprint ? (
              <BlueprintSymbol obj={ghost} selected />
            ) : ghost.type === "wall" ? (
              <mesh position={[0, ghost.size[1] / 2, 0]}>
                <boxGeometry args={ghost.size} />
                <meshStandardMaterial color="#f59e0b" transparent opacity={0.5} depthWrite={false} />
              </mesh>
            ) : (
              <Model3D {...ghost} />
            )}
          </group>
        </GhostContext.Provider>
      )}

      {tool.kind === "wall" && wallStart && hover && (
        <Html position={[hover[0], blueprint ? 0.2 : 3.1, hover[1]]} center style={{ pointerEvents: "none" }}>
          <div className="whitespace-nowrap rounded-md bg-slate-900/90 px-2 py-1 font-mono text-xs text-amber-300 shadow">
            {Math.hypot(hover[0] - wallStart[0], hover[1] - wallStart[1]).toFixed(2)} m
          </div>
        </Html>
      )}
    </>
  );
}

function SceneContent() {
  const objects = useDesigner((s) => s.objects);
  const selectedId = useDesigner((s) => s.selectedId);
  const view = useDesigner((s) => s.view);
  const toolKind = useDesigner((s) => s.tool.kind);
  const transformMode = useDesigner((s) => s.transformMode);
  const snap = useDesigner((s) => s.snap);
  const update = useDesigner((s) => s.update);

  const [target, setTarget] = useState<THREE.Group | null>(null);
  const gizmoReleasedAt = useRef(0);
  const blueprint = view === "blueprint";
  const selected = objects.find((o) => o.id === selectedId);

  const commitTransform = () => {
    gizmoReleasedAt.current = performance.now();
    if (!target || !selected) return;
    const r = (n: number) => Math.round(n * 1000) / 1000;
    update(selected.id, {
      position: [
        r(target.position.x),
        blueprint ? selected.position[1] : Math.max(0, r(target.position.y)),
        r(target.position.z),
      ],
      rotationY: r(new THREE.Euler().setFromQuaternion(target.quaternion, "YXZ").y),
    });
  };

  return (
    <>
      {blueprint ? (
        <>
          <color attach="background" args={[BP_BG]} />
          <OrthographicCamera makeDefault position={[0, 60, 0]} up={[0, 0, -1]} zoom={42} near={0.1} far={200} />
          <Grid
            args={[200, 200]}
            cellSize={0.5}
            cellThickness={0.6}
            cellColor="#1e5aa8"
            sectionSize={5}
            sectionThickness={1}
            sectionColor="#4f8ad6"
            infiniteGrid
            fadeDistance={400}
          />
        </>
      ) : (
        <>
          <color attach="background" args={["#cfe0ee"]} />
          <fog attach="fog" args={["#cfe0ee", 45, 110]} />
          <PerspectiveCamera makeDefault position={[10, 9, 12]} fov={45} />
          <hemisphereLight args={["#ffffff", "#8a9a7b", 0.9]} />
          <directionalLight
            position={[12, 18, 8]}
            intensity={1.6}
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-left={-20}
            shadow-camera-right={20}
            shadow-camera-top={20}
            shadow-camera-bottom={-20}
            shadow-bias={-0.0005}
          />
          <mesh rotation-x={-Math.PI / 2} position-y={-0.01} receiveShadow raycast={() => null}>
            <circleGeometry args={[80, 64]} />
            <meshStandardMaterial color="#b7c9a2" roughness={1} />
          </mesh>
          <Grid
            args={[200, 200]}
            position-y={0.001}
            cellSize={0.5}
            cellColor="#94a38a"
            sectionSize={5}
            sectionColor="#6b7f5e"
            infiniteGrid
            fadeDistance={50}
          />
          <ContactShadows position-y={0.002} opacity={0.35} scale={40} blur={2} far={6} />
        </>
      )}

      <OrbitControls
        key={view}
        makeDefault
        enableRotate={!blueprint}
        enableDamping
        maxPolarAngle={blueprint ? Math.PI : Math.PI / 2 - 0.05}
        mouseButtons={
          blueprint
            ? { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN }
            : { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN }
        }
      />

      {objects
        .filter((o) => !o.hidden)
        .map((o) => (
          <ObjectNode
            key={o.id}
            obj={o}
            blueprint={blueprint}
            selected={o.id === selectedId}
            targetRef={o.id === selectedId ? setTarget : undefined}
          />
        ))}

      {blueprint && (
        <Suspense fallback={null}>
          {objects
            .filter((o) => !o.hidden)
            .map((o) => (
              <BlueprintLabel key={`label-${o.id}`} obj={o} />
            ))}
        </Suspense>
      )}

      <GroundTool gizmoReleasedAt={gizmoReleasedAt} />

      {selected && !selected.hidden && target && toolKind === "select" && (
        <TransformControls
          object={target}
          mode={transformMode}
          size={blueprint ? 1.6 : 0.8}
          showX={transformMode === "translate"}
          showZ={transformMode === "translate"}
          showY={transformMode === "rotate" || !blueprint}
          translationSnap={snap ? GRID_STEP : null}
          rotationSnap={snap ? THREE.MathUtils.degToRad(15) : null}
          onMouseUp={commitTransform}
        />
      )}
    </>
  );
}

export default function Scene({ canvasRef }: { canvasRef?: Ref<HTMLCanvasElement> }) {
  return (
    <Canvas
      ref={canvasRef}
      shadows
      dpr={[1, 2]}
      gl={{ preserveDrawingBuffer: true, antialias: true }}
      onPointerMissed={() => (document.body.style.cursor = "auto")}
      style={{ touchAction: "none" }}
    >
      <SceneContent />
    </Canvas>
  );
}
