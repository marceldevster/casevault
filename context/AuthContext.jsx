"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/config/firebase";

const AuthContext = createContext({
    user: null,
    loading: true,
    refreshUser: async () => {},
    authOpen: false,
    authMode: "signin",
    openAuth: () => {},
    closeAuth: () => {},
});

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [, setVersion] = useState(0);
    const [authOpen, setAuthOpen] = useState(false);
    const [authMode, setAuthMode] = useState("signin");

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

    const openAuth = useCallback((mode = "signin") => {
        setAuthMode(mode);
        setAuthOpen(true);
    }, []);

    const closeAuth = useCallback(() => setAuthOpen(false), []);

    return (
        <AuthContext.Provider
            value={{ user, loading, refreshUser, authOpen, authMode, openAuth, closeAuth }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);

// Pages that need a signed-in user: send visitors home and open the sign-in drawer
export function useRequireAuth() {
    const { user, loading, openAuth } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!loading && !user) {
            router.replace("/");
            openAuth("signin");
        }
    }, [loading, user, router, openAuth]);

    return { user, loading };
}

export function useGuestOnly() {
    const { user, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!loading && user) router.replace("/");
    }, [loading, user, router]);

    return { user, loading };
}