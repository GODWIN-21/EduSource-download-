import React, { useState, useEffect } from "react";
import { PageView } from "../types";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import {
  Sun,
  Moon,
  Search,
  User,
  Menu,
  X,
  Bookmark,
  LayoutDashboard,
  ShieldAlert,
  LogOut,
  GraduationCap,
} from "lucide-react";
import { motion } from "motion/react";
import { PWAInstallButton } from "./PWAInstallButton";
import { ScrollProgressBar } from "./MotionEffects";

interface HeaderProps {
  currentPage: PageView;
  setCurrentPage: (page: PageView) => void;
  onOpenSearch?: () => void;
  onOpenAuth?: (mode: "login" | "register") => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentPage,
  setCurrentPage,
  onOpenSearch,
  onOpenAuth,
}) => {
  const { theme, toggleTheme } = useTheme();
  const { user, isAdminVerified, openAuthModal, logout, favorites } = useAuth();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const rawNavItems: {
    label: string;
    page: PageView;
    roleRequired?: "teacher" | "admin";
  }[] = [
    { label: "Home", page: "home" },
    { label: "Services", page: "services" },
    { label: "Resources", page: "resources" },
    { label: "Teacher Page", page: "teacher-dashboard", roleRequired: "teacher" },
    { label: "Admin Page", page: "admin-dashboard", roleRequired: "admin" },
    { label: "Contact", page: "contact" },
    { label: "About", page: "about" },
  ];

  const navItems = rawNavItems.filter((item) => {
    if (!item.roleRequired) return true;
    if (item.roleRequired === "admin") return isAdminVerified;
    return user?.role === item.roleRequired;
  });

  const triggerSignIn = () => {
    if (onOpenAuth) {
      onOpenAuth("login");
    } else {
      openAuthModal();
    }
  };

  const handleSignOut = () => {
    logout();
    setIsUserDropdownOpen(false);
    setIsMobileMenuOpen(false);
    if (
      currentPage === "teacher-dashboard" ||
      currentPage === "admin-dashboard"
    ) {
      setCurrentPage("home");
    }
  };

  const isOverDarkHero = currentPage === "home" && !isScrolled;

  return (
    <>
      <ScrollProgressBar />
      <header className="fixed top-0 left-0 right-0 z-50">
        {/* Primary Navigation Row */}
        <div
          className={`transition-all duration-300 ${
            isOverDarkHero
              ? "bg-[#061226]/70 backdrop-blur-xl border-b border-white/[0.08] py-3.5"
              : isScrolled
              ? "bg-white/95 dark:bg-[#071022]/95 backdrop-blur-xl border-b border-slate-200/90 dark:border-slate-800 py-3 shadow-xs"
              : "bg-white/95 dark:bg-[#071022]/95 backdrop-blur-md border-b border-slate-100 dark:border-slate-800/80 py-3.5"
          }`}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between gap-6">
              {/* Brand Zone */}
              <button
                onClick={() => setCurrentPage("home")}
                className="flex items-center gap-2.5 shrink-0 focus:outline-none group cursor-pointer"
                id="brand-logo-btn"
                aria-label="EduSource Home"
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shadow-xs group-hover:scale-105 transition-all ${
                    isOverDarkHero
                      ? "bg-white/10 border border-white/15 text-white"
                      : "bg-[#0B2347] text-white"
                  }`}
                >
                  <GraduationCap className="w-5 h-5 text-amber-400" />
                </div>
                <span
                  className={`text-xl font-extrabold tracking-tight transition-colors ${
                    isOverDarkHero ? "text-white" : "text-[#0B2347] dark:text-white"
                  }`}
                >
                  EduSource<span className="text-amber-500">.</span>
                </span>
              </button>

              {/* Desktop Navigation */}
              <nav className="hidden lg:flex items-center gap-6">
                {navItems.map((item) => {
                  const isActive = currentPage === item.page;
                  return (
                    <button
                      key={item.page}
                      onClick={() => setCurrentPage(item.page)}
                      id={`nav-link-${item.page}`}
                      className={`relative text-sm transition-colors whitespace-nowrap shrink-0 py-1 cursor-pointer ${
                        isActive
                          ? isOverDarkHero
                            ? "text-white font-semibold"
                            : "text-[#0B2347] dark:text-sky-400 font-semibold"
                          : isOverDarkHero
                          ? "text-slate-300 hover:text-white font-medium"
                          : "text-slate-600 dark:text-slate-300 hover:text-[#0B2347] dark:hover:text-white font-medium"
                      }`}
                    >
                      {item.label}
                      {isActive && (
                        <motion.span
                          layoutId="header-active-underline"
                          transition={{ type: "spring", stiffness: 400, damping: 32 }}
                          className={`absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full ${
                            isOverDarkHero ? "bg-amber-400" : "bg-[#0B2347] dark:bg-sky-400"
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </nav>

              {/* Right Controls */}
              <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                <button
                  onClick={onOpenSearch || (() => setCurrentPage("resources"))}
                  id="header-search-btn"
                  className={`px-2.5 py-2 rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                    isOverDarkHero
                      ? "text-slate-200 hover:bg-white/10"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                  title="Quick Search (Ctrl+K)"
                  aria-label="Quick Search Resources"
                >
                  <Search className="w-4 h-4" />
                  <span
                    className={`hidden xl:inline-block text-[11px] font-mono rounded px-1.5 py-0.5 leading-none border ${
                      isOverDarkHero
                        ? "text-slate-300 border-white/20"
                        : "text-slate-400 border-slate-200 dark:border-slate-700"
                    }`}
                  >
                    Ctrl+K
                  </span>
                </button>

                <PWAInstallButton compact />

                <button
                  onClick={toggleTheme}
                  id="header-theme-toggle"
                  className={`p-2 rounded-lg transition-colors cursor-pointer ${
                    isOverDarkHero
                      ? "text-slate-200 hover:bg-white/10"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                  title={theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
                  aria-label="Toggle Color Theme"
                >
                  {theme === "light" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                </button>

              {user ? (
                <div className="relative">
                  <button
                    onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
                    id="header-user-menu-btn"
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
                  >
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-6 h-6 rounded-lg object-cover"
                    />
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 hidden sm:inline-block max-w-[110px] truncate">
                      {user.name}
                    </span>
                  </button>

                  {isUserDropdownOpen && (
                    <div
                      className="absolute right-0 mt-2 w-64 rounded-2xl bg-white dark:bg-slate-900 shadow-xl border border-slate-200 dark:border-slate-800 py-2 z-50"
                      id="user-dropdown-panel"
                    >
                      <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 space-y-0.5">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {user.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {user.email}
                        </p>
                        <p className="text-[11px] font-semibold text-[#000080] dark:text-sky-400 capitalize pt-1">
                          {user.role} Account
                        </p>
                      </div>

                      <div className="py-1">
                        {user.role === "teacher" && (
                          <>
                            <button
                              onClick={() => {
                                setCurrentPage("teacher-dashboard");
                                setIsUserDropdownOpen(false);
                              }}
                              className="w-full text-left px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5"
                            >
                              <LayoutDashboard className="w-4 h-4 text-[#000080] dark:text-sky-400" />
                              Teacher Page
                            </button>
                            <button
                              onClick={() => {
                                setCurrentPage("teacher-dashboard");
                                setIsUserDropdownOpen(false);
                              }}
                              className="w-full text-left px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between"
                            >
                              <span className="flex items-center gap-2.5">
                                <Bookmark className="w-4 h-4 text-amber-500" /> Saved Resources
                              </span>
                              <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                                {favorites.length}
                              </span>
                            </button>
                          </>
                        )}

                        {isAdminVerified && (
                          <button
                            onClick={() => {
                              setCurrentPage("admin-dashboard");
                              setIsUserDropdownOpen(false);
                            }}
                            className="w-full text-left px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5"
                          >
                            <ShieldAlert className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                            Admin Page
                          </button>
                        )}

                        <button
                          onClick={() => {
                            setIsUserDropdownOpen(false);
                            triggerSignIn();
                          }}
                          className="w-full text-left px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5"
                        >
                          <User className="w-4 h-4 text-slate-500" />
                          Switch Account / Role
                        </button>
                      </div>

                      <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
                        <button
                          onClick={handleSignOut}
                          className="w-full text-left px-4 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2.5"
                        >
                          <LogOut className="w-4 h-4" /> Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  onClick={triggerSignIn}
                  id="header-sign-in-btn"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-[#061226] rounded-lg text-xs font-bold transition-all hover:-translate-y-0.5 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <User className="w-3.5 h-3.5" /> Sign In
                </button>
              )}

              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                id="mobile-menu-toggle-btn"
                className={`lg:hidden p-2 rounded-lg transition-colors cursor-pointer ${
                  isOverDarkHero
                    ? "text-slate-200 hover:bg-white/10"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
                aria-label="Toggle Menu"
              >
                {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu — Strictly Role-Gated */}
      {isMobileMenuOpen && (
        <div
          className="lg:hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 pt-3 pb-5 space-y-1.5 shadow-xl"
          id="mobile-navigation-drawer"
        >
          {navItems.map((item) => (
            <button
              key={item.page}
              onClick={() => {
                setCurrentPage(item.page);
                setIsMobileMenuOpen(false);
              }}
              className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold ${
                currentPage === item.page
                  ? "bg-slate-100 dark:bg-sky-950/40 text-[#000080] dark:text-sky-400"
                  : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
      </header>
    </>
  );
};
