"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Denk_One } from "next/font/google"
import { useAuth } from "@/context/AuthContext"
import Logo from "@/components/Logo"

const font = Denk_One({ subsets: ["latin"], weight: ["400"] })

const LINKS = [
    { label: "Explore", href: "/explore" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
]

export default function MarketingNav() {
    const pathname = usePathname()
    const { user, loading, openAuth } = useAuth()

    return (
        <header className="sticky top-0 z-40 border-b border-gray-200/70 bg-[#f5f5f5]/90 backdrop-blur dark:border-neutral-800 dark:bg-[#0f172a]/90">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 md:px-8">
                <Link href="/" className="flex items-center gap-2" aria-label="CaseVault home">
                    <Logo size={32} />
                    <span className={`text-xl text-[#233D4C] dark:text-white ${font.className}`}>
                        Case<span className="font-bold">Vault</span>
                    </span>
                </Link>

                <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
                    {LINKS.map((l) => (
                        <Link
                            key={l.href}
                            href={l.href}
                            className={`text-sm font-semibold transition ${pathname === l.href
                                ? "text-[#F97316]"
                                : "text-[#233D4C] hover:text-[#F97316] dark:text-gray-200"
                                }`}
                        >
                            {l.label}
                        </Link>
                    ))}
                </nav>

                <div className="flex items-center gap-1 sm:gap-2">
                    {loading ? (
                        <div className="h-9 w-24" />
                    ) : user ? (
                        <Link
                            href="/explore"
                            className="rounded-full bg-[#F97316] px-4 py-2 text-sm font-semibold text-[#0F172A] transition hover:opacity-90"
                        >
                            Open CaseVault
                        </Link>
                    ) : (
                        <>
                            <button
                                type="button"
                                onClick={() => openAuth("signin")}
                                className="px-3 py-2 text-sm font-semibold text-[#233D4C] dark:text-gray-200 cursor-pointer"
                            >
                                Sign in
                            </button>
                            <button
                                type="button"
                                onClick={() => openAuth("signup")}
                                className="rounded-full bg-[#F97316] px-4 py-2 text-sm font-semibold text-[#0F172A] transition hover:opacity-90 cursor-pointer"
                            >
                                <span className="sm:hidden">Join</span>
                                <span className="hidden sm:inline">Join CaseVault</span>
                            </button>
                        </>
                    )}
                </div>
            </div>
        </header>
    )
}