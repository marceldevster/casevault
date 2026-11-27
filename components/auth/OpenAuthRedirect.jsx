"use client"
import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/context/AuthContext"

export default function OpenAuthRedirect({ mode = "signin" }) {
    const { openAuth } = useAuth()
    const router = useRouter()

    useEffect(() => {
        router.replace("/")
        openAuth(mode)
    }, [mode, openAuth, router])

    return null
}