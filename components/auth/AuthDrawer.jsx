"use client"
import { useState } from "react"
import Drawer from "@mui/material/Drawer"
import { Denk_One } from "next/font/google"
import { FcGoogle } from "react-icons/fc"
import { LuEye, LuEyeOff, LuX } from "react-icons/lu"
import {
    signInWithEmailAndPassword,
    signInWithCustomToken,
    signInWithPopup,
    createUserWithEmailAndPassword,
    updateProfile,
    deleteUser, sendPasswordResetEmail,
} from "firebase/auth"
import {
    doc, getDoc, setDoc, runTransaction, serverTimestamp,
} from "firebase/firestore"
import { auth, db, googleProvider } from "@/config/firebase"
import { useAuth } from "@/context/AuthContext"
import Dialog from "@mui/material/Dialog"
import useMediaQuery from "@mui/material/useMediaQuery"
import { defaultAvatar } from "@/lib/avatar"
import Link from "next/link"

const font = Denk_One({ subsets: ["latin"], weight: ["400"] })

const USERNAME_RE = /^[a-z0-9_]{3,20}$/
const USERNAME_HELP = "Username must be 3 to 20 characters: letters, numbers or underscore."

const inputClass =
    "w-full rounded-md border border-gray-400 bg-transparent px-3 py-2.5 text-base sm:text-sm text-[#f5f5f5] placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#55fff6]"
const labelClass = "block text-sm text-[#f5f5f5] mb-1 mt-4 font-semibold"
const submitClass =
    "w-full mt-5 rounded-md py-2.5 text-sm font-medium bg-[#F97316] text-[#f5f5f5] transition hover:opacity-70 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"

const fail = (code) => Object.assign(new Error(code), { code })

const getErrorMessage = (code) => {
    switch (code) {
        case "auth/invalid-credential":
        case "auth/wrong-password":
        case "auth/user-not-found":
            return "Invalid username/email or password."
        case "auth/invalid-email":
            return "Please enter a valid email address."
        case "auth/email-already-in-use":
            return "That email is already registered. Try signing in."
        case "auth/weak-password":
            return "Password must be at least 6 characters."
        case "auth/too-many-requests":
            return "Too many attempts. Please wait a moment and try again."
        case "auth/network-request-failed":
            return "Network error. Check your connection and try again."
        case "auth/popup-blocked":
            return "Your browser blocked the Google window. Allow pop-ups and try again."
        case "auth/account-exists-with-different-credential":
            return "An account with this email already exists. Sign in with your password instead."
        case "auth/unauthorized-domain":
        case "auth/operation-not-allowed":
            return "Google sign-in isn't available right now. Please sign in another way or try again later."
        case "app/username-taken":
            return "That username is already taken."
        case "app/server-error":
            return "Server problem. Please try again in a moment."
        default:
            return "Something went wrong. Please try again."
    }
}

// After any sign-in: close the drawer, or ask for a username if the profile has none
function useFinishAuth() {
    const { openAuth, closeAuth } = useAuth()

    return async (user) => {
        try {
            const snap = await getDoc(doc(db, "users", user.uid))
            if (snap.exists() && snap.data().username) return closeAuth()
            openAuth("username")
        } catch (e) {
            console.error(e)
            closeAuth()
        }
    }
}

function PasswordInput({ id, value, onChange, autoComplete, placeholder }) {
    const [show, setShow] = useState(false)

    return (
        <div className="relative">
            <input
                id={id}
                type={show ? "text" : "password"}
                autoComplete={autoComplete}
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                className={`${inputClass} pr-11`}
            />
            <button
                type="button"
                aria-label={show ? "Hide password" : "Show password"}
                onClick={() => setShow((s) => !s)}
                className="absolute inset-y-0 right-0 px-3 text-gray-300 cursor-pointer"
            >
                {show ? <LuEyeOff /> : <LuEye />}
            </button>
        </div>
    )
}

