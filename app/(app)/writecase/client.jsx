"use client";
import React, { useEffect, useRef, useState } from "react"
import { Formik, Form, Field, ErrorMessage, useFormikContext } from "formik"
import { FaPaperPlane } from "react-icons/fa6"
import { collection, addDoc, serverTimestamp } from "firebase/firestore"
import { LuLoaderCircle, LuImagePlus, LuX, LuInfo } from "react-icons/lu"
import { useRouter } from "next/navigation"
import { db } from "@/config/firebase"
import { useRequireAuth } from "@/context/AuthContext"
import { caseSchema, todayLocal } from "@/lib/caseSchema"
import { uploadCaseImage, thumb } from "@/lib/caseImages"
import Toast from "@/components/Toast"

const MAX_PHOTOS = 4
const MAX_FILE_MB = 8

const fieldClass =
    "w-full mt-1 rounded border border-gray-300 bg-white p-2 md:p-3 text-base text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#55fff6] dark:border-neutral-600 dark:bg-neutral-800 dark:text-gray-100 dark:placeholder-gray-500"
const labelClass = "block font-medium text-gray-800 dark:text-gray-200"
const errorClass = "mt-1 text-xs md:text-sm italic text-red-500 dark:text-red-400"

const initialValues = {
    title: "",
    category: "",
    description: "",
    date: "",
    anonymous: false,
    images: [],
}

// Saves the form in this browser as you type, and brings it back on return
function DraftPersistence({ storageKey, paused }) {
    const { values, setValues, resetForm } = useFormikContext()
    const [ready, setReady] = useState(false)
    const [restored, setRestored] = useState(false)

    // restore once
    useEffect(() => {
        try {
            const raw = localStorage.getItem(storageKey)
            if (raw) {
                const saved = JSON.parse(raw)
                if (saved && typeof saved === "object") {
                    setValues((prev) => ({ ...prev, ...saved }))
                    setRestored(true)
                }
            }
        } catch (e) {
            console.error("Could not restore draft:", e)
        }
        setReady(true)
    }, [storageKey, setValues])

    // save a moment after the last change
    useEffect(() => {
        if (!ready || paused) return

        const t = setTimeout(() => {
            try {
                const hasContent =
                    values.title || values.description || values.date ||
                    values.category || values.images?.length

                if (hasContent) localStorage.setItem(storageKey, JSON.stringify(values))
                else localStorage.removeItem(storageKey)
            } catch (e) {
                /* storage full or blocked: nothing to do */
            }
        }, 600)

        return () => clearTimeout(t)
    }, [values, ready, paused, storageKey])

    if (!restored) return null

    return (
        <div className="mt-6 flex items-center justify-between gap-3 rounded-lg border border-[#F97316]/40 bg-[#F97316]/10 px-4 py-3 text-sm text-gray-800 dark:text-gray-200">
            <span>We restored your unsaved draft.</span>
            <button
                type="button"
                onClick={() => {
                    try { localStorage.removeItem(storageKey) } catch (e) { }
                    resetForm()
                    setRestored(false)
                }}
                className="shrink-0 font-semibold text-[#F97316] hover:underline cursor-pointer"
            >
                Discard
            </button>
        </div>
    )
}

