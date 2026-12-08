"use client"
import { usePathname } from "next/navigation"
import Footer from "@/components/layout/Footer"

const HIDE_PREFIXES = ["/profile", "/writecase"]
const HIDE_PATTERNS = [/^\/explore\/[^/]+$/]

export default function SiteFooter() {
    const pathname = usePathname()

    const hidden =
        HIDE_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`)) ||
        HIDE_PATTERNS.some((re) => re.test(pathname))

    return hidden ? null : <Footer />
}