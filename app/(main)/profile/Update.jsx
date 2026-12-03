"use client";
import React, { useEffect, useRef, useState } from 'react'
import Avatar from '@mui/material/Avatar'
import { doc, setDoc, collection, query, where, getDocs, writeBatch } from "firebase/firestore";
import { updateProfile } from "firebase/auth";
import { db, auth } from '@/config/firebase';
import { useAuth } from '@/context/AuthContext';
import { defaultAvatar, uploadAvatar } from '@/lib/avatar';

const MAX_FILE_MB = 5

const UpdateProfile = ({ onDone }) => {
    const { user, refreshUser } = useAuth()
    const fileRef = useRef(null)

    const [name, setName] = useState("")
    const [file, setFile] = useState(null)
    const [preview, setPreview] = useState("")
    const [removePhoto, setRemovePhoto] = useState(false)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState("")

    // fill the input once Firebase has loaded the user
    useEffect(() => {
        setName(user?.displayName || "")
    }, [user])

    // free the temporary preview link when it changes or the window closes
    useEffect(() => {
        return () => {
            if (preview) URL.revokeObjectURL(preview)
        }
    }, [preview])

    const fallbackName =
        name.trim() || user?.displayName || user?.email?.split("@")[0] || "user"

    const shownPhoto = removePhoto
        ? defaultAvatar(fallbackName)
        : preview || user?.photoURL || ""

    const handleFile = (e) => {
        const picked = e.target.files?.[0]
        e.target.value = "" // lets the same file be chosen again
        if (!picked) return

        if (!picked.type.startsWith("image/")) {
            return setError("Please choose an image file.")
        }
        if (picked.size > MAX_FILE_MB * 1024 * 1024) {
            return setError(`Image must be under ${MAX_FILE_MB} MB.`)
        }

        setError("")
        setFile(picked)
        setPreview(URL.createObjectURL(picked))
        setRemovePhoto(false)
    }

    const handleUseDefault = () => {
        setFile(null)
        setPreview("")
        setRemovePhoto(true)
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError("")

        const clean = name.trim()

        if (!user) return setError("Please sign in first.")
        if (clean.length < 2 || clean.length > 30) {
            return setError("Name must be 2 to 30 characters.")
        }

        const nameChanged = clean !== user.displayName
        if (!nameChanged && !file && !removePhoto) return onDone?.()

        try {
            setSaving(true)

            let photoURL = user.photoURL || ""
            if (file) photoURL = await uploadAvatar(file)
            else if (removePhoto) photoURL = defaultAvatar(clean)

            // what the navbar, profile and new comments read
            await updateProfile(auth.currentUser, { displayName: clean, photoURL })

            // the same details in your Firestore profile
            await setDoc(
                doc(db, "users", user.uid),
                { displayName: clean, photoURL },
                { merge: true }
            )
            // keep your own cases in step with your new name and photo
            try {
                const mine = await getDocs(
                    query(collection(db, "cases"), where("userId", "==", user.uid))
                )

                if (!mine.empty) {
                    const batch = writeBatch(db)
                    mine.docs.forEach((d) => {
                        if (!d.data().anonymous) batch.update(d.ref, { author: clean, image: photoURL })
                    })
                    await batch.commit()
                }
            } catch (e) {
                console.error("Could not update your cases:", e)
            }

            await refreshUser?.()
            onDone?.()
        } catch (err) {
            console.error("An error occurred", err)
            setError(
                err.message === "upload-not-configured"
                    ? "Photo uploads aren't set up yet (missing Cloudinary settings)."
                    : err.message === "upload-failed" || err.message === "bad-image"
                        ? "Could not upload that photo. Try a different image."
                        : "Could not save. Please try again."
            )
        } finally {
            setSaving(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} noValidate>

            {/* Photo */}
            <div className="mt-6 flex flex-col items-center gap-3">
                <Avatar
                    src={shownPhoto}
                    alt={fallbackName}
                    sx={{ width: 96, height: 96 }}
                />

                <div className="flex items-center gap-4 text-sm">
                    <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        className="font-semibold text-[#F97316] hover:underline cursor-pointer"
                    >
                        Change photo
                    </button>
                    <button
                        type="button"
                        onClick={handleUseDefault}
                        className="text-gray-300 hover:text-white cursor-pointer"
                    >
                        Use default
                    </button>
                </div>

                <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFile}
                    className="hidden"
                />
            </div>

            {/* Name */}
            <label htmlFor="display-name" className="block text-sm text-[#f5f5f5] mb-1 mt-5 font-semibold">
                Display name
            </label>

            <input
                id="display-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={30}
                placeholder="Enter your name..."
                className="w-full rounded-md border border-gray-400 bg-transparent px-3 py-2.5 text-base sm:text-sm text-[#f5f5f5] placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-[#55fff6]"
            />

            <p className="mt-1 text-xs text-gray-300">
                This is the name people see. Your username for signing in stays the same.
            </p>

            {error && (
                <p role="alert" className="mt-4 text-sm text-red-300">
                    {error}
                </p>
            )}

            <button
                type="submit"
                disabled={saving}
                className="w-full mt-5 rounded-md py-2.5 text-sm font-medium bg-[#F97316] text-[#f5f5f5] transition hover:opacity-70 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {saving ? "Saving..." : "Save changes"}
            </button>
        </form>
    )
}

export default UpdateProfile