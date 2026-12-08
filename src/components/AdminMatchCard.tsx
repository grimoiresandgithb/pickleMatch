/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/components/AdminMatchCard.tsx
 *
 * This component displays a reservation for court administrators.
 * It receives visible match data and the current time.
 * It calculates confirmation progress and determines whether cancellation is available.
 * It presents participant responses, reservation status and management controls.
 * The output is a reusable administrator match card.
 */

import Link from "next/link";
import type { VisibleMatch } from "@/types/match";
import { formatMatchDate, formatMatchTimeRange, getMatchDateParts, getMatchStatusLabel, getResponseLabel } from "@/lib/match-utils";
import CancelMatchButton from "./CancelMatchButton";

interface AdminMatchCardsProps {
    match: VisibleMatch;
    now: number;
}

export default function AdminMatchCard({ match, now, }: AdminMatchCardsProps) {

    const dateParts = getMatchDateParts(match.startAt);

    const acceptedCount = match.participants.filter(player => player.response === "accepted").length;
    const participantCount = match.participants.length;
    const confirmationProgress =
        participantCount > 0
            ? acceptedCount / participantCount * 100
            : 0;
    const hasStarted = new Date(match.startAt).getTime() <= now;

    const isExpired = match.status === "pending" && hasStarted;
    const canCancel = !hasStarted && match.status !== "cancelled";

    return (
        <article className="pm-card spacey-4">

            {/* Date and reservation information */}
            <div className="flex items-start gap-4">

                <div className="pm-match-date" aria-hidden="true">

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

                    <h3 className="pm-card-title">
                        Doubles match 
                    </h3>

                    <p className="font-semibold">
                        {formatMatchDate(match.startAt)}
                    </p>

                    <p className="text-muted">
                        {formatMatchTimeRange(match.startAt, match.endAt)}
                    </p>

                    <span 
                        className={`pm-match-status pm-match-status-${
                            isExpired
                                ? "cancelled"
                                : match.status
                        }`}
                    >

                        {isExpired
                            ? "Proposal expired"
                            : getMatchStatusLabel(match.status)}

                    </span>
                </div>
            </div>

            {/* Player responses */}
            <div className="pm-match-players">

                <h4 className="font-semibold mb-3">
                    Player responses 
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3">

                    {match.participants.map(player => (

                        <div key={player.userId} className="flex flex-wrap items-center justify-between gap-2 py-2">
                            
                            <span className="font-semibold">
                                {player.displayName}
                            </span>

                            <span className={`pm-plater-response pm-player-response-${player.response}`}>
                                {getResponseLabel(player.response)}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Confirmation progress */}
            <div className="space-y-2">

                <div className="flex flex-wrap justify-between gap-2">

                    <span className="font-semibold">
                        Player confirmations 
                    </span>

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
                    <div className="pm-match-progress-fill" style={{ width: `${confirmationProgress}%`,}} />

                </div>
            </div>

            {/* Administrator review notice */}
            {match.status === "needs_attention" && (
                <div className="pm-match-notice">
                    A player is unable to attend. Review this match or release the court reservation.
                </div>
            )}

            {/* Management controls */}
            <div 
                className={
                    canCancel
                        ? "grid grid-cols-1 sm:grid-cols-2 gap-3 items-start"
                        : "grid grid-cols-1 gap-3"
                }
            >
                <Link 
                    href={`/matches/${match.id}`}
                    className="btn btn-outline w-full"
                >
                    Review match
                </Link>

                {canCancel && (
                    <CancelMatchButton
                        key={match.id}
                        matchId={match.id}
                    />
                )}
            </div>
        </article>
    );
}