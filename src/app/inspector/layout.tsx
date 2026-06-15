import { AppShell } from "@/components/layout/app-shell";

export default function InspectorLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
