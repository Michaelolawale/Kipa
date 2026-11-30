import type { ReactNode } from "react";
import { AuthGate } from "@/components/auth/AuthGate";
import { AppStoreProvider } from "@/components/store/AppStore";
import { Shell } from "@/components/shell/Shell";

// Everything in the app sits behind sign-in. The landing page does not.
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGate>
      <AppStoreProvider>
        <Shell>{children}</Shell>
      </AppStoreProvider>
    </AuthGate>
  );
}
