import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { UserRole } from "../types";
import { X, Lock, AlertCircle, BookOpen, ShieldCheck } from "lucide-react";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: "login" | "register";
  onSuccessLogin?: (role: UserRole) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialMode = "login",
  onSuccessLogin,
}) => {
  const { loginWithCredentials, loginWithGoogle, registerTeacher, setupAdmin } = useAuth();
  const [mode, setMode] = useState<"login" | "register" | "admin-setup">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [school, setSchool] = useState("");

  const [adminNeedsSetup, setAdminNeedsSetup] = useState(false);
  const [supabaseSetupRequired, setSupabaseSetupRequired] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    setErrorMessage(null);
    setPassword("");

    fetch("/api/auth/admin-status")
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setAdminNeedsSetup(Boolean(data.needsSetup));
        setSupabaseSetupRequired(Boolean(data.supabaseSetupRequired));
      })
      .catch(() => {
        if (!active) return;
        setAdminNeedsSetup(false);
        setSupabaseSetupRequired(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    let result;
    if (mode === "admin-setup") {
      result = await setupAdmin(
        email.trim(),
        password,
        name.trim() || "System Administrator"
      );
    } else if (mode === "register") {
      result = await registerTeacher(
        email.trim(),
        password,
        name.trim(),
        school.trim() || "Partner School"
      );
    } else {
      result = await loginWithCredentials(email.trim(), password);
    }

    setIsSubmitting(false);

    if (!result.success || !result.role) {
      if (result.needsSetup) {
        setAdminNeedsSetup(true);
      }
      setErrorMessage(result.error || "Authentication failed. Please check your login details.");
      return;
    }

    setPassword("");
    onClose();
    if (onSuccessLogin) {
      onSuccessLogin(result.role);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setIsSubmitting(true);
    const result = await loginWithGoogle();
    setIsSubmitting(false);

    if (!result.success || !result.role) {
      setErrorMessage(result.error || "Google sign-in failed.");
      return;
    }

    onClose();
    if (onSuccessLogin) {
      onSuccessLogin(result.role);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-8 space-y-5">
        <button
          onClick={onClose}
          aria-label="Close authentication modal"
          className="absolute top-4 right-4 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-1.5">
          <div className="w-11 h-11 rounded-xl bg-[#ECECFF] dark:bg-slate-800 text-[#000080] dark:text-sky-400 flex items-center justify-center mx-auto mb-2">
            {mode === "admin-setup" ? (
              <ShieldCheck className="w-5 h-5" />
            ) : mode === "register" ? (
              <BookOpen className="w-5 h-5" />
            ) : (
              <Lock className="w-5 h-5" />
            )}
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">
            {mode === "admin-setup"
              ? "Configure Admin Login"
              : mode === "register"
              ? "Create Teacher Account"
              : "Sign In to EduSource"}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {mode === "admin-setup"
              ? "Set the administrator email and password to enable Admin portal access."
              : mode === "register"
              ? "Register your teacher credentials to access Admin-published classroom resources."
              : "Enter your login credentials to open your Admin or Teacher workspace."}
          </p>
        </div>

        {supabaseSetupRequired && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300 text-xs font-medium leading-relaxed">
            Connected to Supabase. Run <code className="font-mono font-semibold">supabase/schema.sql</code> in your Supabase SQL Editor to create the database tables before signing in.
          </div>
        )}

        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs font-medium">
          {mode === "register" && (
            <>
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Evelyn Darko"
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#000080]"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1">
                  School / Institution
                </label>
                <input
                  type="text"
                  value={school}
                  onChange={(e) => setSchool(e.target.value)}
                  placeholder="e.g. St. Thomas International School"
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#000080]"
                />
              </div>
            </>
          )}

          {mode === "admin-setup" && (
            <div>
              <label className="block text-slate-700 dark:text-slate-300 mb-1">
                Administrator Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="System Administrator"
                className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#000080]"
              />
            </div>
          )}

          <div>
            <label className="block text-slate-700 dark:text-slate-300 mb-1">
              {mode === "admin-setup" ? "Admin Email Address" : "Email Address"}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={mode === "admin-setup" ? "admin@edusource.org" : "you@school.edu"}
              id="auth-email-input"
              className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#000080]"
            />
          </div>

          <div>
            <label className="block text-slate-700 dark:text-slate-300 mb-1">
              {mode === "admin-setup" || mode === "register"
                ? "Create Password (min 6 chars)"
                : "Password"}
            </label>
            <input
              type="password"
              required
              minLength={mode === "login" ? undefined : 6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              id="auth-password-input"
              className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#000080]"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            id="auth-submit-btn"
            className="w-full py-3 rounded-xl bg-[#000080] hover:bg-[#000066] text-white font-semibold text-xs transition-colors disabled:opacity-60"
          >
            {isSubmitting
              ? "Verifying..."
              : mode === "admin-setup"
              ? "Save Admin Login & Open Admin Page"
              : mode === "register"
              ? "Create Teacher Account"
              : "Sign In"}
          </button>
        </form>

        {mode === "login" && (
          <div className="space-y-2.5">
            <div className="relative flex items-center justify-center">
              <span className="border-t border-slate-200 dark:border-slate-800 w-full" />
              <span className="px-2.5 bg-white dark:bg-slate-900 text-[11px] text-slate-400">
                or
              </span>
              <span className="border-t border-slate-200 dark:border-slate-800 w-full" />
            </div>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleGoogleSignIn}
              id="auth-google-btn"
              className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs transition-colors disabled:opacity-60"
            >
              Continue with Google
            </button>
          </div>
        )}

        <div className="text-center text-xs text-slate-500 dark:text-slate-400 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          {mode === "login" ? (
            <>
              <p>
                New teacher?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMessage(null);
                    setMode("register");
                  }}
                  className="text-[#000080] dark:text-sky-400 font-semibold hover:underline"
                >
                  Create Teacher Account
                </button>
              </p>
              {adminNeedsSetup && (
                <p>
                  First time setting up Admin?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMessage(null);
                      setMode("admin-setup");
                    }}
                    className="text-[#000080] dark:text-sky-400 font-semibold hover:underline"
                  >
                    Configure Admin Login
                  </button>
                </p>
              )}
            </>
          ) : (
            <p>
              Already have login credentials?{" "}
              <button
                type="button"
                onClick={() => {
                  setErrorMessage(null);
                  setMode("login");
                }}
                className="text-[#000080] dark:text-sky-400 font-semibold hover:underline"
              >
                Back to Sign In
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
