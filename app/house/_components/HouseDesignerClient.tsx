"use client";

import dynamic from "next/dynamic";

const HouseDesigner = dynamic(() => import("./HouseDesigner"), {
  ssr: false,
  loading: () => (
    <div className="flex h-dvh items-center justify-center bg-slate-950 text-sm text-slate-400">
      Loading designer…
    </div>
  ),
});

export default function HouseDesignerClient() {
  return <HouseDesigner />;
}
