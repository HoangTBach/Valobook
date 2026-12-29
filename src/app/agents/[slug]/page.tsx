import { Suspense } from "react";
import AgentDetail from "@/components/agents/AgentDetail";

export const metadata = { title: "Hồ sơ đặc vụ" };
export function generateStaticParams() {
  return [{ slug: "sova" }];
}
export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang tải…</p>}>
      <AgentDetail />
    </Suspense>
  );
}
