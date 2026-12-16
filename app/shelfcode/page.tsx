import type { Metadata, Viewport } from "next";
import ShelfcodeApp from "./_components/ShelfcodeApp";

export const metadata: Metadata = {
  title: "Shelfcode · Store floor map",
  description:
    "Phone tool for supermarket employees — scan a product, name the code, pin it on the floor map.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#cfdcd6",
};

export default function ShelfcodePage() {
  return <ShelfcodeApp />;
}
