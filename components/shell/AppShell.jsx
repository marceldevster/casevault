"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"
import Avatar from "@mui/material/Avatar"
import { Denk_One } from "next/font/google"
import { LuCompass, LuBookmark, LuUser, LuPencil, LuPlus, LuLogIn } from "react-icons/lu"
import { useAuth } from "@/context/AuthContext"
import Logo from "@/components/Logo"
import ThemeToggle from "@/components/shell/ThemeToggle"

const font = Denk_One({ subsets: ["latin"], weight: ["400"] })

const ITEMS = [
    { key: "explore", label: "Explore", href: "/explore", icon: LuCompass, auth: false, match: (p) => p.startsWith("/explore") },
    { key: "saved", label: "Saved", href: "/profile?tab=saved", icon: LuBookmark, auth: true, match: () => false },
    { key: "profile", label: "Profile", href: "/profile", icon: LuUser, auth: true, match: (p) => p.startsWith("/profile") },
]

// pages where the right-hand column is hidden
const HIDE_RAIL = ["/writecase", "/profile"]

const SMALL_LINKS = [
    { label: "About", href: "/about" },
    { label: "Terms", href: "/terms" },
    { label: "Privacy", href: "/privacy" },
    { label: "Contact", href: "/contact" },
]

function SideLink({ item, active, onClick }) {
    const Icon = item.icon

    return (
        <Link
            href={item.href}
            onClick={onClick}
            aria-label={item.label}
            title={item.label}
            aria-current={active ? "page" : undefined}
            className={`flex items-center justify-center gap-3 rounded-xl px-3 py-3 text-base font-medium transition xl:justify-start ${active
                ? "bg-[#233D4C] text-white dark:bg-white/10"
                : "text-gray-600 hover:bg-black/5 dark:text-gray-300 dark:hover:bg-white/10"
                }`}
        >
            <Icon className="shrink-0 text-xl" />
            <span className="hidden xl:inline">{item.label}</span>
        </Link>
    )
}