function PhotoPicker({ images, onChange, onBusyChange }) {
    const inputRef = useRef(null)
    const [uploading, setUploading] = useState(0)
    const [error, setError] = useState("")

    const remaining = MAX_PHOTOS - images.length

    const handleFiles = async (e) => {
        const picked = Array.from(e.target.files || []).slice(0, remaining)
        e.target.value = ""
        if (picked.length === 0) return
        setError("")

        const bad = picked.find(
            (f) => !f.type.startsWith("image/") || f.size > MAX_FILE_MB * 1024 * 1024
        )
        if (bad) return setError(`Photos must be images under ${MAX_FILE_MB} MB.`)

        onBusyChange?.(true)
        setUploading(picked.length)
        const next = [...images]

        try {
            for (const file of picked) {
                const url = await uploadCaseImage(file)
                next.push(url)
                onChange([...next])
                setUploading((n) => n - 1)
            }
        } catch (err) {
            console.error(err)
            setError(
                err.message === "upload-not-configured"
                    ? "Photo uploads aren't set up yet."
                    : "Couldn't upload a photo. Please try again."
            )
            setUploading(0)
        } finally {
            onBusyChange?.(false)
        }
    }

    return (
        <div className="mt-2">
            <div className="flex flex-wrap gap-3">
                {images.map((src) => (
                    <div key={src} className="relative h-24 w-24">
                        <img
                            src={thumb(src, 200)}
                            alt="Case photo"
                            className="h-24 w-24 rounded-lg object-cover"
                        />
                        <button
                            type="button"
                            aria-label="Remove photo"
                            disabled={uploading > 0}
                            onClick={() => onChange(images.filter((i) => i !== src))}
                            className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-gray-900 text-white shadow disabled:opacity-50 cursor-pointer"
                        >
                            <LuX className="text-sm" />
                        </button>
                    </div>
                ))}

                {Array.from({ length: uploading }).map((_, i) => (
                    <div
                        key={`uploading-${i}`}
                        className="flex h-24 w-24 items-center justify-center rounded-lg border border-dashed border-gray-400 dark:border-neutral-600"
                    >
                        <LuLoaderCircle className="animate-spin text-gray-500" />
                    </div>
                ))}

                {remaining - uploading > 0 && (
                    <button
                        type="button"
                        disabled={uploading > 0}
                        onClick={() => inputRef.current?.click()}
                        className="flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-gray-400 text-gray-500 hover:bg-black/5 disabled:opacity-50 dark:border-neutral-600 dark:text-gray-400 dark:hover:bg-white/5 cursor-pointer"
                    >
                        <LuImagePlus className="text-2xl" />
                        <span className="text-xs">Add photo</span>
                    </button>
                )}
            </div>

            <input
                ref={inputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleFiles}
                className="hidden"
            />

            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                Up to {MAX_PHOTOS} photos. Please don't upload pictures that identify other people.
            </p>

            {error && (
                <p role="alert" className="mt-2 text-sm text-red-500 dark:text-red-400">
                    {error}
                </p>
            )}
        </div>
    )
}

