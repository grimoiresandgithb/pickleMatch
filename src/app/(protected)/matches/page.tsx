/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/app/(protected)/matches/page.tsx
 *
 * This page displays the player's match collection.
 * It retrieves matches visible to the authenticated user.
 * It separates relevant upcoming reservations from historical records using status and time.
 * It prepares invitation and confirmation information for the match cards.
 * The output is an organized view of matches and their current responses.
 */

import Link from "next/link";

import { requireUser } from "@/lib/authorization";
import { getVisibleMatches } from "@/lib/matches";
import MatchCard from "@/components/MatchCard";


export default async function MatchesPage() {

    const user = await requireUser();

    const visibileMatches = await getVisibleMatches();

    // Only show person matches on this page, even when the user is an admin
    const matches = visibileMatches.filter(
        match => match.participants.some(player => player.userId === user.id)
    );
    // Capture the current server time for match scheduling. 
    // eslint-disable-next-line react-hooks/purity
    const now = Date.now();

    // Separate upcoming matches from history
    const upcomingMatches = matches.filter(
        match =>
            new Date(match.endAt).getTime() > now &&
            match.status !== "cancelled"
    );

    const previousMatches = matches
        .filter(
            match =>
                new Date(match.endAt).getTime() <= now ||
                match.status === "cancelled"
        )
        .sort(
            (a, b) =>
                new Date(b.startAt).getTime() - new Date(a.startAt).getTime()
        );

    // Count matches requiring the player's response
    const awaitingResponse = upcomingMatches.filter(
        match =>
            match.status === "pending" &&
            new Date(match.startAt).getTime() > now &&
            match.participants.some(
                player => 
                    player.userId === user.id &&
                    player.response === "pending"
            )
    ).length;

    return (
        <div className="mx-auto max-w-5xl space-y-8">

            {/* Page heading */}
            <header className="space-y-3">

                <p className="eyebrow">
                    See you on the court 
                </p>

                <h1 className="text-4xl sm:text-5xl font-bold">
                    Your matches. 
                </h1>

                <p className="text-muted">
                    Good games, great company.
                    Here&apos;s what &apos;s coming up.
                </p>
            </header>

            {/* Upcoming matches */}
            <section className="space-y-4">

                <h2 className="text-2xl font-bold">
                    Upcoming matches 
                </h2>

                {upcomingMatches.length > 0 ? (
                    <div className="grid grid-cols-1 gap-5">

                        {upcomingMatches.map(match => (
                            <MatchCard
                                key={match.id}
                                match={match}
                                currentUserId={user.id}
                                now={now}
                            />
                        ))}
                    </div>
                ): (
                    <div className="pm-card space-y-4">

                        <p className="eyebrow">
                            Your next game awaits 
                        </p>

                        <h3 className="pm-card-title">
                            No upcoming matches yet.
                        </h3>

                        <p className="text-muted">
                            We&apos;ll display your matches here when the court organizer finds a compatible group.
                        </p>

                        <p className="text-muted">
                            Keep your availability up to date to help us find your next game.
                        </p>

                        <Link
                            href="/availability"
                            className="btn btn-primary"
                        >
                            Manage my availability
                        </Link>
                    </div>
                )}
            </section>

            {/* Match statistics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                <div className="pm-card">

                    <p className="text-muted text-sm">
                        Upcoming matches 
                    </p>

                    <p className="text-3xl font-bold text-primary mt-2">
                        {upcomingMatches.length}
                    </p>
                </div>

                <div className="pm-card">

                    <p className="text-muted text-sm">
                        Awaiting your response 
                    </p>

                    <p className="text-3xl font-bold text-primary mt-2">
                        {awaitingResponse}
                    </p>
                </div>
            </div>

            {/* MAtch history */}
            <section className="space-y-4">

                <h2 className="text-2xl font-bold">
                    Match hisotry 
                </h2>

                {previousMatches.length > 0 ? (
                    <div className="grid grid-cols-1 gap-5">

                        {previousMatches.map(match => (
                            <MatchCard
                                key={match.id}
                                match={match}
                                currentUserId={user.id}
                                now={now}
                            />
                        ))}
                    </div>  
                ) : (
                    <div className="pm-card">

                        <p className="text-muted">
                            Your previous and cancelled matches will appear here.
                        </p>
                    </div>
                )}
            </section>

            <p className="text-muted text-sm">
                All match times are displayed in Calgary local time. 
            </p>
        </div>
    );
}