import MarketingNav from "@/components/layout/MarketingNav"
import Footer from "@/components/layout/Footer"

export default function MainLayout({ children }) {
    return (
        <div className="flex min-h-dvh flex-col">
            <MarketingNav />
            <div className="flex flex-1 flex-col">{children}</div>
            <Footer />
        </div>
    )
}