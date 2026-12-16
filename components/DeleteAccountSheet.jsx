"use client"
import { useState } from "react"
import Dialog from "@mui/material/Dialog"
import Drawer from "@mui/material/Drawer"
import useMediaQuery from "@mui/material/useMediaQuery"
import { LuX } from "react-icons/lu"
import {
    EmailAuthProvider,
    reauthenticateWithCredential,
    reauthenticateWithPopup,
    signOut,
} from "firebase/auth"
import { auth, googleProvider } from "@/config/firebase"
import { useAuth } from "@/context/AuthContext"

function DeleteForm({ onClose }) {
    const { user } = useAuth()
    const [password, setPassword] = useState("")
    const [confirm, setConfirm] = useState("")
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")

    const hasPassword = Boolean(
        auth.currentUser?.providerData?.some((p) => p.providerId === "password")
    )

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError("")

        const current = auth.currentUser
        if (!current) return setError("Please sign in again.")
        if (confirm.trim() !== "DELETE") return setError("Type DELETE to confirm.")
        if (hasPassword && !password) return setError("Enter your password to confirm.")

        try {
            setLoading(true)

            // 1. prove it's really them
            if (hasPassword) {
                await reauthenticateWithCredential(
                    current,
                    EmailAuthProvider.credential(current.email, password)
                )
            } else {
                await reauthenticateWithPopup(current, googleProvider)
            }

            // 2. ask the server to delete everything
            const token = await current.getIdToken(true)
            const res = await fetch("/api/account", {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}` },
            })
            const data = await res.json().catch(() => ({}))

            if (!res.ok) {
                throw Object.assign(new Error(data.error || "failed"), { code: `app/${data.error}` })
            }

            // 3. leave
            try { localStorage.removeItem(`casevault-case-draft-${current.uid}`) } catch (e) { }
            await signOut(auth).catch(() => { })
            window.location.assign("/")
        } catch (err) {
            if (
                err.code === "auth/popup-closed-by-user" ||
                err.code === "auth/cancelled-popup-request"
            ) {
                return
            }

            console.error(err)
            setError(
                err.code === "auth/wrong-password" || err.code === "auth/invalid-credential"
                    ? "That password isn't right."
                    : err.code === "auth/too-many-requests"
                        ? "Too many attempts. Please wait a moment and try again."
                        : err.code === "app/recent-login"
                            ? "For your safety, please sign out, sign back in, and try again."
                            : "We couldn't delete your account. Please try again."
            )
        } finally {
            setLoading(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} noValidate>
            <p className="mt-4 text-sm text-gray-200">
                This permanently deletes your account and everything linked to it:
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-300">
                <li>your cases, with all their comments and likes</li>
                <li>your comments and likes on other cases</li>
                <li>your saved cases, profile and username</li>
            </ul>
            <p className="mt-3 text-sm text-gray-300">
                This can't be undone. Photos you uploaded can take longer to disappear from our image storage.
            </p>

            {hasPassword && (
                <>
                    <label htmlFor="delete-password" className="block text-sm font-semibold mt-5 mb-1">
                        Your password
                    </label>
                    <input
                        id="delete-password"
                        type="password"
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full rounded-md border border-gray-400 bg-transparent px-3 py-2.5 text-base text-[#f5f5f5] focus:outline-none focus:ring-1 focus:ring-[#55fff6]"
                    />
                </>
            )}

            <label htmlFor="delete-confirm" className="block text-sm font-semibold mt-4 mb-1">
                Type <span className="text-red-300">DELETE</span> to confirm
            </label>
            <input
                id="delete-confirm"
                type="text"
                autoComplete="off"
                autoCapitalize="characters"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="w-full rounded-md border border-gray-400 bg-transparent px-3 py-2.5 text-base text-[#f5f5f5] focus:outline-none focus:ring-1 focus:ring-[#55fff6]"
            />

            {!hasPassword && (
                <p className="mt-3 text-xs text-gray-300">
                    You'll be asked to sign in with Google again.
                </p>
            )}

            {error && (
                <p role="alert" className="mt-4 text-sm text-red-300">{error}</p>
            )}

            <button
                type="submit"
                disabled={loading}
                className="mt-6 w-full rounded-md bg-red-600 py-2.5 text-sm font-semibold text-white transition hover:bg-red-500 disabled:opacity-50 cursor-pointer"
            >
                {loading ? "Deleting..." : "Delete my account"}
            </button>

            <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="mt-3 w-full text-sm text-gray-300 hover:text-white disabled:opacity-50 cursor-pointer"
            >
                Cancel
            </button>
        </form>
    )
}

export default function DeleteAccountSheet({ open, onClose }) {
    const isDesktop = useMediaQuery("(min-width:768px)", { noSsr: true })

    const content = (
        <div className="relative px-5 sm:px-8 pt-3 md:pt-8 pb-8 text-[#f5f5f5]">
            <div className="w-10 h-1 bg-gray-500 rounded-full mx-auto mb-4 md:hidden" />

            <button
                type="button"
                aria-label="Close"
                onClick={onClose}
                className="absolute top-4 right-4 p-2 rounded-full text-gray-300 hover:bg-white/10 cursor-pointer"
            >
                <LuX className="text-xl" />
            </button>

            <h2 className="text-xl font-semibold text-center">Delete account</h2>

            {open && <DeleteForm onClose={onClose} />}
        </div>
    )

    if (isDesktop) {
        return (
            <Dialog
                open={open}
                onClose={onClose}
                fullWidth
                maxWidth="xs"
                slotProps={{
                    paper: {
                        sx: { borderRadius: "16px", bgcolor: "#233D4C", backgroundImage: "none", m: 2 },
                    },
                }}
            >
                {content}
            </Dialog>
        )
    }

    return (
        <Drawer
            anchor="bottom"
            open={open}
            onClose={onClose}
            slotProps={{
                paper: {
                    sx: {
                        borderTopLeftRadius: 24,
                        borderTopRightRadius: 24,
                        maxHeight: "92dvh",
                        width: "100%",
                        maxWidth: 560,
                        mx: "auto",
                        overflowY: "auto",
                        bgcolor: "#233D4C",
                        backgroundImage: "none",
                    },
                },
            }}
        >
            {content}
        </Drawer>
    )
}