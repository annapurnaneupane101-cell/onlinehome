"use client";

import { memo, useState, useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  PlusIcon,
  PhoneIcon,
  UserIcon,
  HomeIcon,
  BriefcaseIcon,
  WrenchScrewdriverIcon,
  ArrowRightOnRectangleIcon,
  BuildingOfficeIcon,
  Bars3Icon,
  XMarkIcon,
  ClipboardDocumentListIcon,
  ArrowRightEndOnRectangleIcon,
  UserPlusIcon,
  DevicePhoneMobileIcon,
} from "@heroicons/react/24/outline";
import { useAuth } from "@/contexts/AuthContext";
import { useLocale } from "@/contexts/LocaleContext";
import { extractLocaleFromPath } from "@/lib/locale";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import LocationChip from "@/components/LocationChip";
import TextScaleToggle from "@/components/TextScaleToggle";
import PortalHandoffLink from "@/components/PortalHandoffLink";
import logo from "../../public/logo.png";

/* ------------------------ Compact Avatar Dropdown ------------------------ */
const AvatarDropdown = ({ trigger, children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="flex items-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 cursor-pointer"
        aria-label="Account menu"
        aria-expanded={isOpen}
      >
        {trigger}
      </button>
      {isOpen && (
        <div
          className="absolute right-0 mt-2.5 w-56 rounded-2xl bg-white shadow-xl border border-slate-200/90 py-1.5 z-50"
          onClick={() => setIsOpen(false)}
        >
          {children}
        </div>
      )}
    </div>
  );
};

