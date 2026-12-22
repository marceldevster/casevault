"use client"
import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/context/AuthContext"

// signed-in people skip the sales pitch
export function HomeRedirect() {
    const { user, loading } = useAuth()
    const router = useRouter()

    useEffect(() => {
        if (!loading && user) router.replace("/explore")
    }, [loading, user, router])

    return null
}

export function AuthButton({ children, className = "", mode = "signup" }) {
    const { openAuth } = useAuth()

    return (
        <button type="button" onClick={() => openAuth(mode)} className={className}>
            {children}
        </button>
    )
}