// "or" divider + Google button, shared by the sign-in and sign-up forms
function SocialSection({ loading, setLoading, setError }) {
    const finishAuth = useFinishAuth()

    const handleGoogle = async () => {
        setError("")

        try {
            setLoading(true)

            const { user } = await signInWithPopup(auth, googleProvider)
            const ref = doc(db, "users", user.uid)
            const snap = await getDoc(ref)

            if (snap.exists()) {
                // returning user: never overwrite createdAt, username or name
                await setDoc(ref, { lastLoginAt: serverTimestamp() }, { merge: true })
            } else {
                await setDoc(ref, {
                    uid: user.uid,
                    email: user.email,
                    displayName: user.displayName || "",
                    photoURL: user.photoURL || "",
                    createdAt: serverTimestamp(),
                    lastLoginAt: serverTimestamp(),
                })
            }

            await finishAuth(user)
        } catch (err) {
            if (
                err.code === "auth/popup-closed-by-user" ||
                err.code === "auth/cancelled-popup-request"
            ) return

            console.error("Google sign-in failed:", err.code, err.message)
            setError(getErrorMessage(err.code))
        } finally {
            setLoading(false)
        }
    }

    return (
        <>
            <div className="flex items-center my-6">
                <div className="grow border-t border-gray-600"></div>
                <span className="mx-3 text-sm text-[#f5f5f5]">or</span>
                <div className="grow border-t border-gray-600"></div>
            </div>

            <button
                type="button"
                onClick={handleGoogle}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-full bg-[#f5f5f5] py-2.5 text-sm font-semibold transition hover:opacity-70 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
                <FcGoogle className="text-xl" />
                <span className="text-[#233D4C]">Continue with Google</span>
            </button>
        </>
    )
}

function SignInForm() {
    const { refreshUser, openAuth } = useAuth()
    const finishAuth = useFinishAuth()
    const [identifier, setIdentifier] = useState("")
    const [password, setPassword] = useState("")
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError("")

        const id = identifier.trim()
        if (!id || !password) {
            return setError("Enter your username or email, and your password.")
        }

        try {
            setLoading(true)

            let cred
            if (id.includes("@")) {
                // email: sign in directly, the email never leaves the browser
                cred = await signInWithEmailAndPassword(auth, id, password)
            } else {
                // username: the server checks the password and returns a token
                const res = await fetch("/api/login", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ identifier: id, password }),
                })
                const data = await res.json().catch(() => ({}))

                if (!res.ok) {
                    throw fail(
                        data.error === "too-many-requests" ? "auth/too-many-requests"
                            : data.error === "server-error" ? "app/server-error"
                                : "auth/invalid-credential"
                    )
                }

                cred = await signInWithCustomToken(auth, data.token)
            }

            const user = cred.user

            // accounts made before default avatars existed get one now
            let photoPatch = {}
            if (!user.photoURL) {
                const photoURL = defaultAvatar(user.displayName || user.email?.split("@")[0] || "user")
                try {
                    await updateProfile(user, { photoURL })
                    photoPatch = { photoURL }
                    await refreshUser()
                } catch (e) {
                    console.error("Default avatar not set:", e)
                }
            }

            // only these fields; never overwrite username or displayName here
            await setDoc(
                doc(db, "users", user.uid),
                {
                    uid: user.uid,
                    ...(user.email ? { email: user.email } : {}),
                    lastLoginAt: serverTimestamp(),
                },
                { merge: true }
            )

            await finishAuth(user)
        } catch (err) {
            console.error(err)
            setError(getErrorMessage(err.code))
        } finally {
            setLoading(false)
        }
    }

    return (
        <>
            <form onSubmit={handleSubmit} noValidate>
                <label htmlFor="identifier" className={labelClass}>
                    Username or email
                </label>
                <input
                    id="identifier"
                    type="text"
                    autoComplete="username"
                    autoCapitalize="none"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="username or you@email.com"
                    className={inputClass}
                />
                <label htmlFor="signin-password" className={labelClass}>
                    Password
                </label>
                <PasswordInput
                    id="signin-password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                />
                <div className="mt-1 text-right">
                    <button
                        type="button"
                        onClick={() => openAuth("reset")}
                        className="text-sm text-[#F97316] hover:underline cursor-pointer"
                    >
                        Forgot password?
                    </button>
                </div>

                {error && (
                    <p role="alert" className="mt-4 text-sm text-red-300">
                        {error}
                    </p>
                )}

                <button type="submit" disabled={loading} className={submitClass}>
                    {loading ? "Signing in..." : "Sign in"}
                </button>
            </form>

            <SocialSection loading={loading} setLoading={setLoading} setError={setError} />
        </>
    )
}

