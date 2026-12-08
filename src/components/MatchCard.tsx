/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/components/MatchCard.tsx
 *
 * This component displays match information for a player.
 * It receives the match, current user identifier, current time and display options.
 * It calculates confirmation progress and determines the player's available response actions.
 * It presents the date, participant responses, status and relevant navigation.
 * The output is a reusable match card with contextual controls.
 */

import Link from "next/link";
import MatchResponseForm from "./MatchResponseForm";
import type { VisibleMatch } from "@/types/match";
import { formatMatchDate, formatMatchTimeRange, getMatchDateParts, getMatchStatusLabel, getResponseLabel, getPlayerInitials } from "@/lib/match-utils";

interface MatchCardProps {
    match: VisibleMatch;
    currentUserId: string;
    now: number;
    showDetailsLink?: boolean;
    showResponseControls?: boolean;
}

export default function MatchCard({
    match, currentUserId, now, showDetailsLink = true, showResponseControls = true,
}: MatchCardProps) {

    const dateParts = getMatchDateParts(match.startAt);

    const acceptedCount = match.participants.filter(player => player.response === "accepted").length;

    const participantCount = match.participants.length;

    const confirmationProgress =
        participantCount > 0
            ? (acceptedCount / participantCount) * 100
            : 0;

    const currentParticipant = match.participants.find(player => player.userId === currentUserId);
    const isExpired = match.status === "pending" && new Date(match.startAt).getTime() <= now;

    const awaitingResponse =
        match.status === "pending" &&
        new Date(match.startAt).getTime() > now &&
        currentParticipant?.response === "pending";

    return (
        <article className="pm-card space-y-5">

            {/* Match date and status */}
            <div className="flex items-start gap-4">

                <div 
                    className="pm-match-date"
                    aria-hidden="true"
                >
                    <span className="pm-match-date-month">
                        {dateParts.month}
                    </span>

                    <span className="pm-match-date-day">
                        {dateParts.day}
                    </span>

                    <span className="pm-match-date-weekday">
                        {dateParts.weekday}
                    </span>
                </div>

                <div className="min-w-0 flex-1 space-y-2">

                    <h2 className="pm-card-title">
                        Doubles match 
                    </h2>

                    <p className="font-semibold">
                        {formatMatchDate(match.startAt)}
                    </p>

                    <p className="text-muted">
                        {formatMatchTimeRange(match.startAt, match.endAt)}
                    </p>

                    <span className={`pm-match-status pm-match-status-${isExpired ? "cancelled" : match.status}`}>
                        {isExpired ? "Proposal expired" : getMatchStatusLabel(match.status)}
                    </span>
                </div>
            </div>

            {/* Participant information */}
            <div className="pm-match-players">

                <h3 className="font-semibold mb-3">
                    Players 
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
                {match.participants.map(player => (

                    <div 
                        key={player.userId}
                        className="pm-match-player"
                    >
                        <div className="pm-match-avatar">
                            {getPlayerInitials(
                                player.displayName
                            )}
                        </div>

                        <div className="min-w-0 flex-1">
                            <p className="font-semibold break-words">
                                {player.displayName}

                                {player.userId === currentUserId && (
                                    <span className="text-muted font-normal">
                                        {" "}(You)
                                    </span>
                                )}
                            </p>

                            <p className="text-muted text-sm">
                                {player.skillTier}
                            </p>
                        </div>

                        <span className={`pm-player-response pm-player-response-${player.response}`}>
                            {getResponseLabel(player.response)}
                        </span>
                    </div>
                ))}
                </div>
            </div>

            {/* Match confirmation progress */}
            <div className="space-y-3">

                <div className="flex flex-wrap justify-between gap-2">

                    <h3 className="font-semibold">
                        Match confirmations 
                    </h3>

                    <span className="text-muted text-sm">
                        {acceptedCount} of {participantCount} accepted 
                    </span>
                </div>

                <div 
                    className="pm-match-progress"
                    role="progressbar"
                    aria-label="Player confirmations"
                    aria-valuemin={0}
                    aria-valuemax={participantCount || 4}
                    aria-valuenow={acceptedCount}
                >
                    <div 
                        className="pm-match-progress-fill"
                        style={{ width: `${confirmationProgress}%`,}}
                    />
                </div>
            </div>

            {/* Player response controls */}
            {showResponseControls && awaitingResponse && (
                <div className="pm-match-notice space-y-4">

                    <p className="text-muted">
                        This match will be confirmed once all four players accept.
                    </p>

                    <MatchResponseForm
                        key={match.id}
                        matchId={match.id}
                    />

                </div>
            )}

            {/* Player has accepted but match is still pending */}
            {match.status === "pending" && 
                new Date(match.startAt).getTime() > now &&
                currentParticipant?.response === "accepted" && (
                    <div className="pm-match-notice pm-match-notice-confirmed">

                        <p className="font-semibold">
                            You&apos;re in!
                        </p>

                        <p className="mt-1">
                            We&apos;re waiting for the remaining players to respond.
                        </p>
                    </div>
                )}

            {/* Confirmed match */}
            {match.status === "confirmed" && (
                <div className="pm-match-notice pm-match-notice-confirmed">
                    Everyone has accepted. See you on the court! 
                </div>
            )}

            {/* Match requires administrator review */}
            {match.status === "needs_attention" && (
                <div className="pm-match-noice">
                    {currentParticipant?.response === "declined"
                        ? "Your current response has been saved. The organizer will review this match."
                        : "A player is unable to attend. The court organizer will review this match."
                    }
                </div>
            )}

            {/* Cancelled match */}
            {match.status === "cancelled" && (
                <div className="pm-match-notice pm-match-notice-cancelled">
                    This match has been cancelled 
                </div>
            )}

            {/* Expired proposal */}
            {match.status === "pending" && 
                new Date(match.startAt).getTime() <= now && (
                    <div className="pm-match-notice pm-match-notice-cancelled">
                        The scheduled start time has passed.
                        This proposal is not longer accepting responses.
                    </div>
                )}

            {/* Details are available after confirmation */}
            {showDetailsLink && match.status === "confirmed" && (
                <Link
                    href={`/matches/${match.id}`}
                    className="btn btn-primary w-full"
                >
                    View match details
                </Link>
            )}
        </article>
    );
}