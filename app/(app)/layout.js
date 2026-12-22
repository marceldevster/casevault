import AppShell from "@/components/shell/AppShell"
import RightRail from "@/components/shell/RightRail"

export default function AppLayout({ children }) {
    return <AppShell rail={<RightRail />}>{children}</AppShell>
}