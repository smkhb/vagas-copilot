import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";

// O GitHub devolve o usuário para cá com um "code" na URL.
// Trocamos esse code por uma sessão (cookies) e decidimos para onde ir:
// quem ainda não tem perfil vai para o onboarding.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(`${origin}/?erro=login`);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    return NextResponse.redirect(`${origin}/?erro=login`);
  }

  const [profile] = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(eq(profiles.id, data.user.id))
    .limit(1);

  return NextResponse.redirect(`${origin}${profile ? "/perfil" : "/onboarding"}`);
}
