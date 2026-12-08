/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/components/Footer.tsx
 *
 * This component provides the shared application footer.
 * It uses the site's branding and footer content as inputs.
 * It organizes supporting information within the common page layout.
 * It maintains consistent presentation wherever the footer is rendered.
 * The output is the site's reusable footer section.
 */

import Logo from "@/components/Logo";

export default function Footer() {
    return (
        <footer className="border-t border-border bg-background">
            <div className="max-w-7xl mx-auto px-6 py-8 flex flex-wrap items-center justify-between gap-6">

                <Logo />

                <div className="text-sm text-muted">
                    <p>
                        © {new Date().getFullYear()} PickleMatch.
                    </p>
                    <p>Good games. Good company.</p>
                </div>
            </div>
        </footer>
    );
}