const Client = () => {
    const router = useRouter()
    const { user, loading: authLoading } = useRequireAuth()

    const [sending, setSending] = useState(false)
    const [photosBusy, setPhotosBusy] = useState(false)
    const [toast, setToast] = useState({ open: false, title: "", text: "" })
    const [anonInfoOpen, setAnonInfoOpen] = useState(false)

    if (authLoading || !user) {
        return (
            <main className="min-h-dvh flex items-center justify-center bg-[#f5f5f5] dark:bg-neutral-800">
                <LuLoaderCircle className="animate-spin text-2xl dark:text-gray-300" />
            </main>
        )
    }

    const draftKey = `casevault-case-draft-${user.uid}`

    return (
        <main className="min-h-dvh md:bg-[url('/case-bg.jpg')] bg-no-repeat bg-center bg-cover">
            <section className="bg-[#0F172A]/50 min-h-dvh">
                <div className="md:pt-20 md:pb-20 md:px-6 max-md:py-8 px-3 max-md:text-sm max-w-3xl mx-auto bg-[#f5f5f5] text-gray-900 dark:bg-neutral-900 dark:text-gray-100 md:p-10 lg:rounded-xl shadow-lg p-4">

                    <h1 className="text-xl font-bold text-[#233D4C] dark:text-white md:text-3xl">
                        Submit a Case
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-2">
                        Share real-world situations and let others learn from them.
                    </p>

                    <Formik
                        initialValues={initialValues}
                        validationSchema={caseSchema}
                        onSubmit={async (values) => {
                            const anonymous = Boolean(values.anonymous)

                            const dbObject = {
                                title: values.title.trim(),
                                category: values.category,
                                description: values.description.trim(),
                                date: values.date,
                                images: values.images,
                                anonymous,
                                createdAt: serverTimestamp(),
                                userId: user.uid,
                                author: anonymous
                                    ? "Anonymous"
                                    : user.displayName || user.email?.split("@")[0] || "User",
                                image: anonymous ? "" : user.photoURL || "",
                                likesCount: 0,
                                commentsCount: 0,
                            }

                            try {
                                setSending(true)
                                const docRef = await addDoc(collection(db, "cases"), dbObject)

                                try { localStorage.removeItem(draftKey) } catch (e) { }
                                router.push(`/explore/${docRef.id}`)
                            } catch (error) {
                                console.error("Could not submit case:", error)
                                setToast({
                                    open: true,
                                    title: "Couldn't submit your case",
                                    text: "Please check your connection and try again. Your text is still here.",
                                })
                                setSending(false)
                            }
                        }}
                    >
                        {({ values, setFieldValue }) => (
                            <Form className="mt-8 md:mt-10 space-y-6" noValidate>

                                <DraftPersistence storageKey={draftKey} paused={sending} />

                                <div>
                                    <label htmlFor="case-title" className={labelClass}>Case Title</label>
                                    <Field
                                        id="case-title"
                                        name="title"
                                        className={fieldClass}
                                        placeholder="Enter case title"
                                    />
                                    <ErrorMessage name="title" component="p" className={errorClass} />
                                </div>

                                <div>
                                    <label htmlFor="case-category" className={labelClass}>Category</label>
                                    <Field
                                        as="select"
                                        id="case-category"
                                        name="category"
                                        className={`${fieldClass} dark:[&>option]:bg-neutral-800 dark:[&>option]:text-gray-100`}
                                    >
                                        <option value="">Select category</option>
                                        <option value="business">Business</option>
                                        <option value="technology">Technology</option>
                                        <option value="law">Law</option>
                                        <option value="social">Social</option>
                                        <option value="personal">Personal</option>
                                    </Field>
                                    <ErrorMessage name="category" component="p" className={errorClass} />
                                </div>

                                <div>
                                    <label htmlFor="case-description" className={labelClass}>Case Description</label>
                                    <Field
                                        as="textarea"
                                        id="case-description"
                                        name="description"
                                        rows={6}
                                        maxLength={5000}
                                        className={fieldClass}
                                        placeholder="Describe the case in detail..."
                                    />
                                    <div className="flex items-start justify-between gap-3">
                                        <ErrorMessage name="description" component="p" className={errorClass} />
                                        <p className="ml-auto mt-1 text-xs text-gray-500 dark:text-gray-400">
                                            {values.description.length.toLocaleString()} / 5,000
                                        </p>
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="case-date" className={labelClass}>Incident Date</label>
                                    <Field
                                        id="case-date"
                                        type="date"
                                        name="date"
                                        max={todayLocal()}
                                        className={`${fieldClass} dark:[color-scheme:dark]`}
                                    />
                                    <ErrorMessage name="date" component="p" className={errorClass} />
                                </div>

                                <div>
                                    <span className={labelClass}>Photos (optional)</span>
                                    <PhotoPicker
                                        images={values.images}
                                        onChange={(imgs) => setFieldValue("images", imgs)}
                                        onBusyChange={setPhotosBusy}
                                    />
                                </div>

                                <div>
                                    <div className="flex items-center gap-">
                                        <label className="flex items-center gap-3 cursor-pointer">
                                            <Field
                                                type="checkbox"
                                                name="anonymous"
                                                className="h-4 w-4 accent-[#F97316]"
                                            />
                                            <span className="font-medium text-gray-800 dark:text-gray-200">
                                                Post anonymously
                                            </span>
                                        </label>

                                        <button
                                            type="button"
                                            aria-label="What does posting anonymously do?"
                                            aria-expanded={anonInfoOpen}
                                            aria-controls="anon-info"
                                            onClick={() => setAnonInfoOpen((open) => !open)}
                                            className="rounded-full p-1 text-gray-500 hover:bg-black/5 dark:text-gray-400 dark:hover:bg-white/10 cursor-pointer"
                                        >
                                            <LuInfo className="text-md" />
                                        </button>
                                    </div>

                                    {anonInfoOpen && (
                                        <p
                                            id="anon-info"
                                            className="mt-2 rounded-lg bg-black/5 px-3 py-2 text-sm text-gray-700 dark:bg-white/10 dark:text-gray-300"
                                        >
                                            Your name and photo are hidden from readers. You can still edit and delete the case.
                                        </p>
                                    )}
                                </div>

                                <button
                                    disabled={sending || photosBusy}
                                    type="submit"
                                    className="py-2 w-full flex gap-2 justify-center items-center bg-[#F97316] text-[#0F172A] md:py-3 rounded-lg font-semibold hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
                                >
                                    {sending ? (
                                        <span className="flex items-center justify-center gap-1">
                                            <LuLoaderCircle className="animate-spin text-lg" />
                                            Submitting...
                                        </span>
                                    ) : photosBusy ? (
                                        <span className="flex items-center justify-center gap-1">
                                            <LuLoaderCircle className="animate-spin text-lg" />
                                            Uploading photos...
                                        </span>
                                    ) : (
                                        <span className="flex items-center justify-center gap-1">
                                            Submit Case
                                            <FaPaperPlane />
                                        </span>
                                    )}
                                </button>
                            </Form>
                        )}
                    </Formik>

                    <Toast
                        open={toast.open}
                        onClose={() => setToast((t) => ({ ...t, open: false }))}
                        type="error"
                        title={toast.title}
                        text={toast.text}
                    />
                </div>
            </section>
            
        </main>
    )
}

export default Client