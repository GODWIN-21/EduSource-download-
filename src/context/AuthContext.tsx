import React, { createContext, useContext, useEffect, useState } from "react";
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

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("edusource_favorites");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  const [downloadHistory, setDownloadHistory] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("edusource_downloads");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  // Clear any legacy localStorage auth cache from older sessions
  useEffect(() => {
    try {
      localStorage.removeItem("edusource_current_user");
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("edusource_favorites", JSON.stringify(favorites));
    } catch {
      // ignore
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem("edusource_downloads", JSON.stringify(downloadHistory));
    } catch {
      // ignore
    }
  }, [downloadHistory]);

  const applyAuthenticatedSession = async (
    token: string,
    payloadUser: { email: string; name?: string; role: UserRole; school?: string }
  ): Promise<AuthActionResult> => {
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
      id: verifiedRole === "admin" ? "usr-admin-verified" : `usr-teacher-${Date.now()}`,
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
    return { success: true, role: verifiedRole };
  };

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

      return await applyAuthenticatedSession(data.token, data.user);
    } catch {
      return {
        success: false,
        error: "Unable to reach authentication server. Please try again.",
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

      return await applyAuthenticatedSession(data.token, data.user);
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

      return await applyAuthenticatedSession(data.token, data.user);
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
  };

  const toggleFavorite = (resourceId: string) => {
    setFavorites((prev) =>
      prev.includes(resourceId) ? prev.filter((id) => id !== resourceId) : [...prev, resourceId]
    );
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
