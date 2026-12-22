import Navbar from "@/components/layout/Navbar"
import NotFoundContent from "@/components/NotFoundContent"

export default function NotFound() {
    return (
        <div className="flex min-h-dvh flex-col">
            <Navbar />
            <NotFoundContent />
        </div>
    )
}