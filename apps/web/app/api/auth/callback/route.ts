import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { resolveUnifiedIdentity } from "@onlinehome/core";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const rawNext = searchParams.get("next") ?? "/ne";
  const safeNext =
    rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/ne";

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data?.user) {
      try {
        await resolveUnifiedIdentity(data.user);
      } catch (identityErr) {
        console.error("[api/auth/callback] Unified identity sync error:", identityErr);
      }
    }
  }

  return NextResponse.redirect(`${origin}${safeNext}`);
}
