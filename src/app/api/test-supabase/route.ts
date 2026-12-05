import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";

export const runtime = "nodejs";

export async function GET() {
    const cookieStore = await cookies();
    const supabase = await createClient();

    const {
        data: { user },
        error,
    } = await supabase.auth.getUser();

    const cookieNames = cookieStore
        .getAll()
        .map(cookie => cookie.name)
        .filter(name => name.startsWith("sb-"));

    return NextResponse.json({
        project: new URL(
            process.env.NEXT_PUBLIC_SUPABASE_URL!
        ).hostname,

        authenticated: !!user,
        authError: error?.message ?? null,
        supabaseCookieNames: cookieNames,
    });
}