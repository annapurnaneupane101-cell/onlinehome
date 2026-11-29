import { createClient } from "@/utils/supabase/server";
import { resolveUnifiedIdentity } from "@onlinehome/core";
import { NextResponse } from "next/server";

/**
 * Unified Field Agent login powered strictly by Supabase Auth + Multi-Capability RBAC.
 * Legacy forgeable base64 `agent_token` cookies have been retired.
 */
export async function POST(request: Request) {
  try {
    const { email, password } = (await request.json()) as {
      email?: string;
      password?: string;
    };

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 },
      );
    }

    const supabase = await createClient();
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (authError || !authData?.user) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const identity = await resolveUnifiedIdentity(authData.user);
    if (!identity.isFieldAgent && !identity.isAdmin) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { error: "Access denied. Authorized field agents only." },
        { status: 403 },
      );
    }

    return NextResponse.json({
      success: true,
      userId: identity.authUserId,
      role: identity.isAdmin ? "Admin" : "Agent",
      capabilities: identity.capabilities,
    });
  } catch (err) {
    console.error("[api/login/agent] Login error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
