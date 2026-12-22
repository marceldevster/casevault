"use client"
import { useEffect, useState } from "react"
import { useTheme } from "next-themes"
import { LuSun, LuMoon, LuMonitor } from "react-icons/lu"

const ORDER = ["light", "dark", "system"]

const META = {
    light: { Icon: LuSun, label: "Light" },
    dark: { Icon: LuMoon, label: "Dark" },
    system: { Icon: LuMonitor, label: "System" },
}

export default function ThemeToggle({ className = "" }) {
    const { theme, setTheme } = useTheme()
    const [mounted, setMounted] = useState(false)

    useEffect(() => setMounted(true), [])

    // until the browser knows the saved theme, keep an invisible box of the same size
    if (!mounted) {
        return (
            <span className={`${className} invisible`} aria-hidden="true">
                <LuSun className="text-xl" />
            </span>
        )
    }

    const current = META[theme] ? theme : "system"
    const next = ORDER[(ORDER.indexOf(current) + 1) % ORDER.length]
    const { Icon, label } = META[current]

    return (
        <button
            type="button"
            onClick={() => setTheme(next)}
            aria-label={`Theme: ${label}. Switch to ${META[next].label}`}
            title={`Theme: ${label} (tap for ${META[next].label})`}
            className={className}
        >
            <Icon className="shrink-0 text-xl" />
            <span className="hidden xl:inline">Theme: {label}</span>
        </button>
    )
}