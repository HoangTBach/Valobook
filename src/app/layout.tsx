import type { Metadata } from "next";
import type { ReactNode } from "react";
import MainLayout from "../components/layout/MainLayout";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "ValoBook", template: "%s · ValoBook" },
  icons: { icon: "/icons/brand.svg" },
  description: "Tra cứu lineup, bản đồ, đặc vụ và vũ khí VALORANT.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <MainLayout>{children}</MainLayout>
      </body>
    </html>
  );
}
