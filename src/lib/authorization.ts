import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import type { UserRole } from "@/types/user";

export async function getCurrentUser() {
    const supabase = await createClient();

    // Retrieve a verified Supabase user
    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
        console.error(
            "Supabase authentication failed:",
            authError?.message ?? "No authenticated user"
        );

        return null;
    }

    // Retrieve the user's current role
    const { data: roleData, error: roleError } = 
        await supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", user.id)
            .single();

    if (roleError || !roleData) {
        console.error(
            "Role lookup failed:",
            roleError?.message ?? "No role found"
        );

        return null;
    }

    if (
        roleData.role !== "player" &&
        roleData.role !== "admin"
    ) {
        return null;
    }

    const name = 
        typeof user.user_metadata?.name === "string"
            ? user.user_metadata.name 
            : user.email ?? "Player";

    return {
        id: user.id,
        name,
        email: user.email ?? "",
        role: roleData.role as UserRole,
    };
}

export async function requireUser() {
    const user = await getCurrentUser();

    if (!user) redirect("/login");

    return user;
}

export async function requireAdmin() {
    const user = await requireUser();

    if (user.role !== "admin") redirect("/dashboard");

    return user;
}