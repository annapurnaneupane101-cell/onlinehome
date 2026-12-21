// app/api/signup/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function POST(request) {
  try {
    const supabase = await createClient();
    const { firstName, lastName, email, password, phoneNumber } = await request.json();
    const cleanedPhone = typeof phoneNumber === "string" ? phoneNumber.trim() : "";

    // Comprehensive input validation
    if (!firstName || !lastName || !email || !password) {
      return NextResponse.json(
        {
          success: false,
          message: "All fields are required.",
          fields: {
            firstName: !!firstName,
            lastName: !!lastName,
            email: !!email,
            password: !!password,
          },
        },
        { status: 400 }
      );
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { success: false, message: "Invalid email format" },
        { status: 400 }
      );
    }

    // Password strength check
    if (password.length < 6) {
      return NextResponse.json(
        {
          success: false,
          message: "Password must be at least 6 characters long",
        },
        { status: 400 }
      );
    }

    console.log("Starting signup process for email:", email);

    // Signup with Supabase with email verification disabled
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: `${firstName} ${lastName}`,
          firstName,
          lastName,
          ...(cleanedPhone ? { phoneNumber: cleanedPhone } : {}),
        },
        // Disable email verification
        emailRedirectTo: null,
        emailConfirm: false,
      },
    });

    if (error) {
      console.error("Supabase signup error (raw):", error);
      console.error(
        "Supabase signup error JSON:",
        JSON.stringify(error, Object.getOwnPropertyNames(error))
      );
      return NextResponse.json(
        {
          success: false,
          message: error.message ?? "Signup failed",
          details: JSON.stringify(error, Object.getOwnPropertyNames(error)),
        },
        { status: 400 }
      );
    }

    if (!data.user) {
      return NextResponse.json(
        {
          success: false,
          message: "Failed to create user account",
        },
        { status: 500 }
      );
    }

    console.log("User created successfully:", data.user.id);

    // Force create profile immediately
    try {
      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .upsert({
          user_id: data.user.id,
          full_name: `${firstName} ${lastName}`,
          email: email,
          ...(cleanedPhone ? { phone: cleanedPhone } : {}),
          user_role: "Buyer",
          auth_provider: "email",
          email_verified: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'user_id'
        })
        .select()
        .single();

      if (profileError) {
        console.error("Error creating profile:", profileError);
      } else {
        console.log("Profile created successfully:", profileData);
      }
    } catch (profileErr) {
      console.error("Profile creation error:", profileErr);
    }

    // Automatically sign in the user after successful signup
    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      console.error("Auto sign-in after signup failed:", signInError);
      // Continue anyway since the user account was created successfully
    }

    console.log("Signup and auto-login completed successfully for:", email);

    return NextResponse.json({
      success: true,
      message: "Account created successfully. You are now logged in.",
      userId: data.user.id,
      email: email,
      session: signInData?.session || null,
      redirectTo: "/" // Redirect to home screen after successful signup
    }, { status: 201 });
  } catch (error) {
    console.error("Comprehensive signup error:", error);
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

