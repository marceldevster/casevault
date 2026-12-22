"use client"
import { useState } from "react"
import Link from "next/link"
import Dialog from "@mui/material/Dialog"
import Drawer from "@mui/material/Drawer"
import useMediaQuery from "@mui/material/useMediaQuery"
import { FcGoogle } from "react-icons/fc"
import { LuEye, LuEyeOff, LuX, LuUser } from "react-icons/lu"
import {
    signInWithEmailAndPassword,
    signInWithCustomToken,
    signInWithPopup,
    createUserWithEmailAndPassword,
    updateProfile,
    deleteUser,
    sendPasswordResetEmail,
} from "firebase/auth"
import {
    doc, getDoc, setDoc, runTransaction, serverTimestamp,
} from "firebase/firestore"
import { auth, db, googleProvider } from "@/config/firebase"
import { defaultAvatar } from "@/lib/avatar"
import { useAuth } from "@/context/AuthContext"

const USERNAME_RE = /^[a-z0-9_]{3,20}$/
const USERNAME_HELP = "Username must be 3 to 20 characters: letters, numbers or underscore."

const inputClass =
    "w-full rounded-xl border border-white/20 bg-black/25 px-4 py-3.5 text-base text-[#f5f5f5] placeholder-gray-400 focus:border-[#55fff6] focus:outline-none focus:ring-0.5 focus:ring-[#55fff6]"
const labelClass = "block text-sm font-semibold text-gray-300 mb-1.5 mt-5"
const submitClass =
    "w-full mt-6 rounded-xl bg-[#F97316] py-3.5 text-base font-semibold text-[#0F172A] transition hover:opacity-80 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"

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
        case "auth/unauthorized-continue-uri":
            return "This isn't available right now. Please try again later."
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

function Label({ htmlFor, required, children }) {
    return (
        <label htmlFor={htmlFor} className={labelClass}>
            {children}
            {required && <span className="text-red-400"> *</span>}
        </label>
    )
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
                className={`${inputClass} pr-12`}
            />
            <button
                type="button"
                aria-label={show ? "Hide password" : "Show password"}
                onClick={() => setShow((s) => !s)}
                className="absolute inset-y-0 right-0 px-4 text-gray-300 cursor-pointer"
            >
                {show ? <LuEyeOff /> : <LuEye />}
            </button>
        </div>
    )
}

// "Or" divider + Google button, shared by the sign-in and sign-up forms
function SocialSection({ loading, setLoading, setError }) {
    const finishAuth = useFinishAuth()
    const { closeAuth } = useAuth()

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
            <div className="flex items-center">
                <div className="grow border-t border-white/15" />
                <span className="mx-3 text-sm text-gray-300">Or</span>
                <div className="grow border-t border-white/15" />
            </div>

            <button
                type="button"
                onClick={handleGoogle}
                disabled={loading}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#f5f5f5] py-3.5 text-base font-semibold text-[#233D4C] transition hover:opacity-80 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
                <FcGoogle className="text-xl" />
                Continue with Google
            </button>

            <p className="mt-3 text-center text-xs text-gray-400">
                By continuing, you agree to our{" "}
                <Link href="/terms" onClick={closeAuth} className="underline">Terms of Use</Link>{" "}
                and{" "}
                <Link href="/privacy" onClick={closeAuth} className="underline">Privacy Policy</Link>.
            </p>
        </>
    )
}

function SignInForm() {
    const finishAuth = useFinishAuth()
    const { refreshUser, openAuth } = useAuth()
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
                    ...photoPatch,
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
        <div className="flex flex-1 flex-col">
            <form onSubmit={handleSubmit} noValidate>
                <Label htmlFor="identifier" required>Email or Username</Label>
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

                <Label htmlFor="signin-password" required>Password</Label>
                <PasswordInput
                    id="signin-password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                />

                <div className="mt-3">
                    <button
                        type="button"
                        onClick={() => openAuth("reset")}
                        className="text-sm font-medium text-white hover:underline cursor-pointer"
                    >
                        Forgot Password?
                    </button>
                </div>

                {error && (
                    <p role="alert" className="mt-4 text-sm text-red-300">
                        {error}
                    </p>
                )}

                <button type="submit" disabled={loading} className={submitClass}>
                    {loading ? "Signing in..." : "Sign In"}
                </button>
            </form>

            <div className="mt-auto pt-8">
                <SocialSection loading={loading} setLoading={setLoading} setError={setError} />
            </div>
        </div>
    )
}

