"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  LayoutDashboard,
  Brain,
  Bell,
  HeartHandshake,
  ShieldAlert,
  Sparkles,
  BookOpen,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { isLoggedIn, isLoaded } = useAuth();
  const { t } = useLanguage();

  const authTabs = [
    {
      name: t("nav_dashboard") || "Home",
      href: "/dashboard",
      icon: LayoutDashboard,
      isSos: false,
    },
    {
      name: t("nav_games") || "Games",
      href: "/games",
      icon: Brain,
      isSos: false,
    },
    {
      name: t("nav_reminders") || "Reminders",
      href: "/reminders",
      icon: Bell,
      isSos: false,
    },
    {
      name: t("nav_caregiver") || "Care",
      href: "/caregiver",
      icon: HeartHandshake,
      isSos: false,
    },
    {
      name: "SOS",
      href: "/emergency",
      icon: ShieldAlert,
      isSos: true,
    },
  ];

  const guestTabs = [
    {
      name: t("nav_home") || "Home",
      href: "/",
      icon: Home,
      isSos: false,
    },
    {
      name: t("nav_features") || "Features",
      href: "/features",
      icon: Sparkles,
      isSos: false,
    },
    {
      name: t("nav_games") || "Games",
      href: "/games",
      icon: Brain,
      isSos: false,
    },
    {
      name: t("nav_blog") || "Blog",
      href: "/blog",
      icon: BookOpen,
      isSos: false,
    },
    {
      name: "SOS",
      href: "/emergency",
      icon: ShieldAlert,
      isSos: true,
    },
  ];

  const tabs = isLoaded && isLoggedIn ? authTabs : guestTabs;

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-xl border-t border-[#D5DFDC] shadow-[0_-4px_24px_rgba(11,83,75,0.08)] pb-[env(safe-area-inset-bottom)] print:hidden"
    >
      <div className="grid grid-cols-5 items-stretch max-w-xl mx-auto px-1.5 py-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive =
            tab.href === "/"
              ? pathname === "/"
              : pathname.startsWith(tab.href);

          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              className={`min-h-[54px] flex flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1.5 transition-colors cursor-pointer ${
                tab.isSos
                  ? isActive
                    ? "bg-red-600 text-white shadow-xs"
                    : "text-red-700 hover:bg-red-50"
                  : isActive
                  ? "bg-[#E6F4F1] text-[#0B534B] font-extrabold"
                  : "text-[#5A6A66] hover:text-[#0B534B] hover:bg-[#F6F8F7]"
              }`}
            >
              <Icon
                className={`w-5 h-5 shrink-0 ${
                  tab.isSos
                    ? isActive
                      ? "text-white"
                      : "text-red-600"
                    : isActive
                    ? "text-[#0B534B]"
                    : "text-[#5A6A66]"
                }`}
              />
              <span className="text-[11px] font-bold leading-tight truncate max-w-full">
                {tab.name}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
