import { Suspense } from "react";
import MapLibrary from "@/components/maps/MapLibrary";

export const metadata = { title: "Bản đồ" };
export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang tải bản đồ…</p>}>
      <MapLibrary />
    </Suspense>
  );
}
