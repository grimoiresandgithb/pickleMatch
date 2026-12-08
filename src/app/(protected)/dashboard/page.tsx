/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/app/(protected)/dashboard/page.tsx
 *
 * This page provides the personalized member dashboard.
 * It uses the authenticated user's profile, availability and visible matches as inputs.
 * It filters invitations and match updates and selects the next confirmed game.
 * It summarizes the player's skill level and available weekdays.
 * The output presents relevant actions and navigation to the player's features.
 */

import Link from "next/link";

import { redirect } from "next/navigation";

import { requireUser } from "@/lib/authorization";
import { createClient } from "@/lib/supabase/server";

import { getVisibleMatches } from "@/lib/matches";
import { getPlayerAvailability } from "@/lib/availability";

import {
    formatMatchDate,
    formatMatchTimeRange,
    getMatchDateParts,
    getPlayerInitials,
} from "@/lib/match-utils";

import MatchResponseForm
    from "@/components/MatchResponseForm";

export default async function DashboardPage() {

    const user = await requireUser();

    // Administrators have their own dashboard
    if (user.role === "admin") {
        redirect("/admin");
    }

    // Capture current server time for scheduling
    // eslint-disable-next-line react-hooks/purity
    const now = Date.now();

    const supabase = await createClient();

    // Retrieve dashboard information in parallel
    const [
        visibleMatches,
        availability,
        profileResult,
    ] = await Promise.all([
        getVisibleMatches(),
        getPlayerAvailability(user.id),

        supabase
            .from("profiles")
            .select("display_name, skill_rating")
            .eq("user_id", user.id)
            .maybeSingle(),
    ]);

    if (profileResult.error) {
        throw profileResult.error;
    }

    const profile = profileResult.data;

    // Use the player's preferred display name
    const firstName = (
        profile?.display_name || user.name
    ).trim().split(/\s+/)[0] || "Player";

    // Only retrieve personal matches
    const matches = visibleMatches
        .filter(match =>
            match.participants.some(
                player => player.userId === user.id
            )
        )
        .sort(
            (a, b) =>
                new Date(a.startAt).getTime() -
                new Date(b.startAt).getTime()
        );

    // Match invitations requiring a response
    const invitations = matches.filter(
        match =>
            match.status === "pending" &&
            new Date(match.startAt).getTime() > now &&
            match.participants.some(
                player =>
                    player.userId === user.id &&
                    player.response === "pending"
            )
    );

    // Accepted proposals awaiting other players
    const awaitingConfirmations = matches.filter(
        match =>
            match.status === "pending" &&
            new Date(match.startAt).getTime() > now &&
            match.participants.some(
                player =>
                    player.userId === user.id &&
                    player.response === "accepted"
            )
    );

    // Matches requiring organizer review
    const needsAttention = matches.filter(
        match =>
            match.status === "needs_attention" &&
            new Date(match.startAt).getTime() > now
    );

    // Future cancelled matches
    const cancelledMatches = matches.filter(
        match =>
            match.status === "cancelled" &&
            new Date(match.startAt).getTime() > now
    );

    // Find the next confirmed game
    const nextMatch = matches.find(
        match =>
            match.status === "confirmed" &&
            new Date(match.startAt).getTime() > now
    );

    const nextMatchPlayers =
        nextMatch?.participants.filter(
            player => player.userId !== user.id
        ) ?? [];

    const nextMatchDate = nextMatch
        ? getMatchDateParts(nextMatch.startAt)
        : null;

    // Weekly availability summary
    const availableDays = new Set(
        availability.map(slot => slot.dayOfWeek)
    ).size;

    // Display a friendly playing level
    const rating = profile
        ? Number(profile.skill_rating)
        : null;

    const skillTier =
        rating === null
            ? "Not set"
            : rating < 3
                ? "Novice / Beginner"
                : rating < 4
                    ? "Intermediate"
                    : rating < 5
                        ? "Advanced"
                        : "Elite / Professional";

    return (
        <div className="mx-auto max-w-5xl space-y-8">

            {/* Personalized greeting */}
            <header className="space-y-3">

                <p className="eyebrow">
                    Your neighbourhood court club
                </p>

                <h1 className="text-4xl sm:text-5xl font-bold">
                    Welcome back, {firstName}.
                </h1>

                <p className="text-muted">
                    Good to see you! Ready for your next game?
                </p>

            </header>

            {/* Profile setup reminder */}
            {!profile && (
                <section className="pm-card space-y-3">

                    <h2 className="pm-card-title">
                        Complete your player profile
                    </h2>

                    <p className="text-muted">
                        Tell us a little about yourself
                        and your playing level so we can
                        find compatible players.
                    </p>

                    <Link
                        href="/profile"
                        className="btn btn-primary"
                    >
                        Complete my profile
                    </Link>

                </section>
            )}

            {/* Availability setup reminder */}
            {profile && availableDays === 0 && (
                <section className="pm-card space-y-3">

                    <h2 className="pm-card-title">
                        When are you free to play?
                    </h2>

                    <p className="text-muted">
                        Add your weekly availability
                        so we can find a game that
                        works for you.
                    </p>

                    <Link
                        href="/availability"
                        className="btn btn-primary"
                    >
                        Set my availability
                    </Link>

                </section>
            )}

            {/* Match invitations */}
            {invitations.length > 0 && (
                <section className="pm-card pm-dashboard-alert space-y-4">

                    <h2 className="pm-card-title">
                        {invitations.length === 1
                            ? "You have a match invitation!"
                            : `You have ${invitations.length} match invitations!`}
                    </h2>

                    <p className="text-muted">
                        Let us know if you can make
                        your proposed games.
                    </p>

                    {invitations.map(match => (
                        <article
                            key={match.id}
                            className="pm-dashboard-invitation space-y-4"
                        >

                            <div className="space-y-1">

                                <h3 className="font-bold text-lg">
                                    {formatMatchDate(match.startAt)}
                                </h3>

                                <p className="font-semibold">
                                    {formatMatchTimeRange(
                                        match.startAt,
                                        match.endAt
                                    )}
                                </p>

                                <p className="text-muted text-sm">
                                    Playing with{" "}
                                    {match.participants
                                        .filter(
                                            player =>
                                                player.userId !== user.id
                                        )
                                        .map(
                                            player => player.displayName
                                        )
                                        .join(", ")}
                                </p>

                            </div>

                            <MatchResponseForm
                                matchId={match.id}
                            />

                        </article>
                    ))}

                </section>
            )}

            {/* Matches requiring organizer review */}
            {needsAttention.length > 0 && (
                <section className="pm-card space-y-3">

                    <h2 className="pm-card-title">
                        Match updates
                    </h2>

                    <div className="pm-match-notice">

                        {needsAttention.length === 1
                            ? "One of your matches needs organizer review."
                            : `${needsAttention.length} of your matches need organizer review.`}

                        {" "}Check your matches for updates.

                    </div>

                    <Link
                        href="/matches"
                        className="btn btn-outline"
                    >
                        View my matches
                    </Link>

                </section>
            )}

            {/* Cancelled match alerts */}
            {cancelledMatches.length > 0 && (
                <section className="pm-card space-y-3">

                    <h2 className="pm-card-title">
                        Cancelled matches
                    </h2>

                    {cancelledMatches.map(match => (
                        <div
                            key={match.id}
                            className="pm-match-notice pm-match-notice-cancelled"
                        >

                            <p className="font-semibold">
                                {formatMatchDate(match.startAt)}
                            </p>

                            <p>
                                {formatMatchTimeRange(
                                    match.startAt,
                                    match.endAt
                                )}
                            </p>

                            <p className="mt-1">
                                This match has been cancelled.
                            </p>

                        </div>
                    ))}

                </section>
            )}

            {/* Next confirmed match */}
            <section className="space-y-4">

                <h2 className="text-2xl font-bold">
                    Your next game
                </h2>

                {nextMatch && nextMatchDate ? (

                    <article className="pm-card space-y-5">

                        <div className="flex items-start gap-4">

                            <div
                                className="pm-match-date"
                                aria-hidden="true"
                            >

                                <span className="pm-match-date-month">
                                    {nextMatchDate.month}
                                </span>

                                <span className="pm-match-date-day">
                                    {nextMatchDate.day}
                                </span>

                                <span className="pm-match-date-weekday">
                                    {nextMatchDate.weekday}
                                </span>

                            </div>

                            <div className="flex-1 space-y-2">

                                <h3 className="pm-card-title">
                                    Doubles match
                                </h3>

                                <p className="font-semibold">
                                    {formatMatchDate(nextMatch.startAt)}
                                </p>

                                <p className="text-muted">
                                    {formatMatchTimeRange(
                                        nextMatch.startAt,
                                        nextMatch.endAt
                                    )}
                                </p>

                                <span className="pm-match-status pm-match-status-confirmed">
                                    Confirmed
                                </span>

                            </div>

                        </div>

                        <div className="pm-match-players space-y-3">

                            <h3 className="font-semibold">
                                Playing with
                            </h3>

                            <div className="flex flex-wrap gap-4">

                                {nextMatchPlayers.map(player => (
                                    <div
                                        key={player.userId}
                                        className="flex items-center gap-2"
                                    >

                                        <div className="pm-match-avatar">
                                            {getPlayerInitials(
                                                player.displayName
                                            )}
                                        </div>

                                        <span className="font-semibold">
                                            {player.displayName}
                                        </span>

                                    </div>
                                ))}

                            </div>

                        </div>

                        <Link
                            href={`/matches/${nextMatch.id}`}
                            className="btn btn-primary w-full"
                        >
                            View match details
                        </Link>

                    </article>

                ) : (

                    <div className="pm-card space-y-3">

                        <h3 className="pm-card-title">
                            Your next game awaits.
                        </h3>

                        <p className="text-muted">
                            No confirmed matches are
                            scheduled right now.
                            Your next game will appear
                            here once everyone accepts.
                        </p>

                        <Link
                            href="/matches"
                            className="btn btn-outline"
                        >
                            View my matches
                        </Link>

                    </div>

                )}

            </section>

            {/* Waiting for other players */}
            {awaitingConfirmations.length > 0 && (
                <section className="pm-card space-y-3">

                    <h2 className="pm-card-title">
                        Waiting for confirmations
                    </h2>

                    <p className="text-muted">
                        You have accepted{" "}
                        {awaitingConfirmations.length === 1
                            ? "one match"
                            : `${awaitingConfirmations.length} matches`}.
                        {" "}We&apos;re waiting for the
                        remaining players to respond.
                    </p>

                    <Link
                        href="/matches"
                        className="btn btn-outline"
                    >
                        Check confirmation progress
                    </Link>

                </section>
            )}

            {/* Profile and availability summaries */}
            <section className="space-y-4">

                <h2 className="text-2xl font-bold">
                    Make yourself game-ready
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                    {/* Profile summary */}
                    <article className="pm-card space-y-4">

                        <p className="eyebrow">
                            Your profile
                        </p>

                        <h3 className="pm-card-title">
                            {skillTier}
                        </h3>

                        <p className={
                            profile
                                ? "text-success"
                                : "text-muted"
                        }>
                            {profile
                                ? "Profile complete"
                                : "Profile incomplete"}
                        </p>

                        <Link
                            href="/profile"
                            className="btn btn-outline w-full"
                        >
                            Manage profile
                        </Link>

                    </article>

                    {/* Availability summary */}
                    <article className="pm-card space-y-4">

                        <p className="eyebrow">
                            Your availability
                        </p>

                        <h3 className="pm-card-title">
                            {availableDays} of 7 days
                        </h3>

                        <p className="text-muted">
                            Available each week
                        </p>

                        <Link
                            href="/availability"
                            className="btn btn-outline w-full"
                        >
                            Manage availability
                        </Link>

                    </article>

                </div>

            </section>

            {/* Matches shortcut */}
            <section className="pm-card space-y-3">

                <h2 className="pm-card-title">
                    All your matches
                </h2>

                <p className="text-muted">
                    Find your invitations, upcoming
                    games and match history.
                </p>

                <Link
                    href="/matches"
                    className="btn btn-primary"
                >
                    View all matches
                </Link>

            </section>

        </div>
    );
}