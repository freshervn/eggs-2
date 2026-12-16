import type { Metadata, Viewport } from "next";
import ShelfcodeApp from "./_components/ShelfcodeApp";

export const metadata: Metadata = {
  title: "Shelfcode · Sơ đồ kệ siêu thị",
  description:
    "Công cụ điện thoại cho nhân viên siêu thị — quét sản phẩm, đặt tên mã hàng, gắn lên sơ đồ mặt bằng.",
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
