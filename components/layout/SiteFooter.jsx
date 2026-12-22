"use client"
import { usePathname } from "next/navigation"
import Footer from "@/components/layout/Footer"

// pages (and everything under them) that should NOT show the footer
const HIDE_PREFIXES = ["/profile", "/writecase"]

// pages whose address has a changing part, like /explore/abc123 (but not /explore itself)
const HIDE_PATTERNS = [/^\/explore\/[^/]+$/]

export default function SiteFooter() {
    const pathname = usePathname()

    const hidden =
        HIDE_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`)) ||
        HIDE_PATTERNS.some((re) => re.test(pathname))

    return hidden ? null : <Footer />
}