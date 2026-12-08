/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/components/ProtectedNavBar.tsx
 *
 * This component provides navigation for authenticated users.
 * It uses the current user's identity and role as inputs.
 * It presents navigation appropriate to the authenticated application experience.
 * It supports access to relevant player or administrator features and sign-out.
 * The output is a reusable protected navigation bar.
 */

import Link from "next/link";
import Logo from "@/components/Logo";
import type { UserRole } from "@/types/user";
import { logout } from "@/lib/supabase/actions";

interface ProtectedNavbarProps {
    role: UserRole;
}

export default function ProtectedNavbar({
    role,
}: ProtectedNavbarProps) {
    return (
        <header className="border-b border-border bg-background">
            <nav 
                aria-label="Main navigation"
                className="max-w-7xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4"
            >
                <Logo />

                <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                    <Link
                        href="/dashboard"
                        className="font-semibold hover:text-primary"
                    >
                        Dashboard 
                    </Link>

                    <Link
                        href="/profile"
                        className="font-semibold hover:text-primary"
                    >
                        Profile 
                    </Link>

                    <Link
                        href="/availability"
                        className="font-semibold hover:text-primary"
                    >
                        Availability 
                    </Link>

                    <Link
                        href="/matches"
                        className="font-semibold hover:text-primary"
                    >
                        Matches 
                    </Link>

                    {role === "admin" && (
                        <Link
                            href="/admin"
                            className="font-semibold text-burnt-orange hover:underline"
                        >
                            Admin 
                        </Link>
                    )}

                    <form action={logout}>
                        <button 
                            type="submit"
                            className="btn btn-outline"
                        >
                            Log out 
                        </button>
                    </form>
                </div>
            </nav>
        </header>
    );
}