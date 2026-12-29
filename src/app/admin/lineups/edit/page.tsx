import Access from "@/components/admin/Access";
import { Suspense } from "react";
import Editor from "@/components/admin/Editor";
export const metadata = { title: "Chỉnh sửa lineup" };
export default function Page() {
  return (
    <Suspense fallback={<p>Đang tải lineup…</p>}>
      <Access create>
        <Editor editing />
      </Access>
    </Suspense>
  );
}
