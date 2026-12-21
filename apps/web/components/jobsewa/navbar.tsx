import { JobLink as Link } from "@/components/jobsewa/portal-link";
import Image from "next/image";
import { cookies, headers } from "next/headers";
import { Plus } from "lucide-react";
import { getCurrentUser } from "@/actions/auth";
import { withBasePath } from "@/lib/jobsewa/utils";
import { isJobSewaHost } from "@/lib/jobsewa/routes";
import { MobileNav } from "@/components/jobsewa/mobile-nav";
import { NavbarLinks } from "@/components/jobsewa/navbar-links";
import { WhatsAppLeadCapture } from "@/components/jobsewa/jobs/whatsapp-lead-capture";
import UserAvatarMenu from "@/components/jobsewa/user-avatar-menu";
import { PhoneOnboardingModal } from "@/components/jobsewa/auth/phone-onboarding-modal";
import { RoleOnboardingGate } from "@/components/jobsewa/role-onboarding-gate";
import { NavbarRoleSwitcher } from "@/components/jobsewa/navbar-role-switcher";
import { JobSewaMobileStickyHeaderRow } from "@/components/jobsewa/mobile-sticky-post-dock";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import LocationChip from "@/components/LocationChip";
import TextScaleToggle from "@/components/TextScaleToggle";

export default async function Navbar() {
  const [user, cookieStore, headerStore] = await Promise.all([
    getCurrentUser(),
    cookies(),
    headers(),
  ]);
  const visitorMode = cookieStore.get("jobsewa_visitor_mode")?.value || null;
  const reqHost = (
    headerStore.get("x-forwarded-host") ||
    headerStore.get("host") ||
    ""
  )
    .toLowerCase()
    .split(":")[0];
  const isJobSewaDomain = isJobSewaHost(reqHost);
  const propertiesHref = isJobSewaDomain
    ? process.env.NEXT_PUBLIC_DOMAIN_URL || "https://onlinehome.com.np"
    : process.env.NEXT_PUBLIC_ROOMSEWA_URL || "/";

  const currentMode: "employer" | "employee" =
    user?.role === "employer" || (!user && visitorMode === "employer")
      ? "employer"
      : "employee";

  const postJobHref = "/jobs/hire";

  return (
    <header className="sticky top-0 z-[1000] bg-[#0d3056] border-b border-[#143e6f] shadow-md">
      <RoleOnboardingGate
        initialVisitorMode={visitorMode}
        isLoggedIn={Boolean(user)}
      />
      <div className="container mx-auto max-w-7xl px-2.5 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-2 sm:gap-4 min-w-0">
        {/* Left: Hamburger Menu (mobile only) + Logo */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 min-w-0">
          <MobileNav user={user} propertiesHref={propertiesHref} />

          <Link
            href="/jobs"
            className="flex items-center shrink-0 group focus-visible:outline-none py-1"
            aria-label="Job Sewa Home"
          >
            <div className="relative h-11 sm:h-15 md:h-16 w-auto aspect-[111/87] shrink-0 transition-transform duration-200 group-hover:scale-[1.02]">
              <Image
                src={withBasePath("/jobsewa-logo@3x.png")}
                alt="Job Sewa"
                fill
                sizes="(max-width: 640px) 110px, (max-width: 1024px) 150px, 175px"
                className="object-contain"
                priority
              />
            </div>
          </Link>
        </div>

        {/* Medium and Large screens: Navigation Links (Reactive Client Component) */}
        <NavbarLinks
          propertiesHref={propertiesHref}
          isEmployer={user?.role === "employer"}
          showAdmin={Boolean(user?.isAdmin || user?.isSupportAdmin)}
          showAgent={Boolean(user?.isAgent || user?.isAdmin || user?.isSupportAdmin)}
        />

        {/* Right Action Buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 md:gap-3 shrink-0">
          {/* Exact Location Selector */}
          <div className="hidden sm:block">
            <LocationChip variant="dark" compact />
          </div>

          {/* Anti-distortion Display Text Size Switcher */}
          <TextScaleToggle variant="dark" />

          {/* Prominent Language Switcher */}
          <LocaleSwitcher compact variant="dark" showIcon={false} />

          {/* Easy 1-Tap Role Switcher (Employer ⇄ Employee) */}
          <NavbarRoleSwitcher
            currentMode={currentMode}
            isLoggedIn={Boolean(user)}
          />

          {/* Post Job Button — Desktop sticky navbar (same size, sparkling shimmer, always English) */}
          <Link
            href={postJobHref}
            className="hidden md:inline-flex animate-post-job items-center justify-center gap-2 h-11 sm:h-12 px-4 sm:px-6 md:px-7 rounded-xl bg-[#d62633] hover:bg-[#bd1c2b] active:scale-[0.98] text-white font-extrabold text-sm sm:text-base tracking-wide shadow-lg transition-all duration-150 shrink-0 whitespace-nowrap ring-2 ring-white/30"
          >
            <Plus className="w-4.5 h-4.5 sm:w-5 sm:h-5 stroke-[3] shrink-0" />
            <span>Post Job</span>
          </Link>

          {/* Circular Profile Photo Dropdown at top-right when logged in (mobile & desktop) */}
          {user && <UserAvatarMenu user={user} />}

          <WhatsAppLeadCapture initialUser={user} />
          <PhoneOnboardingModal user={user} />
        </div>
      </div>

      {/* Mobile Sticky Row 2: Full-width "+ Post Jobs" directly inside sticky top navbar */}
      <JobSewaMobileStickyHeaderRow />
    </header>
  );
}
