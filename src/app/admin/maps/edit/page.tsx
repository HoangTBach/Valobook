import { Suspense } from "react";
import MapEditor from "@/components/maps/MapEditor";
import Access from "@/components/admin/Access";
export const metadata = { title: "Chỉnh sửa bản đồ" };
export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang tải bản đồ…</p>}>
      <Access>
        <MapEditor editing />
      </Access>
    </Suspense>
  );
}
