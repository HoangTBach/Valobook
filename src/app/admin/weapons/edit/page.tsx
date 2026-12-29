import { Suspense } from "react";
import Access from "@/components/admin/Access";
import WeaponEditor from "@/components/weapons/WeaponEditor";
export const metadata = { title: "Chỉnh sửa vũ khí" };
export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang tải vũ khí…</p>}>
      <Access>
        <WeaponEditor editing />
      </Access>
    </Suspense>
  );
}
