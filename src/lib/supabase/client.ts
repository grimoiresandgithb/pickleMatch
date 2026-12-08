/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/lib/supabase/client.ts
 *
 * This module configures the browser-side Supabase client.
 * It uses the public Supabase project URL and publishable key as inputs.
 * It initializes a client suitable for browser-side application operations.
 * It centralizes the connection configuration used by client-side features.
 * The output is a configured Supabase client instance.
 */

import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
    return createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
    );
}