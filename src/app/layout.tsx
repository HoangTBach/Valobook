import { Suspense } from "react";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import MainLayout from "../components/layout/MainLayout";
import "./globals.css";
import AuthProvider from "@/components/auth/AuthProvider";
import AgentProvider from "@/components/agents/AgentProvider";
import WeaponProvider from "@/components/weapons/WeaponProvider";
import MapProvider from "@/components/maps/MapProvider";
import LineupProvider from "@/components/lineups/LineupProvider";

// Khởi tạo cả sidebar cố định và ngăn điều hướng di động trước lần vẽ đầu.
// Chỉ thay đổi CSS cho trạng thái chờ, không cấp quyền hoặc sửa HTML mà React quản lý.
const sidebarPreview = `(() => {
  const sheet = document.getElementById("vb-sidebar-initial")?.sheet;
  if (!sheet) return;
  try {
    const action = sessionStorage.getItem("valobook:sidebar-action");
    if (action === "manage" || action === "create") {
      sheet.insertRule(":root { --vb-preview-" + action + ": flex; }");
    }
  } catch {}
  try {
    const saved = JSON.parse(localStorage.getItem("valobook:saved") || "[]");
    if (!Array.isArray(saved)) return;
    const size = new Set(saved.filter(id => typeof id === "string")).size;
    const previous = localStorage.getItem("valobook:saved-count");
    const total = previous && /^\\d+$/.test(previous) ? Math.min(size, Number(previous)) : size;
    sheet.insertRule(':root { --vb-saved-total: "' + total + '"; }');
  } catch {}
})();`;

export const metadata: Metadata = {
  title: { default: "ValoBook", template: "%s · ValoBook" },
  icons: { icon: "/icons/brand.svg" },
  description: "Tra cứu lineup, bản đồ, đặc vụ và vũ khí VALORANT.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <head>
        <style id="vb-sidebar-initial" />
        <script dangerouslySetInnerHTML={{ __html: sidebarPreview }} />
      </head>
      <body>
        <Suspense fallback={<p role="status">Đang tải ValoBook…</p>}>
          <AuthProvider>
            <MapProvider>
              <AgentProvider>
                <LineupProvider>
                  <WeaponProvider>
                    <MainLayout>{children}</MainLayout>
                  </WeaponProvider>
                </LineupProvider>
              </AgentProvider>
            </MapProvider>
          </AuthProvider>
        </Suspense>
      </body>
    </html>
  );
}
