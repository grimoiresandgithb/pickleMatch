import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

import type {
    CurrentUser,
    UserRole,
} from "@/types/user";

// Retrieve the authenticated user and their application role
export async function getCurrentUser(): Promise<CurrentUser | null> {
    const supabase = await createClient();

    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    // No authenticated user
    if (authError || !user) {
        return null;
    }

    // Retrieve the user's assigned role
    const { data: roleData, error: roleError } =
        await supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", user.id)
            .single();

    if (roleError || !roleData) {
        if (roleError) {
            console.error(
                "Role lookup failed:",
                roleError.message
            );
        }

        return null;
    }

    // Validate the assigned role
    if (
        roleData.role !== "player" &&
        roleData.role !== "admin"
    ) {
        return null;
    }

    // Retrieve the user's display name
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

// Require an authenticated user
export async function requireUser(): Promise<CurrentUser> {
    const user = await getCurrentUser();

    if (!user) {
        redirect("/login");
    }

    return user;
}

// Require an administrator
export async function requireAdmin(): Promise<CurrentUser> {
    const user = await requireUser();

    if (user.role !== "admin") {
        redirect("/dashboard");
    }

    return user;
}