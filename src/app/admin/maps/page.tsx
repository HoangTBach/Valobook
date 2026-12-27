import { Suspense } from "react";
import MapLibrary from "@/components/maps/MapLibrary";
import Access from "@/components/admin/Access";
export const metadata = { title: "Quản lý bản đồ" };
export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang tải bản đồ…</p>}>
      <Access>
        <MapLibrary admin />
      </Access>
    </Suspense>
  );
}
