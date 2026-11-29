"use client";

import React, { ChangeEvent, FormEvent, useState } from "react";
import { Input } from "@/components/jobsewa/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/jobsewa/ui/card";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import { Label } from "@/components/jobsewa/ui/label";
import { Button } from "@/components/jobsewa/ui/button";
import Image from "next/image";
import { JobLink as Link } from "@/components/jobsewa/portal-link";
import { loginUserAction } from "@/actions/auth";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoginUserData, loginUserSchema } from "@/lib/jobsewa/validators";
import { useRouter, useSearchParams } from "next/navigation";
import { useJobPath } from "@/components/jobsewa/portal-link";
import { BRAND_ASSETS } from "@/lib/jobsewa/supabase";
import SocialAuthButtons from "@/components/jobsewa/auth/social-auth-buttons";

const LoginForm: React.FC<{ oauthError?: string }> = ({ oauthError }) => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginUserSchema),
  });

  const router = useRouter();
  const jp = useJobPath();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const [showPassword, setShowPassword] = useState(false);

  const onSubmit = async (data: LoginUserData) => {
    try {
      const result = await loginUserAction(data);

      if (result.status === "SUCCESS") {
        toast.success(result.message);
        if (redirectParam && redirectParam.startsWith("/")) {
          router.push(jp(redirectParam));
        } else if (result.role === "employer") {
          router.push(jp("/jobs/employer-dashboard"));
        } else {
          router.push(jp("/jobs/dashboard"));
        }
        router.refresh();
      } else {
        toast.error(result.message);
      }
    } catch (error) {}
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 relative rounded-2xl overflow-hidden shadow-md border border-blue-100 mb-4">
            <Image
              src={BRAND_ASSETS.authLogo}
              alt="Job Sewa (जब सेवा)"
              fill
              sizes="64px"
              className="object-cover"
            />
          </div>
          <CardTitle className="text-2xl">Welcome Back to Job Sewa</CardTitle>
          <CardDescription>
            Sign in to your जब सेवा account to continue
          </CardDescription>
        </CardHeader>

        <CardContent>
          <SocialAuthButtons oauthError={oauthError} redirectTo={redirectParam} />

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 mt-3">
            {/* Email Field */}
            <div className="space-y-2">
              <Label htmlFor="email">Email Address *</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  required
                  {...register("email")}
                  className={`pl-10 ${
                    errors.email ? "border-destructive" : ""
                  }`}
                />
              </div>
              {errors.email && (
                <p className="text-sm text-destructive">
                  {errors.email.message}
                </p>
              )}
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
                  className={`pl-10 ${
                    errors.password ? "border-destructive" : ""
                  }`}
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
              {errors.password && (
                <p className="text-sm text-destructive">
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <Button type="submit" className="w-full">
              Sign In
            </Button>

            <div className="text-center">
              <p className="text-sm text-muted-foreground">
                Don&apos;t have an account?{" "}
                <Link
                  href="/jobs/register"
                  className="text-primary hover:text-primary/80 font-medium underline-offset-4 hover:underline"
                >
                  Create an account
                </Link>
              </p>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default LoginForm;
