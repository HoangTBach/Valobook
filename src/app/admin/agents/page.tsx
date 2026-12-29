import { Suspense } from "react";
import AgentLibrary from "@/components/agents/AgentLibrary";
import Access from "@/components/admin/Access";
export const metadata = { title: "Quản lý đặc vụ" };

export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang tải…</p>}>
      <Access>
        <AgentLibrary admin />
      </Access>
    </Suspense>
  );
}
