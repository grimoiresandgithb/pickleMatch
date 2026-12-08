/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/app/(protected)/layout.tsx
 *
 * This layout wraps authenticated application pages.
 * It receives the nested page content and uses the current user session.
 * It applies the protected navigation and shared layout structure.
 * It keeps the surrounding interface consistent across member and administrator pages.
 * The output is the authenticated application shell containing the requested page.
 */

import { requireUser } from "@/lib/authorization";
import ProtectedNavbar from "@/components/ProtectedNavBar";
import Footer from "@/components/Footer";


export default async function ProtectedLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const user = await requireUser();

    return (
        <div className="min-h-screen flex flex-col">
            <ProtectedNavbar role={user.role} />

            <main className="flex-1">
                {children}
            </main>

            <Footer />
        </div>
    );
}