/* ------------------------ Unified Navigation Drawer (Desktop & Mobile) ------------------------ */
const NavDrawer = ({
  isOpen,
  onClose,
  user,
  profile,
  handleLogout,
  openAuthModal,
}) => {
  const { dict, localizePath } = useLocale();
  const sidebarRef = useRef(null);
  const isAuthenticated = !!user;
  const [isPwaStandalone, setIsPwaStandalone] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean(window.navigator?.standalone) ||
      window.localStorage.getItem("onlinehome_pwa_installed") === "1";
    setIsPwaStandalone(standalone);
    const onInstalled = () => setIsPwaStandalone(true);
    window.addEventListener("appinstalled", onInstalled);
    return () => window.removeEventListener("appinstalled", onInstalled);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  const getUserInitials = () => {
    const fullName =
      profile?.full_name ||
      user?.user_metadata?.full_name ||
      user?.email?.split("@")[0] ||
      "";
    const nameParts = fullName.trim().split(" ");
    if (nameParts.length >= 2) {
      return (
        nameParts[0].charAt(0) + nameParts[nameParts.length - 1].charAt(0)
      ).toUpperCase();
    } else if (nameParts.length === 1 && nameParts[0].length >= 2) {
      return nameParts[0].substring(0, 2).toUpperCase();
    }
    return "U";
  };

  const getDisplayName = () =>
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "User";

  const getAvatarImage = () =>
    profile?.avatar_url ||
    user?.user_metadata?.avatar_url ||
    user?.user_metadata?.picture ||
    null;

  return (
    <>
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-slate-950/50 backdrop-blur-[2px] z-[1050] transition-opacity duration-200 ${
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Slide-over Drawer */}
      <aside
        ref={sidebarRef}
        aria-label={dict.nav.menu}
        className={`fixed top-0 right-0 h-full w-80 max-w-[88vw] bg-white shadow-2xl z-[1060] transform transition-transform duration-250 ease-out flex flex-col ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <Image
              src={logo || "/placeholder.svg"}
              width={28}
              height={28}
              alt="OnlineHome"
              className="object-contain"
            />
            <span className="text-base font-extrabold text-emerald-800 tracking-tight">
              {dict.nav.menu}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors cursor-pointer"
            aria-label="Close menu"
          >
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
          {/* Language Switcher */}
          <div className="flex items-center justify-between rounded-2xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              {dict.common.language}
            </span>
            <LocaleSwitcher showIcon={false} />
          </div>

          {/* Location Selector */}
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider shrink-0">
              {dict.location.currentLocation}
            </span>
            <LocationChip compact />
          </div>

          {/* Account Card / Sign In & Sign Up */}
          {isAuthenticated ? (
            <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/80 p-3.5 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center overflow-hidden shrink-0">
                  {getAvatarImage() ? (
                    <Image
                      src={getAvatarImage() || "/placeholder.svg"}
                      width={44}
                      height={44}
                      alt={getDisplayName()}
                      className="object-cover w-full h-full"
                    />
                  ) : (
                    <span className="text-emerald-800 font-extrabold text-sm">
                      {getUserInitials()}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {getDisplayName()}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {user?.email || profile?.user_role || "User"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-1 pt-1 border-t border-emerald-200/70">
                <Link
                  href={localizePath("/user")}
                  onClick={onClose}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-white transition-colors"
                >
                  <UserIcon className="w-4 h-4 text-emerald-700" />
                  <span>{dict.nav.profile}</span>
                </Link>
                <Link
                  href={localizePath("/user/my-listing")}
                  onClick={onClose}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-white transition-colors"
                >
                  <HomeIcon className="w-4 h-4 text-emerald-700" />
                  <span>{dict.nav.myListings}</span>
                </Link>
                <Link
                  href={localizePath("/mistri-sewa")}
                  onClick={onClose}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-white transition-colors"
                >
                  <ClipboardDocumentListIcon className="w-4 h-4 text-cyan-700" />
                  <span>{dict.nav.myBookings}</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-slate-50 border border-slate-200/90 p-3.5 space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
                {dict.nav.account}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    openAuthModal({ mode: "signin" });
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-700 bg-white px-3 py-2.5 text-xs font-bold text-emerald-800 hover:bg-emerald-50 transition-colors cursor-pointer"
                >
                  <ArrowRightEndOnRectangleIcon className="w-4 h-4" />
                  <span>{dict.nav.login}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    openAuthModal({ mode: "signup" });
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 px-3 py-2.5 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer"
                >
                  <UserPlusIcon className="w-4 h-4" />
                  <span>{dict.nav.signup}</span>
                </button>
              </div>
            </div>
          )}

          {/* Primary Navigation Links */}
          <nav className="space-y-1.5">
            <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2.5 mb-1">
              {dict.brand.onlinehome}
            </h3>
            <Link
              href={localizePath("/all-properties")}
              onClick={onClose}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-900 transition-colors"
            >
              <BuildingOfficeIcon className="w-5 h-5 text-emerald-700 shrink-0" />
              <span>{dict.nav.allProperties}</span>
            </Link>
            <Link
              href={localizePath("/add-new-listing")}
              onClick={onClose}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-900 transition-colors"
            >
              <PlusIcon className="w-5 h-5 text-emerald-700 shrink-0" />
              <span>{dict.nav.postProperty}</span>
            </Link>
            <Link
              href={localizePath("/request-property")}
              onClick={onClose}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-emerald-50 hover:text-emerald-900 transition-colors"
            >
              <HomeIcon className="w-5 h-5 text-emerald-700 shrink-0" />
              <span>{dict.nav.requestProperty}</span>
            </Link>
            <Link
              href={localizePath("/mistri-sewa")}
              onClick={onClose}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold bg-cyan-50/80 text-cyan-950 hover:bg-cyan-100 transition-colors"
            >
              <WrenchScrewdriverIcon className="w-5 h-5 text-cyan-700 shrink-0" />
              <span>{dict.nav.maintenance}</span>
            </Link>

            <div className="pt-2">
              <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2.5 mb-1">
                {dict.brand.jobsewa}
              </h3>
              <PortalHandoffLink
                targetPath="/"
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold bg-slate-100/90 text-[#0d3056] hover:bg-slate-200/80 transition-colors"
              >
                <BriefcaseIcon className="w-5 h-5 text-[#0d3056] shrink-0" />
                <span>{dict.switcher.jobsTitle}</span>
              </PortalHandoffLink>
              <PortalHandoffLink
                targetPath="/hire"
                className="mt-1.5 flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold bg-[#0d3056] text-white hover:bg-[#134074] transition-colors"
              >
                <PlusIcon className="w-5 h-5 text-amber-300 shrink-0 stroke-[2.5]" />
                <span>{dict.nav.postJob}</span>
              </PortalHandoffLink>
            </div>
          </nav>

          {/* Quick Actions (Install Official App + Call Us) */}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2.5">
              {dict.nav.quickActions}
            </h3>
            {!isPwaStandalone && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (typeof window !== "undefined") {
                    window.dispatchEvent(
                      new CustomEvent("onlinehome:open-pwa-install"),
                    );
                  }
                }}
                className="flex w-full items-center gap-3 px-3 py-2.5 rounded-xl bg-gradient-to-r from-[#064e3b] to-[#0f5132] text-white hover:from-[#047857] hover:to-[#065f46] shadow-xs transition-all cursor-pointer text-left"
              >
                <DevicePhoneMobileIcon className="w-5 h-5 text-amber-300 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold leading-tight truncate">
                    {dict.pwa.menuInstallCta}
                  </p>
                  <p className="text-[11px] text-emerald-100 leading-tight truncate">
                    {dict.pwa.menuInstallSub}
                  </p>
                </div>
              </button>
            )}
            <a
              href="tel:+9779851331644"
              onClick={onClose}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <PhoneIcon className="w-5 h-5 text-emerald-700 shrink-0" />
              <span>{dict.nav.callUsFull}</span>
            </a>
          </div>
        </div>

        {/* Footer Logout */}
        {isAuthenticated && (
          <div className="p-4 border-t border-slate-200">
            <button
              type="button"
              onClick={() => {
                handleLogout();
                onClose();
              }}
              className="flex items-center justify-center gap-2 w-full px-3 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-sm transition-colors cursor-pointer"
            >
              <ArrowRightOnRectangleIcon className="w-5 h-5" />
              <span>{dict.nav.logout}</span>
            </button>
          </div>
        )}
      </aside>
    </>
  );
};

/* ------------------------ Main Header ------------------------ */
const Header = memo(function Header() {
  const pathname = usePathname();
  const { user, profile, signOut, openAuthModal } = useAuth();
  const { dict, localizePath } = useLocale();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isAuthenticated = !!user;
  const { strippedPath } = extractLocaleFromPath(pathname || "/");
  const hideMobilePostRow =
    strippedPath === "/add-new-listing" ||
    strippedPath.startsWith("/add-new-listing/");

  const handleLogout = async () => {
    await signOut();
    window.location.href = localizePath("/");
  };

  const getUserInitials = () => {
    const fullName =
      profile?.full_name ||
      user?.user_metadata?.full_name ||
      user?.email?.split("@")[0] ||
      "";
    const nameParts = fullName.trim().split(" ");
    if (nameParts.length >= 2) {
      return (
        nameParts[0].charAt(0) + nameParts[nameParts.length - 1].charAt(0)
      ).toUpperCase();
    } else if (nameParts.length === 1 && nameParts[0].length >= 2) {
      return nameParts[0].substring(0, 2).toUpperCase();
    }
    return "U";
  };

  const getDisplayName = () =>
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "User";

  const getAvatarImage = () =>
    profile?.avatar_url ||
    user?.user_metadata?.avatar_url ||
    user?.user_metadata?.picture ||
    null;

  const renderAvatarCircle = (size = 36) => (
    <div
      className="rounded-full bg-emerald-100 border-2 border-emerald-600/30 flex items-center justify-center overflow-hidden shadow-xs"
      style={{ width: size, height: size }}
    >
      {getAvatarImage() ? (
        <Image
          src={getAvatarImage() || "/placeholder.svg"}
          width={size}
          height={size}
          alt={getDisplayName()}
          className="object-cover w-full h-full"
        />
      ) : (
        <span className="text-emerald-800 font-extrabold text-xs">
          {getUserInitials()}
        </span>
      )}
    </div>
  );

  return (
    <>
      <header className="onlinehome-shell oh-embed-hide sticky top-0 z-[1000] w-full bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
        {/* ================= DESKTOP HEADER (lg+) ================= */}
        <div className="hidden lg:flex h-[80px] max-w-7xl mx-auto px-4 xl:px-8 items-center justify-between gap-3">
          {/* Left: Brand Logo */}
          <Link
            href={localizePath("/")}
            prefetch={false}
            className="flex items-center gap-2.5 group shrink-0"
          >
            <Image
              src={logo || "/placeholder.svg"}
              width={40}
              height={40}
              alt="OnlineHome"
              priority
              className="object-contain transition-transform duration-200 group-hover:scale-105"
            />
            <div className="flex flex-col">
              <span className="font-extrabold text-emerald-800 text-xl xl:text-[22px] leading-none tracking-tight">
                OnlineHome
              </span>
              <span className="text-[11px] text-emerald-700/90 font-semibold tracking-wide mt-0.5">
                बर्षौं बर्षको बलियो सम्बन्ध
              </span>
            </div>
          </Link>

          {/* Center: Clean Prominent Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-1 xl:gap-2"
          >
            <Link
              href={localizePath("/all-properties")}
              prefetch={false}
              className="inline-flex items-center gap-2 rounded-xl px-3 xl:px-4 py-2.5 text-[15px] xl:text-base font-extrabold text-slate-800 hover:bg-emerald-50 hover:text-emerald-800 transition-colors whitespace-nowrap"
            >
              <BuildingOfficeIcon className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{dict.nav.properties}</span>
            </Link>

            <Link
              href={localizePath("/mistri-sewa")}
              prefetch={false}
              className="inline-flex items-center gap-2 rounded-xl px-3 xl:px-4 py-2.5 text-[15px] xl:text-base font-extrabold text-slate-800 hover:bg-cyan-50 hover:text-cyan-800 transition-colors whitespace-nowrap"
            >
              <WrenchScrewdriverIcon className="w-5 h-5 text-cyan-600 shrink-0" />
              <span>{dict.nav.maintenance}</span>
            </Link>

            <PortalHandoffLink
              targetPath="/"
              className="inline-flex items-center gap-2 rounded-xl px-3 xl:px-4 py-2.5 text-[15px] xl:text-base font-extrabold text-slate-800 hover:bg-slate-100 hover:text-[#0d3056] transition-colors whitespace-nowrap"
            >
              <BriefcaseIcon className="w-5 h-5 text-[#0d3056] shrink-0" />
              <span>{dict.nav.jobs}</span>
            </PortalHandoffLink>
          </nav>

          {/* Right: Location + Text Size + Language Pill + Prominent Post CTAs + Sign In / Avatar + ☰ Drawer */}
          <div className="flex items-center gap-2 xl:gap-2.5 shrink-0">
            <LocationChip />
            <TextScaleToggle />
            <LocaleSwitcher compact />

            <Link
              href={localizePath("/add-new-listing")}
              prefetch={false}
              className="animate-post-property inline-flex items-center justify-center gap-2 h-11 xl:h-12 px-4 xl:px-5 rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white font-extrabold text-[15px] xl:text-base shadow-md ring-1 ring-emerald-400/40 transition-all whitespace-nowrap"
            >
              <PlusIcon className="w-5 h-5 stroke-[2.75] shrink-0" />
              <span>{dict.nav.postProperty}</span>
            </Link>

            <PortalHandoffLink
              targetPath="/hire"
              className="animate-post-job inline-flex items-center justify-center gap-2 h-11 xl:h-12 px-4 xl:px-5 rounded-xl bg-[#0d3056] hover:bg-[#134074] active:scale-[0.98] text-white font-extrabold text-[15px] xl:text-base shadow-md border-2 border-amber-400/60 transition-all whitespace-nowrap"
            >
              <PlusIcon className="w-5 h-5 text-amber-300 stroke-[2.75] shrink-0" />
              <span>{dict.nav.postJob}</span>
            </PortalHandoffLink>

            {!isAuthenticated && (
              <button
                type="button"
                onClick={() => openAuthModal({ mode: "signin" })}
                className="inline-flex items-center justify-center gap-1.5 h-11 px-4 rounded-xl border-2 border-emerald-700/30 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-extrabold text-[15px] transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowRightEndOnRectangleIcon className="w-5 h-5 text-emerald-700 shrink-0" />
                <span>{dict.nav.login}</span>
              </button>
            )}

            {/* Compact Avatar only when already signed in */}
            {isAuthenticated && (
              <AvatarDropdown trigger={renderAvatarCircle(38)}>
                <div className="px-4 py-2.5 border-b border-slate-100">
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {getDisplayName()}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {user?.email}
                  </p>
                </div>
                <div className="py-1">
                  <Link
                    href={localizePath("/user")}
                    prefetch={false}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <UserIcon className="w-4 h-4 text-emerald-700" />
                    <span>{dict.nav.profile}</span>
                  </Link>
                  <Link
                    href={localizePath("/user/my-listing")}
                    prefetch={false}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <HomeIcon className="w-4 h-4 text-emerald-700" />
                    <span>{dict.nav.myListings}</span>
                  </Link>
                  <Link
                    href={localizePath("/mistri-sewa")}
                    prefetch={false}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <ClipboardDocumentListIcon className="w-4 h-4 text-cyan-700" />
                    <span>{dict.nav.myBookings}</span>
                  </Link>
                </div>
                <div className="border-t border-slate-100 pt-1">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <ArrowRightOnRectangleIcon className="w-4 h-4" />
                    <span>{dict.nav.logout}</span>
                  </button>
                </div>
              </AvatarDropdown>
            )}

            {/* Hamburger Menu Button (Always available on Desktop for Sign In/Up, Call Us & Account) */}
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex items-center justify-center h-11 w-11 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer"
              aria-label={dict.nav.menu}
            >
              <Bars3Icon className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* ================= MOBILE / TABLET SLIM STICKY TOP BAR (<lg) ================= */}
        <div className="lg:hidden flex justify-between items-center h-[58px] px-3 sm:px-5 gap-2">
          <Link
            href={localizePath("/")}
            prefetch={false}
            className="flex items-center gap-2 min-w-0"
          >
            <Image
              src={logo || "/placeholder.svg"}
              width={32}
              height={32}
              alt="OnlineHome"
              priority
              className="object-contain w-8 h-8 shrink-0"
            />
            <div className="min-w-0">
              <span className="block font-extrabold text-emerald-800 text-base sm:text-lg leading-none tracking-tight truncate">
                OnlineHome
              </span>
              <span className="block text-[10px] text-emerald-700/90 font-semibold tracking-wide mt-0.5 truncate">
                बर्षौं बर्षको बलियो सम्बन्ध
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-1.5 shrink-0">
            <TextScaleToggle />
            <LocaleSwitcher compact showIcon={false} />
            {isAuthenticated && (
              <Link
                href={localizePath("/user")}
                prefetch={false}
                aria-label={dict.nav.profile}
              >
                {renderAvatarCircle(34)}
              </Link>
            )}
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex items-center justify-center h-9.5 w-9.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer"
              aria-label={dict.nav.menu}
            >
              <Bars3Icon className="w-5.5 h-5.5" />
            </button>
          </div>
        </div>

        {/* ================= MOBILE / TABLET STICKY ROW 2: ALWAYS-VISIBLE POST CTAs (<lg) ================= */}
        {!hideMobilePostRow && (
          <div
            role="region"
            aria-label="Quick post actions"
            className="lg:hidden border-t border-slate-200/80 bg-white/98 px-3 sm:px-5 py-2"
          >
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href={localizePath("/add-new-listing")}
                prefetch={false}
                className="inline-flex items-center justify-center gap-2.5 min-h-[54px] px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white shadow-md ring-1 ring-emerald-400/40 transition-all"
              >
                <span className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-lg bg-white/20">
                  <PlusIcon className="w-5 h-5 stroke-[2.75]" />
                </span>
                <span className="flex flex-col text-left leading-[1.12]">
                  <span className="text-[12.5px] sm:text-sm font-extrabold text-emerald-100">
                    Post
                  </span>
                  <span className="text-[15px] sm:text-base font-black text-white">
                    Property
                  </span>
                </span>
              </Link>

              <PortalHandoffLink
                targetPath="/hire"
                className="animate-post-job inline-flex items-center justify-center gap-2.5 min-h-[54px] px-3 py-1.5 rounded-xl bg-[#0d3056] hover:bg-[#134074] active:scale-[0.98] text-white shadow-md border border-amber-400/60 transition-all"
              >
                <span className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-lg bg-amber-400/20">
                  <BriefcaseIcon className="w-5 h-5 text-amber-300 stroke-[2.25]" />
                </span>
                <span className="flex flex-col text-left leading-[1.12]">
                  <span className="text-[12.5px] sm:text-sm font-extrabold text-amber-200">
                    Post
                  </span>
                  <span className="text-[15px] sm:text-base font-black text-white">
                    Job
                  </span>
                </span>
              </PortalHandoffLink>
            </div>
          </div>
        )}
      </header>

      {/* Slide-over Navigation Drawer */}
      <NavDrawer
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        user={user}
        profile={profile}
        handleLogout={handleLogout}
        openAuthModal={openAuthModal}
      />
    </>
  );
});

export default Header;
