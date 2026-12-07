import Link from "next/link";
import type { VisibleMatch } from "@/types/match";
import { formatMatchDate, formatMatchTimeRange, getMatchDateParts, getMatchStatusLabel, getResponseLabel, getPlayerInitials } from "@/lib/match-utils";

interface MatchCardProps {
    match: VisibleMatch;
    currentUserId: string;
    now: number;
    showDetailsLink?: boolean;
}

export default function MatchCard({
    match, currentUserId, now, showDetailsLink = true,
}: MatchCardProps) {

    const dateParts = getMatchDateParts(match.startAt);

    const acceptedCount = match.participants.filter(player => player.response === "accepted").length;

    const participantCount = match.participants.length;

    const confirmationProgress =
        participantCount > 0
            ? (acceptedCount / participantCount) * 100
            : 0;

    const currentParticipant = match.participants.find(player => player.userId === currentUserId);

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

                    <span className={`pm-match-status pm-match-status-${match.status}`}>
                        {getMatchStatusLabel(match.status)}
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

            {/* Contextual match information */}
            {awaitingResponse && (
                <div className="pm-match-notice">
                    Your response is needed before this match can be confirmed 
                </div>
            )}

            {match.status === "confirmed" && (
                <div className="pm-match-notice pm-match-notice-confirmed">
                    Everyone has accepted. See you on the court!
                </div>
            )}

            {match.status === "needs_attention" && (
                <div className="pm-match-notice">
                    This match needs to be reviewed by the court organizer.
                </div>
            )}

            {match.status === "cancelled" && (
                <div className="pm-match-notice pm-match-notice-cancelled">
                    This match has been cancelled.
                </div>
            )}

            {showDetailsLink && (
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