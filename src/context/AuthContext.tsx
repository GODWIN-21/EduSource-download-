import React, { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { auth, googleAuthProvider } from "../lib/firebase";
import { supabase } from "../lib/supabase";
import { TeacherUser, UserRole } from "../types";
import { getInitialAvatarDataUrl } from "../utils/resourceFile";

export interface AuthActionResult {
  success: boolean;
  role?: UserRole;
  error?: string;
  needsSetup?: boolean;
}

interface AuthContextType {
  user: TeacherUser | null;
  isAdminVerified: boolean;
  authToken: string | null;
  loginWithCredentials: (email: string, password: string) => Promise<AuthActionResult>;
  loginWithGoogle: () => Promise<AuthActionResult>;
  registerTeacher: (
    email: string,
    password: string,
    name: string,
    school?: string
  ) => Promise<AuthActionResult>;
  setupAdmin: (email: string, password: string, name?: string) => Promise<AuthActionResult>;
  logout: () => void;
  favorites: string[];
  toggleFavorite: (resourceId: string) => void;
  downloadHistory: string[];
  addDownload: (resourceId: string) => void;
  isAuthModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
}

const ROLE_AVATAR_COLORS: Record<UserRole, string> = {
  admin: "#7C3AED",
  teacher: "#000080",
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Active user and Bearer token held strictly in React memory (never persisted to localStorage)
  const [user, setUser] = useState<TeacherUser | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [downloadHistory, setDownloadHistory] = useState<string[]>([]);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const loadUserActivity = async (token: string) => {
    try {
      const res = await fetch("/api/me/activity", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.favorites)) setFavorites(data.favorites);
      if (Array.isArray(data.downloadHistory)) setDownloadHistory(data.downloadHistory);
    } catch {
      // keep UI usable if activity fetch fails
    }
  };

  const applyAuthenticatedSession = async (
    token: string,
    payloadUser: { email: string; name?: string; role: UserRole; school?: string; uid?: string },
    refreshToken?: string
  ): Promise<AuthActionResult> => {
    if (supabase && refreshToken) {
      await supabase.auth
        .setSession({ access_token: token, refresh_token: refreshToken })
        .catch(() => {});
    }

    const verifyRes = await fetch("/api/auth/verify", {
      headers: { Authorization: `Bearer ${token}` },
    });
    const verifyData = await verifyRes.json();

    if (!verifyRes.ok || !verifyData.valid || !verifyData.user) {
      return {
        success: false,
        error: "Session verification failed. Please try signing in again.",
      };
    }

    const verifiedRole: UserRole = verifyData.user.role === "admin" ? "admin" : "teacher";
    const resolvedName =
      verifyData.user.name ||
      payloadUser.name ||
      (verifiedRole === "admin" ? "System Administrator" : "Classroom Teacher");

    setAuthToken(token);
    setUser({
      id: verifyData.user.uid || payloadUser.uid || `${verifiedRole}-user`,
      email: verifyData.user.email || payloadUser.email,
      role: verifiedRole,
      name: resolvedName,
      avatar: getInitialAvatarDataUrl(resolvedName, ROLE_AVATAR_COLORS[verifiedRole]),
      school:
        verifiedRole === "admin"
          ? "EduSource Administration"
          : verifyData.user.school || payloadUser.school || "Partner School",
      subject: verifiedRole === "admin" ? "Curriculum Administration" : "General Studies",
      grade: "All Grades",
      downloadHistory: [],
      savedResources: [],
      contributionsCount: 0,
      earnings: 0,
      joinedDate: new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" }),
    });
    setIsAuthModalOpen(false);
    void loadUserActivity(token);
    return { success: true, role: verifiedRole };
  };

  // Restore Firebase Google session in memory if user already signed in with Google
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) return;
      try {
        const idToken = await firebaseUser.getIdToken();
        const res = await fetch("/api/auth/google", {
          method: "POST",
          headers: { Authorization: `Bearer ${idToken}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (data.success && data.user) {
          await applyAuthenticatedSession(idToken, data.user);
        }
      } catch {
        // ignore silent background restore failure
      }
    });
    return () => unsubscribe();
  }, []);

  const loginWithCredentials = async (
    email: string,
    password: string
  ): Promise<AuthActionResult> => {
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();

      if (!response.ok || !data.success || !data.token || !data.user) {
        return {
          success: false,
          error: data.error || "Invalid email or password.",
          needsSetup: Boolean(data.needsSetup),
        };
      }

      return await applyAuthenticatedSession(data.token, data.user, data.refreshToken);
    } catch {
      return {
        success: false,
        error: "Unable to reach authentication server. Please try again.",
      };
    }
  };

  const loginWithGoogle = async (): Promise<AuthActionResult> => {
    try {
      const credential = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await credential.user.getIdToken();

      const response = await fetch("/api/auth/google", {
        method: "POST",
        headers: { Authorization: `Bearer ${idToken}` },
      });
      const data = await response.json();

      if (!response.ok || !data.success || !data.user) {
        return {
          success: false,
          error: data.error || "Google sign-in could not be verified.",
        };
      }

      return await applyAuthenticatedSession(idToken, data.user);
    } catch (error: any) {
      return {
        success: false,
        error: error?.message || "Google sign-in was cancelled or failed.",
      };
    }
  };

  const registerTeacher = async (
    email: string,
    password: string,
    name: string,
    school?: string
  ): Promise<AuthActionResult> => {
    try {
      const response = await fetch("/api/auth/teacher-register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name, school }),
      });
      const data = await response.json();

      if (!response.ok || !data.success || !data.token || !data.user) {
        return {
          success: false,
          error: data.error || "Could not create teacher account.",
        };
      }

      return await applyAuthenticatedSession(data.token, data.user, data.refreshToken);
    } catch {
      return {
        success: false,
        error: "Unable to reach authentication server. Please try again.",
      };
    }
  };

  const setupAdmin = async (
    email: string,
    password: string,
    name?: string
  ): Promise<AuthActionResult> => {
    try {
      const response = await fetch("/api/auth/admin-setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name }),
      });
      const data = await response.json();

      if (!response.ok || !data.success || !data.token || !data.user) {
        return {
          success: false,
          error: data.error || "Could not configure Admin credentials.",
        };
      }

      return await applyAuthenticatedSession(data.token, data.user, data.refreshToken);
    } catch {
      return {
        success: false,
        error: "Unable to reach authentication server. Please try again.",
      };
    }
  };

  const logout = () => {
    setAuthToken(null);
    setUser(null);
    setFavorites([]);
    setDownloadHistory([]);
    if (supabase) {
      void supabase.auth.signOut().catch(() => {});
    }
    void signOut(auth).catch(() => {});
  };

  const toggleFavorite = (resourceId: string) => {
    setFavorites((prev) =>
      prev.includes(resourceId) ? prev.filter((id) => id !== resourceId) : [...prev, resourceId]
    );

    if (authToken) {
      fetch(`/api/me/favorites/${encodeURIComponent(resourceId)}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${authToken}` },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data && Array.isArray(data.favorites)) {
            setFavorites(data.favorites);
          }
        })
        .catch(() => {});
    }
  };

  const addDownload = (resourceId: string) => {
    setDownloadHistory((prev) => (prev.includes(resourceId) ? prev : [resourceId, ...prev]));
  };

  const openAuthModal = () => {
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => setIsAuthModalOpen(false);

  const isAdminVerified = Boolean(user?.role === "admin" && authToken);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAdminVerified,
        authToken,
        loginWithCredentials,
        loginWithGoogle,
        registerTeacher,
        setupAdmin,
        logout,
        favorites,
        toggleFavorite,
        downloadHistory,
        addDownload,
        isAuthModalOpen,
        openAuthModal,
        closeAuthModal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
