// app/api/auth/verify-otp/route.ts
import { NextResponse } from "next/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { verifyOTP } from "@/lib/otp";

export async function POST(request) {
  try {
    const { email, code } = await request.json();
    const supabase = createAdminClient();

    if (!email || !code) {
      return NextResponse.json(
        { success: false, message: "Email and verification code are required" },
        { status: 400 }
      );
    }

    console.log("Verifying OTP for email:", email);

    // Verify the OTP
    const verificationResult = await verifyOTP(email, code);

    if (!verificationResult.success) {
      return NextResponse.json(
        { success: false, message: verificationResult.message },
        { status: 400 }
      );
    }

    console.log("OTP verified successfully for:", email);

    // Get the auth user to get their metadata
    const { data: authUser, error: authError } = await supabase.auth.admin.getUserById(
      verificationResult.userId
    );
    
    if (authError || !authUser.user) {
      return NextResponse.json(
        { success: false, message: "User not found" },
        { status: 404 }
      );
    }

    // Check if profile exists, if not create it
    const { data: existingProfile, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", verificationResult.userId)
      .single();

    if (profileError && profileError.code === "PGRST116") {
      // Profile doesn't exist, create it
      const { data: newProfile, error: createError } = await supabase
        .from("profiles")
        .insert({
          user_id: verificationResult.userId,
          full_name: authUser.user.user_metadata?.full_name || 
                    authUser.user.user_metadata?.name || 
                    authUser.user.email?.split("@")[0] || "",
          email: authUser.user.email || "",
          user_role: "Buyer",
          auth_provider: authUser.user.app_metadata?.provider || "email",
          email_verified: true, // Mark as verified since they completed OTP
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (createError) {
        console.error("Error creating profile during verification:", createError);
        return NextResponse.json(
          { success: false, message: "Failed to create user profile" },
          { status: 500 }
        );
      }

      console.log("Profile created during verification:", newProfile);
    } else if (existingProfile) {
      // Profile exists, just update email_verified
      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          email_verified: true,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", verificationResult.userId);

      if (updateError) {
        console.error("Error updating profile:", updateError);
        return NextResponse.json(
          { success: false, message: "Failed to update profile" },
          { status: 500 }
        );
      }

      console.log("Profile updated during verification:", existingProfile);
    }

    console.log("Email verification completed successfully for:", email);

    return NextResponse.json({
      success: true,
      message: "Email verified successfully! You can now sign in.",
      userId: verificationResult.userId,
      email: email,
      redirectToLogin: true,
    });
  } catch (error) {
    console.error("OTP verification error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Internal server error",
        details: error instanceof Error ? error.message : JSON.stringify(error),
      },
      { status: 500 }
    );
  }
}
