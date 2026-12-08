/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/app/(public)/layout.tsx
 *
 * This layout wraps public application pages.
 * It receives the nested page content as its input.
 * It applies the shared public-facing layout and navigation structure.
 * It maintains a consistent visual experience across public routes.
 * The output is the public application shell containing the requested page.
 */

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function PublicLayout({
    children,
} : {
    children: React.ReactNode;
}) {
    return (
        <div className="min-h-screen flex flex-col">
            <Navbar />

            <main className="flex-1">
                {children}
            </main>

            <Footer />
        </div>
    );
}