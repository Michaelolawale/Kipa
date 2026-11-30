import type { ReactNode } from "react";
import "./globals.css";

export const metadata = {
  title: "KIPA · Education retention and circular resources",
  description: "KIPA helps education systems find where support is needed, keep students in school, and reuse learning materials.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
