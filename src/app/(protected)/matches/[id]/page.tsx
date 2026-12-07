import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/authorization";
import { getVisibleMatch } from "@/lib/matches";
import MatchCard from "@/components/MatchCard";
import { getResponseLabel } from "@/lib/match-utils";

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

    const currentParticipant = match.participants.find(player => player.userId === user.id);

    const hasStarted = new Date(match.startAt).getTime() <= now;

    return (
        <div className="mx-auto max-w-3xl space-y-6">

            {/* Back navigation */}
            <Link
                href={
                    user.role === "admin"
                        ? "/admin"
                        : "/matches"
                }
                className="text-primary font-semibold"
            >
                ← Back to {
                    user.role === "admin"   
                        ? "admin dashboard"
                        : "my matches "
                }
            </Link>

            {/* Page heading */}
            <header className="space-y-3">

                <p className="eyebrow">
                    Game day
                </p>

                <h1 className="text-4xl sm:text-5xl font-bold">
                    Match details. 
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
            />

            {/* Personal response information */}
            {currentParticipant && (

                <section className="pm-card space-y-4">

                    <h2 className="pm-card-title">
                        Your response 
                    </h2>

                    <span className={`pm-player-response pm-player-response-${currentParticipant.response}`}>
                        {getResponseLabel(currentParticipant.response)}
                    </span>

                    {match.status === "pending" && !hasStarted && (
                        <p className="text-muted">
                            This match will be confirmed when all four players accept.
                        </p>
                    )}

                    {match.status === "confirmed" && (
                        <p className="text-success">
                            Your match is confirmed. See you on the court!
                        </p>
                    )}

                    {match.status === "needs_attention" && (
                        <p className="text-muted">
                            The court organizer will review this match.
                        </p>
                    )}

                    {match.status === "cancelled" && (
                        <p className="text-muted">
                            No further response is needed.
                        </p>
                    )}

                    {hasStarted &&
                        match.status !== "cancelled" && (
                            <p className="text-muted">
                                The scheduled start time has passed.
                            </p>
                        )}
                </section>
            )}

            {/* Match information */}
            <section className="pm-card space-y-3">

                <h2 className="pm-card-title">
                    A little reminder 
                </h2>

                <p className="text-muted">
                    Each match is scheduled for one hour. Matches are only confirmed once all four players have accepted.
                </p>

                <p className="text-muted text-sm">
                    All times are displayed in Calgary local time.
                </p>
            </section>
        </div>
    );
}