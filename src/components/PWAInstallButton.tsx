import React, { useState } from "react";
import { Download, Share, X } from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        id="pwa-install-btn"
        className={`flex items-center gap-1.5 rounded-lg border border-[#000080]/20 dark:border-sky-500/30 bg-[#ECECFF] dark:bg-sky-950/50 text-[#000080] dark:text-sky-300 hover:bg-[#000080] hover:text-white dark:hover:bg-sky-600 dark:hover:text-white font-semibold transition-colors whitespace-nowrap shrink-0 ${
          compact ? "px-2.5 py-2 text-xs" : "px-3 py-2 text-xs"
        }`}
        title="Install EduSource App for faster offline access"
      >
        <Download className="w-3.5 h-3.5" />
        <span className={compact ? "hidden md:inline" : ""}>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          id="pwa-install-ios-btn"
          className="flex items-center gap-1.5 rounded-lg border border-[#000080]/20 dark:border-sky-500/30 bg-[#ECECFF] dark:bg-sky-950/50 px-2.5 py-2 text-xs font-semibold text-[#000080] dark:text-sky-300 whitespace-nowrap shrink-0"
          title="Add EduSource to your Home Screen"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Install</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Install EduSource on iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed list-decimal list-inside">
                <li>
                  Tap the <strong className="inline-flex items-center gap-1 text-slate-900 dark:text-white"><Share className="w-3 h-3" /> Share</strong> button in Safari.
                </li>
                <li>
                  Scroll down and tap <strong className="text-slate-900 dark:text-white">Add to Home Screen</strong>.
                </li>
                <li>
                  Launch <strong className="text-slate-900 dark:text-white">EduSource</strong> anytime for fast, offline-ready access.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-xl bg-[#000080] py-2.5 text-xs font-bold text-white"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
