"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { useLocale } from "@/contexts/LocaleContext";
import { ENABLE_FACEBOOK_AUTH } from "@/lib/auth/flags";
import { isValidContactPhone, normalizeContactPhone } from "@onlinehome/schemas";
import { toast } from "sonner";
import {
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User as UserIcon,
  UserPlus,
  XCircle,
} from "lucide-react";

const GoogleIcon = () => (
  <svg className="h-6 w-6 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

const FacebookIcon = () => (
  <svg className="h-6 w-6 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
  </svg>
);

const SignUp = () => {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [pendingProvider, setPendingProvider] = useState<"email" | "google" | "facebook" | null>(
    null,
  );
  const [error, setError] = useState("");
  const [isFormValid, setIsFormValid] = useState(false);

  const router = useRouter();
  const { signInWithOAuth } = useAuth();
  const { dict, localizePath } = useLocale();
  const isLoading = pendingProvider !== null;

  const validateForm = useCallback(() => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return (
      emailRegex.test(email) &&
      isValidContactPhone(phoneNumber) &&
      password.length >= 6 &&
      firstName.trim().length >= 2 &&
      lastName.trim().length >= 2
    );
  }, [firstName, lastName, email, phoneNumber, password]);

  useEffect(() => {
    setIsFormValid(validateForm());
  }, [validateForm]);

  const formatErrorMessage = useCallback((errorMessage: string) => {
    if (errorMessage.includes("user_already_exists") || errorMessage.includes("User already registered")) {
      return "This email is already registered. Please try signing in instead.";
    }
    if (errorMessage.includes("Invalid email")) {
      return "Please enter a valid email address.";
    }
    if (errorMessage.includes("Password")) {
      return "Password must be at least 6 characters long.";
    }
    if (errorMessage.includes("network")) {
      return "Network error. Please check your connection and try again.";
    }
    return errorMessage;
  }, []);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!isFormValid || isLoading) return;

      setPendingProvider("email");
      setError("");

      try {
        const signupResponse = await fetch("/api/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            email: email.trim().toLowerCase(),
            phoneNumber: normalizeContactPhone(phoneNumber),
            password,
          }),
        });

        if (!signupResponse.ok) {
          const errorText = await signupResponse.text();
          try {
            const errorData = JSON.parse(errorText);
            setError(formatErrorMessage(errorData.message || errorData.details || errorText));
          } catch {
            setError(formatErrorMessage(errorText));
          }
          return;
        }

        const signupData = await signupResponse.json();
        if (!signupData.success) {
          setError(formatErrorMessage(signupData.message || "Something went wrong. Please try again."));
          return;
        }

        toast.success("Account created successfully! You are now logged in.");
        router.push(signupData.redirectTo || localizePath("/login"));
      } catch (err) {
        console.error("Full Signup Error:", err);
        setError("Network error or unexpected issue during signup");
      } finally {
        setPendingProvider(null);
      }
    },
    [firstName, lastName, email, phoneNumber, password, isFormValid, isLoading, router, localizePath, formatErrorMessage],
  );

  const handleOAuth = useCallback(
    async (provider: "google" | "facebook") => {
      if (isLoading) return;
      try {
        setPendingProvider(provider);
        setError("");
        const { error: oauthErr } = await signInWithOAuth(provider);
        if (oauthErr) {
          setError(oauthErr.message || `Failed to sign in with ${provider}.`);
          setPendingProvider(null);
        }
      } catch (err) {
        console.error(`${provider} sign in error:`, err);
        setError(`Failed to sign in with ${provider}. Please try again.`);
        setPendingProvider(null);
      }
    },
    [isLoading, signInWithOAuth],
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/60 via-slate-50 to-white flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-100/90 border border-emerald-200 px-3.5 py-1 text-xs font-extrabold text-emerald-800 mb-3">
          <ShieldCheck className="h-4 w-4 text-emerald-700" />
          {dict.brand.onlinehome} · {dict.brand.jobsewa}
        </span>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          {dict.auth.createAccount}
        </h1>
        <p className="mt-2 text-base text-slate-600">
          {dict.auth.hasAccount}{" "}
          <Link
            href={localizePath("/login")}
            className="font-bold text-emerald-700 hover:text-emerald-800 underline underline-offset-4"
          >
            {dict.auth.signIn}
          </Link>
        </p>
      </div>

      <div className="mt-7 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-7 px-5 sm:px-8 shadow-xl shadow-slate-900/5 border border-slate-200/90 rounded-3xl space-y-5">
          {/* Hero 1-Tap Google Sign-Up */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => void handleOAuth("google")}
              disabled={isLoading}
              className="flex w-full min-h-[52px] items-center justify-center gap-3.5 rounded-2xl border-2 border-slate-200 bg-white px-4 py-3 text-base font-extrabold text-slate-800 shadow-xs hover:bg-slate-50 hover:border-slate-300 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
            >
              {pendingProvider === "google" ? (
                <Loader2 className="h-6 w-6 animate-spin text-emerald-700" />
              ) : (
                <GoogleIcon />
              )}
              <span>{dict.auth.continueGoogle}</span>
            </button>

            {ENABLE_FACEBOOK_AUTH && (
              <button
                type="button"
                onClick={() => void handleOAuth("facebook")}
                disabled={isLoading}
                className="flex w-full min-h-[52px] items-center justify-center gap-3.5 rounded-2xl bg-[#1877F2] px-4 py-3 text-base font-extrabold text-white shadow-sm hover:bg-[#166fe5] active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
              >
                {pendingProvider === "facebook" ? (
                  <Loader2 className="h-6 w-6 animate-spin text-white" />
                ) : (
                  <FacebookIcon />
                )}
                <span>{dict.auth.continueFacebook}</span>
              </button>
            )}

            {!showEmailForm && (
              <button
                type="button"
                onClick={() => setShowEmailForm(true)}
                disabled={isLoading}
                className="flex w-full min-h-[52px] items-center justify-center gap-3 rounded-2xl border-2 border-slate-200 bg-slate-50/70 px-4 py-3 text-base font-extrabold text-slate-800 hover:bg-slate-100 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
              >
                <Mail className="h-5 w-5 text-emerald-700" />
                <span>{dict.auth.continueEmail}</span>
              </button>
            )}
          </div>

          {showEmailForm && (
            <>
              <div className="relative flex items-center justify-center">
                <div className="w-full border-t border-slate-200" />
                <span className="bg-white px-3 text-xs font-bold uppercase tracking-wide text-slate-500 whitespace-nowrap">
                  {dict.auth.orEmail}
                </span>
                <div className="w-full border-t border-slate-200" />
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="firstName" className="block text-sm font-bold text-slate-800 mb-1.5">
                  First Name
                </label>
                <div className="relative">
                  <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                  <input
                    id="firstName"
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => {
                      setFirstName(e.target.value);
                      setError("");
                    }}
                    disabled={isLoading}
                    autoComplete="given-name"
                    placeholder="First name"
                    className="block w-full min-h-[50px] pl-11 pr-3 py-3 border-2 border-slate-200 rounded-2xl text-base text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="lastName" className="block text-sm font-bold text-slate-800 mb-1.5">
                  Last Name
                </label>
                <div className="relative">
                  <UserIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                  <input
                    id="lastName"
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => {
                      setLastName(e.target.value);
                      setError("");
                    }}
                    disabled={isLoading}
                    autoComplete="family-name"
                    placeholder="Last name"
                    className="block w-full min-h-[50px] pl-11 pr-3 py-3 border-2 border-slate-200 rounded-2xl text-base text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                  />
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-bold text-slate-800 mb-1.5">
                {dict.auth.email}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError("");
                  }}
                  disabled={isLoading}
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="block w-full min-h-[50px] pl-11 pr-4 py-3 border-2 border-slate-200 rounded-2xl text-base text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                />
              </div>
            </div>

            <div>
              <label htmlFor="phoneNumber" className="block text-sm font-bold text-slate-800 mb-1.5">
                {dict.auth.contactPhoneRequired}
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input
                  id="phoneNumber"
                  type="tel"
                  required
                  value={phoneNumber}
                  onChange={(e) => {
                    setPhoneNumber(e.target.value);
                    setError("");
                  }}
                  disabled={isLoading}
                  autoComplete="tel"
                  placeholder={dict.auth.phonePlaceholder}
                  className="block w-full min-h-[50px] pl-11 pr-4 py-3 border-2 border-slate-200 rounded-2xl text-base text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-bold text-slate-800 mb-1.5">
                {dict.auth.password}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  disabled={isLoading}
                  autoComplete="new-password"
                  placeholder="Create a password (min 6 chars)"
                  className="block w-full min-h-[50px] pl-11 pr-12 py-3 border-2 border-slate-200 rounded-2xl text-base text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                />
                <button
                  type="button"
                  aria-label="Toggle password visibility"
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4">
                <div className="flex gap-3">
                  <XCircle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="text-sm text-rose-800">
                    <p className="font-bold">
                      {error.includes("already registered") ? "Account Already Exists" : "Signup Error"}
                    </p>
                    <p className="mt-1">{error}</p>
                    {error.includes("already registered") && (
                      <Link
                        href={localizePath("/login")}
                        className="mt-2 inline-flex items-center px-3 py-1.5 rounded-xl font-bold text-rose-800 bg-rose-100 hover:bg-rose-200"
                      >
                        Sign In Instead
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={!isFormValid || isLoading}
              className="w-full min-h-[52px] flex items-center justify-center gap-2.5 py-3 px-4 rounded-2xl shadow-sm text-base font-extrabold text-white bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-600 disabled:opacity-50 cursor-pointer transition-all"
            >
              {pendingProvider === "email" ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <UserPlus className="h-5 w-5" />
              )}
              <span>{pendingProvider === "email" ? "Creating account..." : dict.auth.signUp}</span>
            </button>
          </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default SignUp;
