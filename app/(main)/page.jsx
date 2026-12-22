import Link from "next/link"
import { LuBriefcase, LuCpu, LuScale, LuUsers, LuUser, LuPencil, LuShare2, LuLightbulb } from "react-icons/lu"
import { getLatestCases, getPopularCases, getCounts } from "@/lib/homeData"
import CasePreviewCard from "@/components/home/CasePreviewCard"
import { HomeRedirect, AuthButton } from "@/components/home/HomeClient"

export const revalidate = 600

const CATEGORIES = [
    { label: "Business", icon: LuBriefcase },
    { label: "Technology", icon: LuCpu },
    { label: "Law", icon: LuScale },
    { label: "Social", icon: LuUsers },
    { label: "Personal", icon: LuUser },
]

const STEPS = [
    { icon: LuPencil, title: "Write", text: "Tell the story of a situation you lived or studied: what happened, and what you learned." },
    { icon: LuShare2, title: "Share", text: "Post it publicly, or anonymously. Add photos if they help." },
    { icon: LuLightbulb, title: "Learn", text: "Readers like, save and discuss it, and everyone leaves a little wiser." },
]

const STACK_POSITIONS = ["right-0 top-2 rotate-3", "right-32 top-32 -rotate-3"]

export default async function HomePage() {
    const [latest, popular, counts] = await Promise.all([
        getLatestCases(),
        getPopularCases(),
        getCounts(),
    ])

    const stack = popular.slice(0, 2)
    const showCounts = counts.cases >= 10 // numbers only once they're worth showing

    return (
        <>
            <HomeRedirect />

            {/* Hero */}
            <section className="mx-auto w-full max-w-7xl px-4 pt-4 md:px-8 md:pt-6">
                <div className="relative overflow-hidden rounded-3xl bg-[#233D4C] px-6 py-12 text-[#f5f5f5] md:px-12 md:py-16 lg:py-20 w-full">
                    <svg
                        viewBox="0 0 64 64"
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-20 -top-24 h-104 w-104 opacity-[0.12]"
                    >
                        <circle cx="32" cy="32" r="17" fill="none" stroke="#F97316" strokeWidth="7" strokeLinecap="round" strokeDasharray="80 100" transform="rotate(45 32 32)" />
                        <circle cx="32" cy="32" r="3.5" fill="#55fff6" />
                    </svg>

                    <div className="relative grid items-center gap-10 lg:grid-cols-2">
                        <div>
                            <p className="text-sm font-semibold tracking-wide text-[#55fff6]">
                                Where real cases are shared
                            </p>
                            <h1 className="mt-4 text-4xl font-bold leading-tight md:text-5xl lg:text-6xl">
                                Learn from <span className="italic text-[#F97316]">real</span> situations.
                            </h1>
                            <p className="mt-5 max-w-lg text-lg text-gray-300">
                                Write, share and discover real-world cases, the good, the bad and the
                                instructive, from the people who lived them.
                            </p>

                            <div className="mt-8 flex flex-wrap gap-3">
                                <AuthButton className="rounded-full bg-white px-6 py-3 font-semibold text-[#233D4C] transition hover:opacity-90 cursor-pointer">
                                    Join CaseVault
                                </AuthButton>
                                <Link
                                    href="/explore"
                                    className="rounded-full border border-white/40 px-6 py-3 font-semibold text-white transition hover:bg-white/10"
                                >
                                    Explore cases
                                </Link>
                            </div>

                            {showCounts && (
                                <div className="mt-8 flex flex-wrap gap-x-10 gap-y-3">
                                    <p>
                                        <span className="text-2xl font-bold">{counts.cases.toLocaleString()}</span>{" "}
                                        <span className="text-sm text-gray-300">cases shared</span>
                                    </p>
                                    <p>
                                        <span className="text-2xl font-bold">{counts.members.toLocaleString()}</span>{" "}
                                        <span className="text-sm text-gray-300">members</span>
                                    </p>
                                </div>
                            )}
                        </div>

                        {stack.length > 0 && (
                            <div className="relative hidden h-80 lg:block" aria-hidden="true">
                                {stack.map((c, i) => (
                                    <div
                                        key={c.id}
                                        className={`absolute w-72 rounded-2xl bg-white p-4 text-gray-900 shadow-2xl ${STACK_POSITIONS[i]}`}
                                    >
                                        <p className="text-xs font-semibold capitalize text-[#c2570c]">{c.category}</p>
                                        <p className="mt-1 line-clamp-2 font-bold capitalize text-[#233D4C]">{c.title}</p>
                                        <p className="mt-2 line-clamp-3 text-sm text-gray-600">{c.description}</p>
                                        <p className="mt-3 text-xs text-gray-500">{c.likesCount} likes</p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {/* Categories */}
            <section className="mx-auto mt-6 w-full max-w-7xl px-4 md:px-8">
                <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none]">
                    {CATEGORIES.map(({ label, icon: Icon }) => (
                        <Link
                            key={label}
                            href={`/explore?q=${label}`}
                            className="flex shrink-0 items-center gap-2 rounded-full border border-gray-300 px-5 py-2.5 text-sm font-medium text-[#233D4C] transition hover:border-[#F97316] hover:text-[#F97316] dark:border-neutral-600 dark:text-gray-200"
                        >
                            <Icon className="text-lg" />
                            {label}
                        </Link>
                    ))}
                </div>
            </section>

            {/* Fresh cases */}
            {latest.length > 0 && (
                <section className="mx-auto mt-12 w-full max-w-7xl px-4 md:px-8">
                    <div className="flex items-end justify-between">
                        <h2 className="text-2xl font-bold text-[#233D4C] dark:text-white">Fresh cases</h2>
                        <Link href="/explore" className="text-sm font-semibold text-[#F97316] hover:underline">
                            See all
                        </Link>
                    </div>

                    <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {latest.map((c) => (
                            <CasePreviewCard key={c.id} c={c} />
                        ))}
                    </div>
                </section>
            )}

            {/* How it works */}
            <section className="mx-auto mt-16 w-full max-w-7xl px-4 md:px-8">
                <h2 className="text-2xl font-bold text-[#233D4C] dark:text-white">How it works</h2>

                <div className="mt-6 grid gap-4 md:grid-cols-3">
                    {STEPS.map((s, i) => (
                        <div
                            key={s.title}
                            className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-black/5 dark:bg-neutral-900 dark:ring-white/10"
                        >
                            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F97316]/15 text-xl text-[#F97316]">
                                <s.icon />
                            </div>
                            <h3 className="mt-4 text-lg font-semibold text-[#233D4C] dark:text-white">
                                {i + 1}. {s.title}
                            </h3>
                            <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300">{s.text}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Closing call to action */}
            <section className="mx-auto mb-16 mt-16 w-full max-w-7xl px-4 md:px-8">
                <div className="rounded-3xl bg-[#F97316] px-6 py-12 text-center text-[#0F172A] md:py-16">
                    <h2 className="text-3xl font-bold md:text-4xl">Have a story worth learning from?</h2>
                    <p className="mx-auto mt-3 max-w-lg">
                        It takes a few minutes to write, and it's free. Post it anonymously if you prefer.
                    </p>
                    <AuthButton className="mt-6 rounded-full bg-[#233D4C] px-7 py-3 font-semibold text-white transition hover:opacity-90 cursor-pointer">
                        Start writing
                    </AuthButton>
                </div>
            </section>
        </>
    )
}