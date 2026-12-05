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