function SignUpForm() {
    const { closeAuth, refreshUser } = useAuth()
    const [username, setUsername] = useState("")
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError("")

        const name = username.trim().toLowerCase()
        const mail = email.trim()

        if (!USERNAME_RE.test(name)) return setError(USERNAME_HELP)
        if (!mail) return setError("Enter your email address.")
        if (password.length < 6) return setError("Password must be at least 6 characters.")

        let created = null

        try {
            setLoading(true)

            // friendly early check (the transaction below is the real guarantee)
            const existing = await getDoc(doc(db, "usernames", name))
            if (existing.exists()) throw fail("app/username-taken")

            const cred = await createUserWithEmailAndPassword(auth, mail, password)
            created = cred.user

            // claim the username and create the profile together
            await runTransaction(db, async (tx) => {
                const nameRef = doc(db, "usernames", name)
                if ((await tx.get(nameRef)).exists()) throw fail("app/username-taken")

                tx.set(nameRef, { uid: created.uid })
                tx.set(
                    doc(db, "users", created.uid),
                    {
                        uid: created.uid,
                        email: created.email,
                        username: name,
                        displayName: name,
                        photoURL: defaultAvatar(name),
                        createdAt: serverTimestamp(),
                        lastLoginAt: serverTimestamp(),
                    },
                    { merge: true }
                )
            })

            created = null // the account is complete from here on

            try {
                await updateProfile(auth.currentUser, { displayName: name, photoURL: defaultAvatar(name) })
                await refreshUser()
            } catch (e) {
                console.error("Profile name not set:", e)
            }

            closeAuth()
        } catch (err) {
            console.error(err)

            // undo the half-made account so the email isn't stuck
            if (created) {
                try { await deleteUser(created) } catch { }
            }

            setError(getErrorMessage(err.code))
        } finally {
            setLoading(false)
        }
    }

    return (
        <>
            <form onSubmit={handleSubmit} noValidate>
                <label htmlFor="signup-username" className={labelClass}>
                    Username
                </label>
                <input
                    id="signup-username"
                    type="text"
                    autoComplete="username"
                    autoCapitalize="none"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. marcel_01"
                    maxLength={20}
                    className={inputClass}
                />
                <p className="mt-1 text-xs text-gray-300">
                    3 to 20 characters. Letters, numbers and underscore.
                </p>

                <label htmlFor="signup-email" className={labelClass}>
                    Email address
                </label>
                <input
                    id="signup-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@email.com"
                    className={inputClass}
                />

                <label htmlFor="signup-password" className={labelClass}>
                    Password
                </label>
                <PasswordInput
                    id="signup-password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                />

                {error && (
                    <p role="alert" className="mt-4 text-sm text-red-300">
                        {error}
                    </p>
                )}

                <button type="submit" disabled={loading} className={submitClass}>
                    {loading ? "Creating account..." : "Create account"}
                </button>
            </form>

            <SocialSection loading={loading} setLoading={setLoading} setError={setError} />
        </>
    )
}

// Shown after a Google sign-in (or an old email account) that has no username yet
function UsernameForm() {
    const { closeAuth, refreshUser } = useAuth()
    const [username, setUsername] = useState("")
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError("")

        const name = username.trim().toLowerCase()
        const current = auth.currentUser

        if (!current) return setError("Please sign in again.")
        if (!USERNAME_RE.test(name)) return setError(USERNAME_HELP)

        try {
            setLoading(true)

            await runTransaction(db, async (tx) => {
                const nameRef = doc(db, "usernames", name)
                if ((await tx.get(nameRef)).exists()) throw fail("app/username-taken")

                tx.set(nameRef, { uid: current.uid })
                tx.set(
                    doc(db, "users", current.uid),
                    {
                        uid: current.uid,
                        username: name,
                        displayName: name,
                    },
                    { merge: true }
                )
            })

            try {
                await updateProfile(current, { displayName: name })
                await refreshUser()
            } catch (e) {
                console.error("Profile name not set:", e)
            }

            closeAuth()
        } catch (err) {
            console.error(err)
            setError(getErrorMessage(err.code))
        } finally {
            setLoading(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} noValidate>
            <label htmlFor="pick-username" className={labelClass}>
                Username
            </label>
            <input
                id="pick-username"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. marcel_01"
                maxLength={20}
                className={inputClass}
            />
            <p className="mt-1 text-xs text-gray-300">
                3 to 20 characters. Letters, numbers and underscore. You can use it to sign in.
            </p>

            {error && (
                <p role="alert" className="mt-4 text-sm text-red-300">
                    {error}
                </p>
            )}

            <button type="submit" disabled={loading} className={submitClass}>
                {loading ? "Saving..." : "Save username"}
            </button>

            <button
                type="button"
                onClick={closeAuth}
                className="w-full mt-3 text-sm text-gray-300 hover:text-white cursor-pointer"
            >
                Skip for now
            </button>
        </form>
    )
}

