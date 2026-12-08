/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/lib/supabase/actions.ts
 *
 * This module contains server-side Supabase authentication actions.
 * It uses the current authentication context and requests from the relevant user controls.
 * It performs the authentication operations implemented by its exported actions.
 * It coordinates the resulting session or navigation behavior as appropriate.
 * The output is the result of a server-side authentication action.
 */

"use server";

import { createClient } from "./client";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export async function logout() {
    const supabase = createClient();

    const { error } = await supabase.auth.signOut({scope: "local",});

    if (error) throw new Error("Unable to log out.");

    revalidatePath("/", "layout");

    redirect("/login");
}