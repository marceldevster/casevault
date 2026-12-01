"use client";
import React, { useEffect, useState } from 'react'
import { Formik, Form, Field, ErrorMessage } from 'formik';
import { FaPaperPlane } from 'react-icons/fa6';
import * as Yup from 'yup';
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { LuLoaderCircle } from "react-icons/lu";
import { auth, db } from '@/config/firebase';
import Toast from '@/components/Toast';
import { useRequireAuth } from '@/context/AuthContext';

const Client = () => {
    const [sending, setSending] = useState(false)
    const { user, loading: authLoading } = useRequireAuth()

    const [toastOpen, setToastOpen] = useState(false)
    const [toast, setToast] = useState({ type: "success", title: "", text: "" })

    const iv = {
        title: "",
        category: "",
        description: "",
        date: "",
        privacy: "",
    }
    const todayLocal = () => {
        const d = new Date()
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset()) // local date, not UTC
        return d.toISOString().slice(0, 10)
    }

    const formValidation = Yup.object({
        title: Yup.string()
            .trim()
            .required("This is a required field")
            .min(3, "Too short")
            .max(30, "Max of 30 characters"),
        category: Yup.string().required("Select one"),
        description: Yup.string()
            .trim()
            .required("This is a required field")
            .min(30, "Tell us a bit more (at least 30 characters)")
            .max(5000, "Max of 5000 characters"),
        date: Yup.string()
            .required("Pick the incident date")
            .test("not-future", "The date can't be in the future", (v) => !v || v <= todayLocal()),
    })
    //firebase protection
    if (authLoading) {
        return (
            <main className="min-h-dvh flex items-center justify-center">
                <LuLoaderCircle className="animate-spin text-2xl" />
            </main>
        )
    }
    if (!user) {
        return null
    }
    return (
        <main className="min-h-dvh md:bg-[url('/case-bg.jpg')] bg-no-repeat bg-center bg-cover">
            <section className='bg-[#0F172A]/50 min-h-dvh'>
                <div className="md:pt-10 md:pb-10 md:px-6 max-md:py-8 px-3 max-md:text-sm max-w-3xl mx-auto bg-[#f5f5f5] md:p-10 lg:rounded-xl shadow-lg p-4">
                    <div className="">
                        <h1 className="text-xl font-bold text-[#233D4C] md:text-3xl">
                            Submit a Case
                        </h1>
                        <p className="text-gray-600 mt-2">
                            Share real-world situations and let others learn from them.
                        </p>

                        <Formik
                            initialValues={iv} validationSchema={formValidation}
                            onSubmit={async (values, { resetForm }) => {
                                if (!user) return

                                const dbObject = {
                                    ...values,
                                    title: values.title.trim(),
                                    description: values.description.trim(),
                                    createdAt: serverTimestamp(),
                                    userId: user.uid,
                                    image: user.photoURL || "",
                                    author: user.displayName || user.email?.split("@")[0] || "User",
                                    likesCount: 0,
                                    commentsCount: 0,
                                    bookmarksCount: 0,
                                }

                                try {
                                    setSending(true)
                                    await addDoc(collection(db, "cases"), dbObject)

                                    resetForm() // clears the form only after a successful save
                                    setToast({
                                        type: "success",
                                        title: "Case submitted",
                                        text: "Your case was submitted successfully.",
                                    })
                                    setToastOpen(true)
                                } catch (error) {
                                    console.error("Could not submit case:", error)
                                    setToast({
                                        type: "error",
                                        title: "Couldn't submit your case",
                                        text: "Please check your connection and try again. Your text is still here.",
                                    })
                                    setToastOpen(true)
                                } finally {
                                    setSending(false)
                                }
                            }}
                        >

                            <Form className="mt-8 md:mt-10 space-y-6">

                                <div>
                                    <label className="block font-medium">Case Title</label>
                                    <Field
                                        name="title"
                                        className="w-full border md:p-3 p-2 rounded mt-1 border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#55fff6]"
                                        placeholder="Enter case title"
                                    />
                                    <ErrorMessage name="title" component="p" className="text-red-500 text-xs md:text-sm mt-1 italic" />
                                </div>

                                <div>
                                    <label className="block font-medium">Category</label>
                                    <Field as="select" name="category" className="w-full border p-2 md:p-3 rounded mt-1 border-gray-300 max-md:text-sm focus:outline-none focus:ring-2 focus:ring-[#55fff6]">
                                        <option value="" >Select category</option>
                                        <option value="business">Business</option>
                                        <option value="technology">Technology</option>
                                        <option value="law">Law</option>
                                        <option value="social">Social</option>
                                        <option value="personal">Personal</option>
                                    </Field>
                                    <ErrorMessage name="category" component="p" className="text-red-500 text-xs md:text-sm mt-1 italic" />
                                </div>

                                <div>
                                    <label className="block font-medium">Case Description</label>
                                    <Field
                                        as="textarea"
                                        name="description"
                                        rows="6"
                                        className="w-full border p-3 rounded mt-1 border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#55fff6]"
                                        placeholder="Describe the case in detail..."
                                    />
                                    <ErrorMessage name="description" component="p" className="text-red-500 italic text-xs md:text-sm mt-1" />
                                </div>

                                <div>
                                    <label className="block font-medium">Incident Date</label>
                                    <Field type="date" name="date" max={todayLocal()} className="w-full border p-2 md:p-3 rounded mt-1 border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#55fff6]" />
                                    <ErrorMessage name="date" component="p" className="text-red-500 text-xs md:text-sm mt-1 italic" />
                                </div>

                                <div>
                                    <label className="block font-medium">Visibility</label>
                                    <Field as="select" name="privacy" className="w-full border p-2 md:p-3 rounded mt-1 border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#55fff6]">
                                        <option value="" className='text-sm'>Choose one</option>
                                        <option value="public">Public</option>
                                        <option value="private">Private</option>
                                    </Field>
                                    <ErrorMessage name="privacy" component="p" className="text-red-500 text-xs md:text-sm mt-1 italic" />
                                </div>

                                <button
                                    disabled={sending}
                                    type="submit"
                                    className="py-2 w-full flex gap-2 justify-center items-center bg-[#F97316] text-[#0F172A] md:py-3 rounded-lg font-semibold hover:opacity-90"
                                >
                                    {
                                        sending ?
                                            <span className='flex items-center justify-center gap-1'>
                                                <LuLoaderCircle className='animate-spin text-md md:text-lg' />
                                                Sending...
                                            </span> :
                                            <span className='flex items-center justify-center gap-1'>
                                                Submit Case
                                                <FaPaperPlane />
                                            </span>
                                    }
                                </button>
                            </Form>
                        </Formik>
                        <Toast
                            open={toastOpen}
                            onClose={() => setToastOpen(false)}
                            type={toast.type}
                            title={toast.title}
                            text={toast.text}
                        />
                    </div>
                </div></section></main >
    )
}

export default Client
