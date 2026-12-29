import { Suspense } from "react";
import Access from "@/components/admin/Access";
import WeaponLibrary from "@/components/weapons/WeaponLibrary";
export const metadata = { title: "Quản lý vũ khí" };
export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang tải…</p>}>
      <Access>
        <WeaponLibrary admin />
      </Access>
    </Suspense>
  );
}
