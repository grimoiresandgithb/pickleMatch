/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/proxy.ts
 *
 * This file defines the application's request proxy entry point.
 * It receives incoming requests that match the proxy configuration.
 * It delegates relevant session handling to the Supabase proxy helper.
 * It supports authentication state management before requests reach application routes.
 * The output is the response returned by the proxy workflow.
 */

import type { NextRequest } from "next/server";
import { updateSession } from "./lib/supabase/proxy";

export async function proxy(request: NextRequest) {
    return await updateSession(request);
}

export const config = {
    matcher: [
        "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
    ],
};