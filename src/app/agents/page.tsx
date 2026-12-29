import { Suspense } from "react";
import AgentLibrary from "@/components/agents/AgentLibrary";

export const metadata = { title: "Đặc vụ" };

export default function Page() {
  return (
    <Suspense fallback={<p role="status">Đang tải…</p>}>
      <AgentLibrary />
    </Suspense>
  );
}
