"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { createClient } from "@/utils/supabase/client";
import type { User, Session } from "@supabase/supabase-js";
import type { AuthMeDto, Capability } from "@onlinehome/schemas";
import {
  JustInTimeAuthModal,
  type AuthModalOptions,
} from "@/components/JustInTimeAuthModal";
import { MandatoryPhoneModal } from "@/components/MandatoryPhoneModal";
import { isJobSewaHost } from "@/lib/jobsewa/routes";

interface Profile {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  avatar_url?: string;
  email_verified: boolean;
  user_role: string;
  auth_provider: string;
  latitude?: number;
  longitude?: number;
  location_updated_at?: string;
  location_permission?: boolean;
  full_address?: string;
  created_at: string;
  updated_at: string;
}

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  authMe: AuthMeDto | null;
  capabilities: Capability[];
  hasCapability: (...caps: Capability[]) => boolean;
  loading: boolean;
  session: Session | null;
  signIn: (email: string, password: string) => Promise<{ data: any; error: any }>;
  signUp: (email: string, password: string, metadata?: any) => Promise<{ data: any; error: any }>;
  signOut: () => Promise<void>;
  signInWithOAuth: (
    provider: "google" | "facebook",
    nextPath?: string,
  ) => Promise<{ data: any; error: any }>;
  refreshProfile: () => Promise<void>;
  openAuthModal: (options?: AuthModalOptions) => void;
  closeAuthModal: () => void;
  requireAuth: (options?: AuthModalOptions) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const DEFAULT_AVATAR = "/logo.png";

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [authMe, setAuthMe] = useState<AuthMeDto | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [session, setSession] = useState<Session | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalOptions, setAuthModalOptions] = useState<AuthModalOptions>({});
  const isFetching = useRef(false);

  const supabase = useMemo(() => createClient(), []);

  const fetchUnifiedSessionData = useCallback(
    async (userId: string, currentUser: User) => {
      if (isFetching.current) return;
      isFetching.current = true;
      try {
        // Fetch unified capabilities + bridged profile from /api/v1/auth/me
        const meRes = await fetch("/api/v1/auth/me", { credentials: "include" }).catch(() => null);
        if (meRes?.ok) {
          const meJson = (await meRes.json()) as { ok: boolean; data?: AuthMeDto };
          if (meJson.ok && meJson.data) {
            setAuthMe(meJson.data);
          }
        }

        const { data } = await supabase
          .from("profiles")
          .select("*")
          .eq("user_id", userId)
          .maybeSingle();

        if (data) {
          setProfile(data as Profile);
        } else {
          setProfile({
            id: userId,
            user_id: userId,
            full_name:
              currentUser.user_metadata?.full_name ||
              currentUser.user_metadata?.name ||
              currentUser.email?.split("@")[0] ||
              "User",
            email: currentUser.email || "",
            avatar_url:
              currentUser.user_metadata?.avatar_url ||
              currentUser.user_metadata?.picture ||
              DEFAULT_AVATAR,
            email_verified: Boolean(currentUser.email_confirmed_at),
            user_role: "Buyer",
            auth_provider: currentUser.app_metadata?.provider || "email",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
        }
      } catch (err) {
        console.warn("[AuthContext] profile sync warning:", err);
      } finally {
        isFetching.current = false;
      }
    },
    [supabase],
  );

  const refreshProfile = useCallback(async () => {
    if (user?.id) {
      isFetching.current = false;
      await fetchUnifiedSessionData(user.id, user);
    }
  }, [fetchUnifiedSessionData, user]);

  useEffect(() => {
    let active = true;

    const init = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!active) return;
        const currentSession = data.session ?? null;
        setSession(currentSession);
        setUser(currentSession?.user ?? null);
        if (currentSession?.user) {
          await fetchUnifiedSessionData(currentSession.user.id, currentSession.user);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void init();

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession ?? null);
      setUser(nextSession?.user ?? null);
      if (nextSession?.user) {
        void fetchUnifiedSessionData(nextSession.user.id, nextSession.user);
      } else {
        setProfile(null);
        setAuthMe(null);
      }
      setLoading(false);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [fetchUnifiedSessionData, supabase]);

  // Strictly Email/Password + Google + Facebook (NO phone/SMS authentication)
  const signIn = useCallback(
    async (email: string, password: string) => {
      const res = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      return { data: res.data, error: res.error };
    },
    [supabase],
  );

  const signUp = useCallback(
    async (email: string, password: string, metadata?: any) => {
      const res = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: metadata ?? {},
          emailRedirectTo:
            typeof window !== "undefined"
              ? `${window.location.origin}/api/auth/callback`
              : undefined,
        },
      });
      return { data: res.data, error: res.error };
    },
    [supabase],
  );

  const signInWithOAuth = useCallback(
    async (provider: "google" | "facebook", nextPath?: string) => {
      const targetNext =
        nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//")
          ? nextPath
          : typeof window !== "undefined"
            ? `${window.location.pathname}${window.location.search}`
            : "/";

      if (provider === "google" && typeof window !== "undefined") {
        const isJobSewaContext =
          isJobSewaHost(window.location.host) ||
          window.location.pathname === "/jobs" ||
          window.location.pathname.startsWith("/jobs/") ||
          targetNext === "/jobs" ||
          targetNext.startsWith("/jobs/");
        const portal = isJobSewaContext ? "jobsewa" : "onlinehome";
        const startUrl = `/api/auth/google/start?portal=${portal}&next=${encodeURIComponent(targetNext)}`;
        window.location.assign(startUrl);
        return { data: { provider: "google", url: startUrl }, error: null };
      }

      const redirectTo =
        typeof window !== "undefined"
          ? `${window.location.origin}/api/auth/callback?next=${encodeURIComponent(targetNext)}`
          : undefined;
      const res = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo,
        },
      });
      return { data: res.data, error: res.error };
    },
    [supabase],
  );

  const openAuthModal = useCallback((options: AuthModalOptions = {}) => {
    setAuthModalOptions(options);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const requireAuth = useCallback(
    (options: AuthModalOptions = {}) => {
      if (user) {
        void options.onAuthenticated?.(user);
        return true;
      }
      setAuthModalOptions(options);
      setAuthModalOpen(true);
      return false;
    },
    [user],
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    setUser(null);
    setProfile(null);
    setAuthMe(null);
    setSession(null);
  }, [supabase]);

  const capabilities: Capability[] = useMemo(
    () => authMe?.capabilities ?? [],
    [authMe],
  );

  const hasCapability = useCallback(
    (...caps: Capability[]) => {
      if (authMe?.isAdmin) return true;
      return caps.some((c) => capabilities.includes(c));
    },
    [authMe?.isAdmin, capabilities],
  );

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      profile,
      authMe,
      capabilities,
      hasCapability,
      loading,
      session,
      signIn,
      signUp,
      signOut,
      signInWithOAuth,
      refreshProfile,
      openAuthModal,
      closeAuthModal,
      requireAuth,
    }),
    [
      authMe,
      capabilities,
      closeAuthModal,
      hasCapability,
      loading,
      openAuthModal,
      profile,
      refreshProfile,
      requireAuth,
      session,
      signIn,
      signInWithOAuth,
      signOut,
      signUp,
      user,
    ],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      <JustInTimeAuthModal
        open={authModalOpen}
        options={authModalOptions}
        onClose={closeAuthModal}
        onSignInEmail={signIn}
        onSignUpEmail={signUp}
        onSignInOAuth={signInWithOAuth}
        onSyncProfile={refreshProfile}
      />
      <MandatoryPhoneModal
        open={!loading && Boolean(user && authMe && !authMe.phone?.trim())}
        fullName={authMe?.fullName || profile?.full_name}
        email={authMe?.email || user?.email}
        onSavePhone={async (phone) => {
          const res = await fetch("/api/v1/auth/me", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ phone }),
          });
          const json = (await res.json().catch(() => null)) as {
            ok?: boolean;
            data?: AuthMeDto;
            error?: { message?: string };
          } | null;
          if (!res.ok || !json?.ok || !json.data) {
            throw new Error(json?.error?.message || "Could not save phone number.");
          }
          setAuthMe(json.data);
          await refreshProfile();
        }}
        onSignOut={signOut}
      />
    </AuthContext.Provider>
  );
};
