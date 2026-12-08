/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/lib/supabase/proxy.ts
 *
 * This module supports Supabase session handling during request processing.
 * It receives the request and its authentication cookie context.
 * It coordinates Supabase session checks and cookie handling within the proxy workflow.
 * It supports consistent authentication state for subsequent application processing.
 * The output is the response produced by the session-handling workflow.
 */

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
    let supabaseResponse = NextResponse.next({ request, });

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll();
                },

                setAll(cookiesToSet, headers) {
                    cookiesToSet.forEach(({ name, value }) =>
                        request.cookies.set(name, value)
                    );

                    supabaseResponse = NextResponse.next({
                        request,
                    });

                    cookiesToSet.forEach(
                        ({ name, value, options }) => 
                            supabaseResponse.cookies.set(
                                name, value, options 
                            )
                    );

                    if (headers) {
                        Object.entries(headers).forEach(
                            ([name, value]) =>
                                supabaseResponse.headers.set(name, value)
                        );
                    }
                },
            },
        }
    );

    // Verify and refresh the authentication token
    await supabase.auth.getClaims();

    return supabaseResponse;
}