import type { Metadata } from "next";
import HouseDesignerClient from "./_components/HouseDesignerClient";

export const metadata: Metadata = {
  title: "House Designer",
  description: "Build a house in 3D and view it as a blueprint",
};

export default function HousePage() {
  return <HouseDesignerClient />;
}
