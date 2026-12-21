"use client";

import React, { ChangeEvent, FormEvent, useState, useEffect } from "react";
import { Input } from "@/components/jobsewa/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/jobsewa/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/jobsewa/ui/card";
import { Eye, EyeOff, Lock, Mail, Phone, User } from "lucide-react";
import { Label } from "@/components/jobsewa/ui/label";
import { Button } from "@/components/jobsewa/ui/button";
import Image from "next/image";
import { JobLink as Link } from "@/components/jobsewa/portal-link";
import { toast } from "sonner";
import {
  RegisterUserWithConfirmData,
  registerUserWithConfirmSchema,
} from "@/lib/jobsewa/validators";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { BRAND_ASSETS } from "@/lib/jobsewa/supabase";
import { useRouter, useSearchParams } from "next/navigation";
import { useJobPath } from "@/components/jobsewa/portal-link";
import { registerUserAction } from "@/actions/auth";
import SocialAuthButtons from "@/components/jobsewa/auth/social-auth-buttons";

interface RegistrationFormProps {
  oauthError?: string;
  initialRole?: "applicant" | "employer";
}

const RegistrationForm: React.FC<RegistrationFormProps> = ({
  oauthError,
  initialRole = "applicant",
}) => {
  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerUserWithConfirmSchema),
    defaultValues: {
      role: initialRole,
    },
  });

  const selectedRole = watch("role") === "employer" ? "employer" : "applicant";

  const router = useRouter();
  const jp = useJobPath();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const nameParam = searchParams.get("name");
  const phoneParam = searchParams.get("phone");

  useEffect(() => {
    if (nameParam) {
      setValue("name", nameParam);
    }
    if (phoneParam) {
      setValue("phoneNumber", phoneParam);
    }
  }, [nameParam, phoneParam, setValue]);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showEmailForm, setShowEmailForm] = useState(Boolean(nameParam || phoneParam));

  const onSubmit = async (data: any) => {
    const result = await registerUserAction(data);

    if (result.status === "SUCCESS") {
      toast.success(result.message);
      if (redirectParam && redirectParam.startsWith("/")) {
        router.push(jp(redirectParam));
      } else if (data.role === "employer") {
        router.push(jp("/jobs/employer-dashboard"));
      } else {
        router.push(jp("/jobs/dashboard"));
      }
      router.refresh();
    } else {
      toast.error(result.message);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 relative rounded-2xl overflow-hidden shadow-md border border-blue-100 mb-4 bg-[#0d2d7a]">
            <Image
              src={BRAND_ASSETS.authLogo}
              alt="Job Sewa"
              fill
              sizes="64px"
              priority
              className="object-cover"
            />
          </div>
          <CardTitle className="text-2xl" translate="no">Join Job Sewa • जब सेवा</CardTitle>
          <CardDescription>Create your account to get started</CardDescription>
        </CardHeader>

        <CardContent>
          {/* Role selector pill toggle with solid selection and checkmark */}
          <div className="mb-4">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5 text-center">
              Registering as
            </Label>
            <div className="grid grid-cols-2 gap-2 p-1.5 rounded-xl bg-gray-100 border border-gray-200" suppressHydrationWarning>
              <button
                type="button"
                onClick={() => setValue("role", "applicant")}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-bold transition-all duration-150 cursor-pointer ${
                  selectedRole === "applicant"
                    ? "bg-blue-600 text-white shadow-md shadow-blue-600/30 ring-2 ring-blue-600 ring-offset-1"
                    : "bg-white text-gray-700 hover:bg-gray-50 border border-gray-200 hover:text-gray-900"
                }`}
                suppressHydrationWarning
              >
                <span>👤 Job Seeker</span>
                {selectedRole === "applicant" && (
                  <span className="text-xs" aria-label="Selected">✅</span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setValue("role", "employer")}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-bold transition-all duration-150 cursor-pointer ${
                  selectedRole === "employer"
                    ? "bg-blue-600 text-white shadow-md shadow-blue-600/30 ring-2 ring-blue-600 ring-offset-1"
                    : "bg-white text-gray-700 hover:bg-gray-50 border border-gray-200 hover:text-gray-900"
                }`}
                suppressHydrationWarning
              >
                <span>🏢 Employer</span>
                {selectedRole === "employer" && (
                  <span className="text-xs" aria-label="Selected">✅</span>
                )}
              </button>
            </div>
          </div>

          <SocialAuthButtons
            role={selectedRole}
            oauthError={oauthError}
            redirectTo={redirectParam}
          />

          {!showEmailForm ? (
            <div className="mt-3 space-y-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowEmailForm(true)}
                className="flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-3 rounded-2xl text-base font-extrabold"
              >
                <Mail className="h-5 w-5" />
                Continue with Email
              </Button>
              <div className="text-center">
                <p className="text-sm text-muted-foreground">
                  Already have an account?{" "}
                  <Link
                    href="/jobs/login"
                    className="text-primary hover:text-primary/80 font-medium underline-offset-4 hover:underline"
                  >
                    Sign in here
                  </Link>
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="relative py-3">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <span className="w-full border-t border-gray-200" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-3 font-medium tracking-wide text-muted-foreground">
                    or continue with email
                  </span>
                </div>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Name Field */}
            <div className="space-y-2">
              <Label htmlFor="name">Full Name *</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="name"
                  type="text"
                  placeholder="Enter your full name"
                  required
                  {...register("name")}
                  className={`pl-10 `}
                />
              </div>
            </div>

            {/* Username Field */}
            <div className="space-y-2">
              <Label htmlFor="userName">Username *</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="userName"
                  type="text"
                  placeholder="Choose a username"
                  required
                  {...register("userName")}
                  className={`pl-10 ${
                    errors.userName ? "border-destructive" : ""
                  }`}
                />
              </div>
              {errors.userName && (
                <p className="text-sm text-destructive">
                  {errors.userName.message}
                </p>
              )}
            </div>

            {/* Email Field */}
            <div className="space-y-2">
              <Label htmlFor="email">Email Address *</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  {...register("email")}
                  required
                  className={`pl-10 `}
                />
              </div>
            </div>

            {/* Required Phone / WhatsApp Field */}
            <div className="space-y-2">
              <Label htmlFor="phoneNumber">Mobile / WhatsApp Number *</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="phoneNumber"
                  type="tel"
                  required
                  placeholder="e.g. 9851331644"
                  {...register("phoneNumber")}
                  className={`pl-10 ${
                    errors.phoneNumber ? "border-destructive" : ""
                  }`}
                />
              </div>
              {errors.phoneNumber && (
                <p className="text-sm text-destructive">
                  {errors.phoneNumber.message}
                </p>
              )}
            </div>

            {/* Role Selection */}
            <div className="space-y-2 w-full">
              <Label htmlFor="role">I am a *</Label>
              <Controller
                name="role"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select your role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="applicant">Job Applicant</SelectItem>
                      <SelectItem value="employer">Employer</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              ></Controller>
            </div>

            {/* Password Field */}
            <div className="space-y-2">
              <Label htmlFor="password">Password *</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a strong password"
                  required
                  {...register("password")}
                  className={`pl-10 pr-10 `}
                />

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4 text-muted-foreground" />
                  ) : (
                    <Eye className="w-4 h-4 text-muted-foreground" />
                  )}
                </Button>
              </div>
            </div>

            {/* Confirm Password Field */}
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm Password *</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm your password"
                  required
                  {...register("confirmPassword")}
                  className={`pl-10 pr-10 `}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4 text-muted-foreground" />
                  ) : (
                    <Eye className="w-4 h-4 text-muted-foreground" />
                  )}
                </Button>
              </div>
            </div>

            {/* Submit Button */}
            <Button type="submit" className="w-full">
              Create Account
            </Button>

            <div className="text-center">
              <p className="text-sm text-muted-foreground">
                Already have an account?{" "}
                <Link
                  href="/jobs/login"
                  className="text-primary hover:text-primary/80 font-medium underline-offset-4 hover:underline"
                >
                  Sign in here
                </Link>
              </p>
            </div>
          </form>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default RegistrationForm;
