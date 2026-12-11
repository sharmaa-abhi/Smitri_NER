"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { WifiOff, Zap, Download, X } from "lucide-react";
import { syncOfflineDataWithServer } from "@/lib/offlineStorage";

interface PWAContextType {
  isOnline: boolean;
  isInstallable: boolean;
  installApp: () => void;
  syncNow: () => Promise<void>;
  isSyncing: boolean;
}

const PWAContext = createContext<PWAContextType>({
  isOnline: true,
  isInstallable: false,
  installApp: () => {},
  syncNow: async () => {},
  isSyncing: false,
});

export function PWAProvider({ children }: { children: React.ReactNode }) {
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [showSyncSuccess, setShowSyncSuccess] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    setIsOnline(navigator.onLine);

    // Register Service Worker
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      window.addEventListener("load", () => {
        navigator.serviceWorker
          .register("/sw.js")
          .then((reg) => console.log("Service Worker registered with scope:", reg.scope))
          .catch((err) => console.warn("Service Worker registration failed:", err));
      });
    }

    const handleOnline = async () => {
      setIsOnline(true);
      setIsSyncing(true);
      try {
        const { syncedCount } = await syncOfflineDataWithServer();
        if (syncedCount > 0) {
          setShowSyncSuccess(true);
          setTimeout(() => setShowSyncSuccess(false), 4000);
        }
      } catch (err) {
        console.warn("Auto sync failed:", err);
      } finally {
        setIsSyncing(false);
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    // Install prompt handler
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const installApp = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setIsInstallable(false);
      setDeferredPrompt(null);
    }
  };

  const syncNow = async () => {
    if (!isOnline) return;
    setIsSyncing(true);
    try {
      const { syncedCount } = await syncOfflineDataWithServer();
      if (syncedCount > 0) {
        setShowSyncSuccess(true);
        setTimeout(() => setShowSyncSuccess(false), 3000);
      }
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <PWAContext.Provider value={{ isOnline, isInstallable, installApp, syncNow, isSyncing }}>
      {/* Offline Alert Banner */}
      {!isOnline && (
        <div className="bg-[#D97706] text-white px-4 py-2 text-center text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-sm sticky top-0 z-[60]">
          <WifiOff className="w-4 h-4 animate-bounce flex-shrink-0" />
          <span>
            Offline Mode Active — You can continue playing games! Scores and reminders will automatically save on this device.
          </span>
        </div>
      )}

      {/* Online Syncing Toast */}
      {showSyncSuccess && (
        <div className="fixed top-[max(4.5rem,calc(env(safe-area-inset-top)+4rem))] right-3 left-3 sm:left-auto sm:right-6 z-[70] bg-[#0B534B] text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 animate-slide-up border border-[#10B981]/30 sm:max-w-sm">
          <Zap className="w-5 h-5 text-[#10B981] shrink-0" />
          <div className="text-sm flex-1 min-w-0">
            <div className="font-bold">Back Online & Synced!</div>
            <div className="text-xs text-[#E6F4F1]">Your offline scores have been safely uploaded to your profile.</div>
          </div>
          <button 
            type="button" 
            onClick={() => setShowSyncSuccess(false)}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#E6F4F1] hover:text-white transition-colors shrink-0"
            aria-label="Dismiss sync notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Install Prompt for Android/Mobile Seniors */}
      {isInstallable && (
        <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-6 left-3 right-16 sm:right-auto z-[70] bg-white border-2 border-[#0B534B]/30 p-3 sm:p-4 rounded-2xl shadow-2xl flex items-center gap-2.5 sm:gap-3 sm:max-w-sm">
          <div className="w-10 h-10 rounded-xl bg-[#E6F4F1] flex items-center justify-center text-[#0B534B] flex-shrink-0">
            <Download className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs sm:text-sm font-bold text-[#111615] truncate">Install Smitri_NER App</div>
            <div className="text-[11px] text-[#5A6A66] truncate">Quick 1-tap access on home screen</div>
          </div>
          <button
            type="button"
            onClick={installApp}
            className="min-h-[44px] px-3.5 py-2 bg-[#0B534B] hover:bg-[#08433C] text-white text-xs font-bold rounded-xl shadow-sm transition-colors shrink-0"
          >
            Install
          </button>
          <button
            type="button"
            onClick={() => setIsInstallable(false)}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#5A6A66] hover:text-[#111615] transition-colors shrink-0"
            aria-label="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {children}
    </PWAContext.Provider>
  );
}

export function usePWA() {
  return useContext(PWAContext);
}