function BottomLink({ item, active, onClick, user }) {
    const Icon = item.icon

    return (
        <Link
            href={item.href}
            onClick={onClick}
            aria-label={item.label}
            aria-current={active ? "page" : undefined}
            className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${active ? "text-[#F97316]" : "text-gray-500 dark:text-gray-400"}`}
        >
            {item.key === "profile" && user ? (
                <Avatar src={user.photoURL || ""} alt="" sx={{ width: 26, height: 26 }} />
            ) : (
                <Icon className="text-2xl" />
            )}
            <span>{item.label}</span>
        </Link>
    )
}

export default function AppShell({ children, rail }) {
    const pathname = usePathname()
    const { user, loading, openAuth } = useAuth()

    const showRail = Boolean(rail) && !HIDE_RAIL.some((p) => pathname.startsWith(p))
    const isGuest = !loading && !user
    const onProfile = pathname.startsWith("/profile")

    // guests who tap a signed-in-only item get the sign-in window instead
    const guard = (e, needsAuth) => {
        if (needsAuth && isGuest) {
            e.preventDefault()
            openAuth("signin")
        }
    }

    const wordmark = (
        <span className={`text-xl text-[#233D4C] dark:text-white ${font.className}`}>
            Case<span className="font-bold">Vault</span>
        </span>
    )

    return (
        <div className="min-h-dvh">

            {/* Tablet rail / desktop sidebar */}
            <aside className="fixed inset-y-0 left-0 z-40 hidden w-[72px] flex-col border-r border-gray-200 bg-white px-3 py-5 md:flex xl:w-60 xl:px-4 dark:border-neutral-800 dark:bg-neutral-900">
                <Link href="/" className="flex items-center justify-center gap-2 px-1 xl:justify-start" aria-label="CaseVault home">
                    <Logo size={34} />
                    <span className="hidden xl:inline">{wordmark}</span>
                </Link>

                <nav className="mt-8 flex flex-col gap-1" aria-label="Main">
                    {ITEMS.map((item) => (
                        <SideLink
                            key={item.key}
                            item={item}
                            active={item.match(pathname)}
                            onClick={(e) => guard(e, item.auth)}
                        />
                    ))}
                </nav>

                <Link
                    href="/writecase"
                    onClick={(e) => guard(e, true)}
                    aria-label="Write a case"
                    title="Write a case"
                    className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-[#F97316] py-3 font-semibold text-[#0F172A] transition hover:opacity-90"
                >
                    <LuPencil className="text-xl" />
                    <span className="hidden xl:inline">Write a case</span>
                </Link>

                <div className="mt-auto flex flex-col gap-2">
                    <ThemeToggle className="flex w-full items-center justify-center gap-3 rounded-xl px-3 py-3 text-base font-medium text-gray-600 transition hover:bg-black/5 xl:justify-start dark:text-gray-300 dark:hover:bg-white/10 cursor-pointer" />

                    {loading ? (
                        <div className="h-14" />
                    ) : user ? (
                        <Link
                            href="/profile"
                            aria-label="Your profile"
                            title="Your profile"
                            className={`flex items-center justify-center gap-3 rounded-xl p-2 transition hover:bg-black/5 xl:justify-start dark:hover:bg-white/10 ${onProfile ? "bg-black/5 dark:bg-white/10" : ""}`}
                        >
                            <Avatar src={user.photoURL || ""} alt="" sx={{ width: 36, height: 36 }} />
                            <span className="hidden min-w-0 flex-1 text-left xl:block">
                                <span className="block truncate text-sm font-semibold text-gray-900 dark:text-gray-100">
                                    {user.displayName || "Your profile"}
                                </span>
                                <span className="block truncate text-xs text-gray-500 dark:text-gray-400">
                                    {user.email}
                                </span>
                            </span>
                        </Link>
                    ) : (
                        <>
                            <button
                                type="button"
                                onClick={() => openAuth("signin")}
                                aria-label="Sign in"
                                className="flex items-center justify-center gap-2 rounded-xl border border-gray-300 py-2.5 text-sm font-semibold text-[#233D4C] hover:bg-black/5 dark:border-neutral-600 dark:text-gray-100 dark:hover:bg-white/10 cursor-pointer"
                            >
                                <LuLogIn className="text-xl xl:hidden" />
                                <span className="hidden xl:inline">Sign in</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => openAuth("signup")}
                                className="hidden rounded-xl bg-[#233D4C] py-2.5 text-sm font-semibold text-white hover:opacity-90 xl:block dark:bg-white/10 cursor-pointer"
                            >
                                Sign up
                            </button>
                        </>
                    )}
                </div>
            </aside>

            <div className="md:pl-[72px] xl:pl-60">

                {/* Phone top bar */}
                <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-gray-200 bg-white/95 px-4 backdrop-blur md:hidden dark:border-neutral-800 dark:bg-neutral-900/95">
                    <Link href="/" className="flex items-center gap-2" aria-label="CaseVault home">
                        <Logo size={30} />
                        <span className="hidden min-[400px]:inline">{wordmark}</span>
                    </Link>

                    <div className="flex items-center gap-1">
                        <ThemeToggle className="flex h-10 w-10 items-center justify-center rounded-full text-gray-600 hover:bg-black/5 dark:text-gray-300 dark:hover:bg-white/10 cursor-pointer" />

                        {isGuest && (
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
                                    className="rounded-full bg-[#F97316] px-4 py-2 text-sm font-semibold text-[#0F172A] cursor-pointer"
                                >
                                    Join
                                </button>
                            </>
                        )}
                    </div>
                </header>

                <div className="mx-auto flex w-full max-w-[96rem]">
                    <div className="min-w-0 flex-1 pb-[calc(4.5rem_+_env(safe-area-inset-bottom))] md:pb-0">
                        {children}

                        {/* About / Terms / Privacy / Contact where the right column isn't shown */}
                        <nav
                            aria-label="Site links"
                            className={`flex flex-wrap justify-center gap-x-4 gap-y-1 px-4 pb-6 pt-2 text-xs text-gray-500 dark:text-gray-400 ${showRail ? "2xl:hidden" : ""}`}
                        >
                            {SMALL_LINKS.map((l) => (
                                <Link key={l.href} href={l.href} className="hover:underline">
                                    {l.label}
                                </Link>
                            ))}
                            <span>© {new Date().getFullYear()} CaseVault</span>
                        </nav>
                    </div>

                    {showRail && (
                        <aside className="hidden w-80 shrink-0 2xl:block">
                            <div className="sticky top-0 max-h-dvh overflow-y-auto py-8 pl-2 pr-6">
                                {rail}
                            </div>
                        </aside>
                    )}
                </div>
            </div>

            {/* Phone bottom bar */}
            <nav
                aria-label="Main"
                className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden dark:border-neutral-800 dark:bg-neutral-900/95"
            >
                <div className="grid h-14 grid-cols-4 items-center">
                    <BottomLink item={ITEMS[0]} active={ITEMS[0].match(pathname)} user={user} onClick={(e) => guard(e, ITEMS[0].auth)} />
                    <BottomLink item={ITEMS[1]} active={ITEMS[1].match(pathname)} user={user} onClick={(e) => guard(e, ITEMS[1].auth)} />

                    <Link
                        href="/writecase"
                        onClick={(e) => guard(e, true)}
                        aria-label="Write a case"
                        className="flex h-full items-center justify-center"
                    >
                        <span className="flex h-9 w-12 items-center justify-center rounded-xl bg-[#F97316] text-[#0F172A]">
                            <LuPlus className="text-2xl" />
                        </span>
                    </Link>

                    <BottomLink item={ITEMS[2]} active={ITEMS[2].match(pathname)} user={user} onClick={(e) => guard(e, ITEMS[2].auth)} />
                </div>
            </nav>
        </div>
    )
}