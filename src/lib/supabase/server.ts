/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/lib/supabase/server.ts
 *
 * This module configures the server-side Supabase client.
 * It uses the project's public connection settings and the request cookie context.
 * It initializes a Supabase client that can operate with the authenticated server session.
 * It centralizes the connection configuration used by server-side data access.
 * The output is a configured server-side Supabase client.
 */

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
    const cookieStore = await cookies();

    return createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        {
            cookies: {
                getAll() {
                    return cookieStore.getAll();
                },

                setAll(cookiesToSet) {
                    try {
                        cookiesToSet.forEach(
                            ({ name, value, options }) =>
                                cookieStore.set(
                                    name,
                                    value,
                                    options
                                )
                        );
                    } catch {
                        // Handled by the session refresh proxy
                    }
                },
            },
        }
    );
}