function SignUpForm() {
    const { closeAuth, refreshUser } = useAuth()
    const [email, setEmail] = useState("")
    const [username, setUsername] = useState("")
    const [password, setPassword] = useState("")
    const [agreed, setAgreed] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError("")

        const name = username.trim().toLowerCase()
        const mail = email.trim()

        if (!mail) return setError("Enter your email address.")
        if (!USERNAME_RE.test(name)) return setError(USERNAME_HELP)
        if (password.length < 6) return setError("Password must be at least 6 characters.")
        if (!agreed) {
            return setError("Please confirm your age and accept the Terms of Use and Privacy Policy.")
        }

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
                await updateProfile(auth.currentUser, {
                    displayName: name,
                    photoURL: defaultAvatar(name),
                })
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
        <div className="flex flex-1 flex-col">
            <form onSubmit={handleSubmit} noValidate>
                <Label htmlFor="signup-email" required>Email</Label>
                <input
                    id="signup-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@email.com"
                    className={inputClass}
                />

                <Label htmlFor="signup-username" required>Username</Label>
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
                <p className="mt-1.5 text-xs text-gray-400">
                    3 to 20 characters. Letters, numbers and underscore.
                </p>

                <Label htmlFor="signup-password" required>Password</Label>
                <PasswordInput
                    id="signup-password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                />

                <div className="mt-5 flex items-start gap-3">
                    <input
                        id="agree"
                        type="checkbox"
                        checked={agreed}
                        onChange={(e) => setAgreed(e.target.checked)}
                        className="mt-0.5 h-5 w-5 shrink-0 accent-[#F97316]"
                    />
                    <label htmlFor="agree" className="text-sm text-gray-300">
                        I am 16 or older and agree to the{" "}
                        <Link href="/terms" onClick={closeAuth} className="text-white underline">
                            Terms of Use
                        </Link>{" "}
                        and{" "}
                        <Link href="/privacy" onClick={closeAuth} className="text-white underline">
                            Privacy Policy
                        </Link>
                        <span className="text-red-400"> *</span>
                    </label>
                </div>

                {error && (
                    <p role="alert" className="mt-4 text-sm text-red-300">
                        {error}
                    </p>
                )}

                <button type="submit" disabled={loading} className={submitClass}>
                    {loading ? "Creating account..." : "Create Account"}
                </button>
            </form>

            <div className="mt-auto pt-8">
                <SocialSection loading={loading} setLoading={setLoading} setError={setError} />
            </div>
        </div>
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
        <div className="flex flex-1 flex-col">
            <form onSubmit={handleSubmit} noValidate>
                <Label htmlFor="pick-username" required>Username</Label>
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
                <p className="mt-1.5 text-xs text-gray-400">
                    3 to 20 characters. Letters, numbers and underscore. You can use it to sign in.
                </p>

                {error && (
                    <p role="alert" className="mt-4 text-sm text-red-300">
                        {error}
                    </p>
                )}

                <button type="submit" disabled={loading} className={submitClass}>
                    {loading ? "Saving..." : "Save Username"}
                </button>

                <button
                    type="button"
                    onClick={closeAuth}
                    className="w-full mt-4 text-sm text-gray-300 hover:text-white cursor-pointer"
                >
                    Skip for now
                </button>
            </form>
        </div>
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
            <div className="mt-6">
                <p className="text-sm text-gray-200">
                    If an account exists for{" "}
                    <span className="font-semibold">{email.trim()}</span>, we've sent a
                    link to reset the password. Check your spam folder if you don't see it.
                </p>
                <button type="button" onClick={() => openAuth("signin")} className={submitClass}>
                    Back to Sign In
                </button>
            </div>
        )
    }

    return (
        <div className="flex flex-1 flex-col">
            <form onSubmit={handleSubmit} noValidate>
                <Label htmlFor="reset-email" required>Email</Label>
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
                    {loading ? "Sending..." : "Send Reset Link"}
                </button>

                <button
                    type="button"
                    onClick={() => openAuth("signin")}
                    className="w-full mt-4 text-sm text-gray-300 hover:text-white cursor-pointer"
                >
                    Back to Sign In
                </button>
            </form>
        </div>
    )
}

const META = {
    signin: { title: "Sign In", heading: "Welcome Back to CaseVault!" },
    signup: { title: "Create Your Account", heading: "Welcome to CaseVault!" },
    username: { title: "Choose a Username", heading: "One last step" },
    reset: { title: "Reset Password", heading: "Forgot your password?" },
}

function AuthContent() {
    const { authMode, openAuth, closeAuth } = useAuth()
    const meta = META[authMode] || META.signin

    return (
        <div className="flex min-h-full flex-col px-5 sm:px-8 pt-3 md:pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-[#f5f5f5]">

            {/* grab handle: phones only */}
            <div className="w-10 h-1 bg-gray-500 rounded-full mx-auto mb-3 md:hidden" />

            {/* header row */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5 text-lg font-semibold">
                    <LuUser className="text-xl text-gray-300" />
                    {meta.title}
                </div>

                <button
                    type="button"
                    aria-label="Close"
                    onClick={closeAuth}
                    className="-mr-2 p-2 rounded-full text-gray-300 hover:bg-white/10 cursor-pointer"
                >
                    <LuX className="text-2xl" />
                </button>
            </div>

            <h1 className="mt-5 text-2xl font-bold">{meta.heading}</h1>

            <div className="flex flex-1 flex-col">
                {authMode === "signup" ? <SignUpForm />
                    : authMode === "username" ? <UsernameForm />
                        : authMode === "reset" ? <ResetForm />
                            : <SignInForm />}
            </div>

            {(authMode === "signin" || authMode === "signup") && (
                <p className="mt-6 text-center text-sm text-gray-300">
                    {authMode === "signin" ? "Don't have an account? " : "Already have an account? "}
                    <button
                        type="button"
                        onClick={() => openAuth(authMode === "signin" ? "signup" : "signin")}
                        className="font-semibold text-white hover:underline cursor-pointer"
                    >
                        {authMode === "signin" ? "Sign Up" : "Sign In"}
                    </button>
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

    // Phones: a tall sheet that slides up from the bottom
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
                        height: "92dvh",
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