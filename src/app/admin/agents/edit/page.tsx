import { Suspense } from "react";
import Access from "@/components/admin/Access";
import AgentEditor from "@/components/agents/AgentEditor";
export const metadata = { title: "Chỉnh sửa đặc vụ" };
export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang tải đặc vụ…</p>}>
      <Access>
        <AgentEditor editing />
      </Access>
    </Suspense>
  );
}