function ResetForm() {
    const { openAuth } = useAuth()
    const [email, setEmail] = useState("")
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")
    const [sent, setSent] = useState(false)

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError("")

        const mail = email.trim()
        if (!mail.includes("@")) {
            return setError("Enter the email address of your account.")
        }

        try {
            setLoading(true)
            await sendPasswordResetEmail(auth, mail, { url: window.location.origin })
            setSent(true)
        } catch (err) {
            console.error(err)
            // never reveal whether an account exists for this email
            if (err.code === "auth/user-not-found") setSent(true)
            else setError(getErrorMessage(err.code))
        } finally {
            setLoading(false)
        }
    }

    if (sent) {
        return (
            <div className="mt-6 text-center">
                <p className="text-sm text-gray-200">
                    If an account exists for{" "}
                    <span className="font-semibold">{email.trim()}</span>, we've sent a
                    link to reset the password. Check your spam folder if you don't see it.
                </p>
                <button type="button" onClick={() => openAuth("signin")} className={submitClass}>
                    Back to sign in
                </button>
            </div>
        )
    }

    return (
        <form onSubmit={handleSubmit} noValidate>
            <label htmlFor="reset-email" className={labelClass}>
                Email address
            </label>
            <input
                id="reset-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
                className={inputClass}
            />

            {error && (
                <p role="alert" className="mt-4 text-sm text-red-300">
                    {error}
                </p>
            )}

            <button type="submit" disabled={loading} className={submitClass}>
                {loading ? "Sending..." : "Send reset link"}
            </button>

            <button
                type="button"
                onClick={() => openAuth("signin")}
                className="w-full mt-3 text-sm text-gray-300 hover:text-white cursor-pointer"
            >
                Back to sign in
            </button>
        </form>
    )
}

function AuthContent() {
    const { authMode, openAuth, closeAuth } = useAuth()

    const subtitle =
        authMode === "signup" ? "Create your account"
            : authMode === "username" ? "One last step: pick a username" : authMode === "reset" ? "Reset your password"
                : "Sign in to your account"

    return (
        <div className="relative px-5 sm:px-8 pt-3 md:pt-8 pb-8 text-[#f5f5f5]">

            {/* grab handle: phones only */}
            <div className="w-10 h-1 bg-gray-500 rounded-full mx-auto mb-4 md:hidden" />

            <button
                type="button"
                aria-label="Close"
                onClick={closeAuth}
                className="absolute top-4 right-4 p-2 rounded-full text-gray-300 hover:bg-white/10 cursor-pointer"
            >
                <LuX className="text-xl" />
            </button>

            <h1 className={`text-2xl sm:text-3xl font-semibold text-center ${font.className} antialiased`}>
                Case<span className="font-bold">Vault</span>
            </h1>
            <p className="text-sm text-center mt-1 text-gray-200">{subtitle}</p>

            {/* Sign in / Sign up switch (hidden on the username step) */}
            {authMode !== "username" && authMode !== "reset" && (
                <div className="mt-5 grid grid-cols-2 rounded-full bg-black/20 p-1 text-sm font-semibold">
                    {[
                        { key: "signin", label: "Sign in" },
                        { key: "signup", label: "Sign up" },
                    ].map((t) => (
                        <button
                            key={t.key}
                            type="button"
                            onClick={() => openAuth(t.key)}
                            className={`rounded-full py-2 transition cursor-pointer ${authMode === t.key
                                ? "bg-[#F97316] text-[#f5f5f5]"
                                : "text-[#f5f5f5]/70 hover:text-white"
                                }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
            )}

            {(authMode === "signin" || authMode === "signup") && (
                <p className="mt-5 text-center text-xs text-gray-300">
                    By continuing, you agree to our{" "}
                    <Link href="/terms" onClick={closeAuth} className="underline">Terms</Link>{" "}
                    and{" "}
                    <Link href="/privacy" onClick={closeAuth} className="underline">Privacy Policy</Link>.
                </p>
            )}
        </div>
    )
}

export default function AuthDrawer() {
    const { authOpen, closeAuth } = useAuth()
    const isDesktop = useMediaQuery("(min-width:768px)", { noSsr: true })

    // Desktop and tablet: a centered window over a dimmed page
    if (isDesktop) {
        return (
            <Dialog
                open={authOpen}
                onClose={closeAuth}
                fullWidth
                maxWidth="xs"
                slotProps={{
                    paper: {
                        sx: {
                            borderRadius: "16px",
                            bgcolor: "#233D4C",
                            backgroundImage: "none",
                            m: 2,
                        },
                    },
                }}
            >
                <AuthContent />
            </Dialog>
        )
    }

    // Phones: slides up from the bottom
    return (
        <Drawer
            anchor="bottom"
            open={authOpen}
            onClose={closeAuth}
            slotProps={{
                paper: {
                    sx: {
                        borderTopLeftRadius: 24,
                        borderTopRightRadius: 24,
                        maxHeight: "92dvh",
                        width: "100%",
                        maxWidth: 480,
                        mx: "auto",
                        overflowY: "auto",
                        bgcolor: "#233D4C",
                        backgroundImage: "none",
                    },
                },
            }}
        >
            <AuthContent />
        </Drawer>
    )
}