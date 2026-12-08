/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/app/(protected)/profile/page.tsx
 *
 * This page provides access to player profile management.
 * It uses the authenticated user and their profile information as inputs.
 * It prepares the profile editing interface for the current player.
 * It supports the display of personal details and playing ability through the profile form.
 * The output is a protected page for reviewing or maintaining player information.
 */

import { requireUser } from "@/lib/authorization";
import PlayerProfileForm from "@/components/PlayerProfileForm"; 

export default async function ProfilePage() {
    await requireUser();

    return (
        <section className="max-w-3xl mx-auto px-6 py-12">
            <p className="eyebrow mb-3">
                Get game-ready
            </p>

            <h1 className="text-4xl sm:text-5xl">
                Your player profile. 
            </h1>

            <p className="text-muted mt-4 mb-8">
                Tell us a little about yourself so we can find your perfect match.
            </p>

            <PlayerProfileForm />
        </section>
    );
}