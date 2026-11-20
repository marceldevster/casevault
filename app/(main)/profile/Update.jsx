"use client";
import React, { useEffect, useState } from 'react'
import { doc, updateDoc } from "firebase/firestore";
import { updateProfile } from "firebase/auth";
import { db, auth } from '@/config/firebase';
import { useAuth } from '@/context/AuthContext';


const UpdateProfile = () => {

    const { user, refreshUser } = useAuth()
    const username = user?.displayName || ""
    const authId = user?.uid

    const [currentName, setCurrentName] = useState(username)

    // fill the input once Firebase has loaded the user
    useEffect(() => {
        setCurrentName(user?.displayName || "")
    }, [user])

    const handleUpdate = async (id) => {
        if (!id) return alert("Please sign in first.")
        if (!currentName.trim()) return alert("Name can't be empty.")

        try {
            // update the Firebase Auth profile (what navbar and comments read)
            await updateProfile(auth.currentUser, { displayName: currentName.trim() })

            // update the Firestore user document
            const docRef = doc(db, "users", id);
            await updateDoc(docRef, { displayName: currentName.trim() });
            await refreshUser() // refresh the user in context so the new name is reflected in the UI

            alert("Profile Update Successful!")
        } catch (error) {
            console.error("An error occurred", error)
            alert("An error occurred while updating profile.")
        }
    }

    return (
        <div className='w-full max-w-sm mx-auto mt-10 px-4 mx-auto mt-10'>
            <div className='space-y-5'>
                <input onChange={(e) => setCurrentName(e.target.value)} type="text" className='w-full outline-none border border-gray-300 rounded-md px-3 py-2' placeholder='Enter your name...' value={currentName} />
                <button onClick={() => handleUpdate(authId)} className='w-full bg-orange-600 text-white rounded-md p-2 hover:bg-orange-700 transition-all duration-200 cursor-pointer'>Update Profile</button>
            </div>
        </div>
    )
}

export default UpdateProfile