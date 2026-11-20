"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/config/firebase";

const AuthContext = createContext({ user: null, loading: true });

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [, setVersion] = useState(0);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (u) => {
            setUser(u);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    // call after updateProfile so every component sees the new name/photo
    const refreshUser = async () => {
        if (!auth.currentUser) return;
        await auth.currentUser.reload();
        setUser(auth.currentUser);
        setVersion((v) => v + 1);
    };

    return (
        <AuthContext.Provider value={{ user, loading }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);

// For pages that need a signed-in user
export function useRequireAuth() {
    const { user, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!loading && !user) router.replace("/signin");
    }, [loading, user, router]);

    return { user, loading };
}

// For /signin and /signup: send signed-in users away
export function useGuestOnly() {
    const { user, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!loading && user) router.replace("/");
    }, [loading, user, router]);

    return { user, loading };
}