/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/app/(protected)/matches/[id]/page.tsx
 *
 * This page displays an individual match.
 * It receives a match identifier from the route and uses the authenticated session.
 * It retrieves the match only when the user is permitted to view it.
 * It prepares the match information and appropriate navigation for the detail interface.
 * The output is a protected match detail page or a not-found response.
 */

import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/authorization";
import { getVisibleMatch } from "@/lib/matches";
import MatchCard from "@/components/MatchCard";



interface MatchDetailsPageProps {
    params: Promise<{ id: string; }>;
}

export default async function MatchDetailsPage({
    params,
}: MatchDetailsPageProps) {

    const user = await requireUser();

    // Capture the current server time for match scheduling
    // eslint-disable-next-line react-hooks/purity
    const now = Date.now();

    const { id } = await params;

    const match = await getVisibleMatch(id);

    // Missing or unauthorized match
    if (!match) notFound();

    return (
        <div className="mx-auto max-w-3xl space-y-5">

            {/* Back navigation */}
            <Link
                href={user.role === "admin" ? "/admin" : "/matches"}
                className="text-primary font-semibold"
            >
                ← Back to {user.role === "admin" ? "admin dashboard" : "my matches"}
            </Link>

            {/* Page heading */}
            <header className="space-y-3">

                <p className="eyebrow">
                    Game day 
                </p>

                <h1 className="text-4xl sm:text-5xl font-bold">
                    Match details 
                </h1>

                <p className="text-muted">
                    Everything you need to know about your doubles match.
                </p>
            </header>

            {/* Match information */}
            <MatchCard
                match={match}
                currentUserId={user.id}
                now={now}
                showDetailsLink={false}
                showResponseControls={false}
            />

            <section className="pm-card space-y-3">

                <h2 className="pm-card-title">
                    A little reminder 
                </h2>

                <p className="text-muted">
                    Each match is scheduled for one hour. Please arrive ready to play at the scheduled start time.
                </p>

                <p className="text-muted text-sm">
                    All times are displayed in Calgary local time.
                </p>
            </section>
        </div>
    );
}