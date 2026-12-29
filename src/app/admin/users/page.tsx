import { Suspense } from "react";
import Access from "@/components/admin/Access";
import UserManagement from "@/components/admin/UserManagement";
export const metadata = { title: "Quản lý người dùng" };

export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang tải…</p>}>
      <Access accounts>
        <UserManagement />
      </Access>
    </Suspense>
  );
}
