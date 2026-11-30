import type { ReactNode } from "react";
import "./globals.css";
import { AuthGate } from "@/components/auth/AuthGate";
import { AppStoreProvider } from "@/components/store/AppStore";
import { Shell } from "@/components/shell/Shell";

export const metadata = {
  title: "KIPA",
  description: "Education retention and circular resource management",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthGate>
          <AppStoreProvider>
            <Shell>{children}</Shell>
          </AppStoreProvider>
        </AuthGate>
      </body>
    </html>
  );
}
