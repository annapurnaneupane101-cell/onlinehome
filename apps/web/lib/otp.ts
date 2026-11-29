// lib/otp.ts
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/utils/supabase/admin";

async function findUserByEmail(supabase: SupabaseClient, email: string) {
  const perPage = 1000;

  for (let page = 1; ; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
    if (error) {
      return { user: null, error };
    }

    const user = data.users.find(
      (candidate: { email?: string }) => candidate.email?.toLowerCase() === email
    );

    if (user) {
      return { user, error: null };
    }

    if (data.users.length < perPage) {
      return { user: null, error: null };
    }
  }
}

// Generate a random 6-digit OTP
export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Store OTP in the database with 10 minutes expiration
export async function storeOTP(email: string, otp: string) {
  try {
    // Always normalize email to lowercase to ensure consistency
    const normalizedEmail = email.toLowerCase().trim();
    const supabase = createAdminClient();

    // First check if user exists in auth.users
    const { user: authUser, error: authError } = await findUserByEmail(supabase, normalizedEmail);
    
    if (authError || !authUser) {
      console.warn(`Auth user not found for email ${normalizedEmail} during OTP generation`);
      return { success: false, error: "User not found" };
    }

    const userId = authUser.id;
    console.log(`Generating OTP for user ID: ${userId}, email: ${normalizedEmail}`);

    // First check if we already have an OTP for this email
    const { data: existingOTP } = await supabase
      .from("verification_codes")
      .select("*")
      .eq("email", normalizedEmail)
      .single();

    // Calculate expiration time (10 minutes from now)
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 10);

    if (existingOTP) {
      // Update existing OTP
      const { error } = await supabase
        .from("verification_codes")
        .update({
          code: otp,
          expires_at: expiresAt.toISOString(),
          verified: false,
          attempts: 0,
          user_id: userId,
        })
        .eq("email", normalizedEmail);

      if (error) {
        console.error("Error updating OTP:", error);
        return { success: false, error };
      }
    } else {
      // Create new OTP record
      const { error } = await supabase.from("verification_codes").insert({
        email: normalizedEmail,
        code: otp,
        expires_at: expiresAt.toISOString(),
        verified: false,
        attempts: 0,
        user_id: userId,
      });

      if (error) {
        console.error("Error storing OTP:", error);
        return { success: false, error };
      }
    }

    return { success: true, userId };
  } catch (error) {
    console.error("OTP storage error:", error);
    return { success: false, error };
  }
}

// Verify the OTP
export async function verifyOTP(email: string, code: string) {
  try {
    // Always normalize email to lowercase to ensure consistency
    const normalizedEmail = email.toLowerCase().trim();
    const supabase = createAdminClient();

    // Get the OTP record
    const { data, error } = await supabase
      .from("verification_codes")
      .select("*")
      .eq("email", normalizedEmail)
      .single();

    if (error || !data) {
      return {
        success: false,
        message: "Verification code not found",
      };
    }

    // Check if OTP is expired
    const now = new Date();
    const expiresAt = new Date(data.expires_at);

    if (now > expiresAt) {
      return {
        success: false,
        message: "Verification code has expired",
      };
    }

    // Check if max attempts reached
    if (data.attempts >= 3) {
      return {
        success: false,
        message: "Too many attempts. Please request a new code",
      };
    }

    // Increment attempts
    await supabase
      .from("verification_codes")
      .update({ attempts: data.attempts + 1 })
      .eq("email", normalizedEmail);

    // Verify the code
    if (data.code !== code) {
      return {
        success: false,
        message: "Invalid verification code",
      };
    }

    // Get auth user to ensure they exist
    const { user: authUser, error: authError } = await findUserByEmail(supabase, normalizedEmail);
    
    if (authError || !authUser) {
      return {
        success: false,
        message: "Account verification failed",
      };
    }

    // Mark as verified
    await supabase
      .from("verification_codes")
      .update({ verified: true })
      .eq("email", normalizedEmail);

    // Return the verified user ID along with success status
    return {
      success: true,
      userId: authUser.id,
      email: normalizedEmail,
    };
  } catch (error) {
    console.error("OTP verification error:", error);
    return {
      success: false,
      message: "Server error during verification",
    };
  }
}
