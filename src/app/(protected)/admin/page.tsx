/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/app/(protected)/admin/page.tsx
 *
 * This page presents the court management dashboard.
 * It requires an administrator session and retrieves eligible players, matches and court hours.
 * It separates reservations into active, attention and historical groups using their status and time.
 * It calculates summary counts and supplies data to management components.
 * The output is an authenticated interface for scheduling and reviewing reservations.
 */

import { requireAdmin } from "@/lib/authorization";
import { getCourtAvailability } from "@/lib/court-availability";
import CourtAvailabilityManager from "@/components/CourtAvailabilityManager";
import { getEligiblePlayers, getVisibleMatches } from "@/lib/matches";
import MatchGenerator from "@/components/MatchGenerator";
import AdminMatchCard from "@/components/AdminMatchCard";

export default async function AdminPage() {
    
    await requireAdmin();

    // Capture the current server time for scheduling.
    // eslint-disable-next-line react-hooks/purity
    const now = Date.now();

    // Retrieve dashboard information in parallel
    const [players, matches, courtHours] = await Promise.all([
        getEligiblePlayers(), getVisibleMatches(), getCourtAvailability(),
    ]);

    // Retrieve today's date in Calgary
    const dateParts = new Intl.DateTimeFormat(
        "en-CA", {
            timeZone: "America/Edmonton",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
        }
    ).formatToParts(new Date(now));

    const year = dateParts.find(part => part.type === "year")?.value;
    const month = dateParts.find(part => part.type === "month")?.value;
    const day = dateParts.find(part => part.type === "day")?.value;
    const today = `${year}-${month}-${day}`;
    
    // Active reservations requiring admin review
    const needsAttention = matches.filter(
        match => match.status === "needs_attention" && new Date(match.startAt).getTime() > now 
    );

    // Upcoming or currently active reservations
    const upcomingMatches = matches.filter(
        match => new Date(match.endAt).getTime() > now && 
            (match.status === "confirmed" || (match.status === "pending" && new Date(match.startAt).getTime() > now))
    );

    // Past, cancelled and expired reservations
    const history = matches
        .filter(
            match =>
                match.status === "cancelled" ||
                new Date(match.endAt).getTime() <= now ||
                (match.status !== "confirmed" && new Date(match.startAt).getTime() <= now)
        )
        .sort(
            (a, b) =>
                new Date(b.startAt).getTime() - new Date(a.startAt).getTime()
        );

    // Summary statistics
    const confirmedCount = upcomingMatches.filter(match => match.status === "confirmed").length;
    const pendingCount = upcomingMatches.filter(match => match.status === "pending").length;

    const statistics = [
        {
            label: "Eligible players",
            value: players.length,
            color: "text-primary",
        },
        {
            label: "Confirmed matches",
            value: confirmedCount,
            color: "text-success",
        },
        {
            label: "Awaiting confirmation",
            value: pendingCount,
            color: "text-primary",
        },
        {
            label: "Needs attention",
            value: needsAttention.length,
            color: "text-[#963e18]",
        },
    ];

    return (
        <div className="mx-auto max-w-5xl space-y-8">

            {/* Page heading */}
            <header className="space-y-3">

                <p className="eyebrow">
                    Keep the games going 
                </p>

                <h1 className="text-4xl sm:text-5xl font-bold">
                    Court management.
                </h1>

                <p className="text-muted">
                    Organize games, manage your players and keep your court busy.
                </p>
            </header>

            {/* Dashboard statistics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">

                {statistics.map(statistic => (

                    <div key={statistic.label} className="pm-card">
                        <p className="text-muted text-sm">
                            {statistic.label}
                        </p>

                        <p className={`text-3xl font-bold mt-2 ${statistic.color}`}>
                            {statistic.value}
                        </p>
                    </div>
                ))}
            </div>

            {/* Generate new matches */}
            <MatchGenerator minDate={today} />

            {/* Matches requiring attention */}
            {needsAttention.length > 0 && (

                <section className="space-y-4">

                    <div className="space-y-2">
                        
                        <h2 className="text-2xl font-bold">
                            Needs your attention 
                        </h2>

                        <p className="text-muted">
                            These matches require review because a player has declined.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4">

                        {needsAttention.map(match => (

                            <AdminMatchCard
                                key={match.id}
                                match={match}
                                now={now}
                            />

                        ))}
                    </div>
                </section>
            )}

            {/* Upcoming reservation */}
            <section className="space-y-4">

                <h2 className="text-2xl font-bold">
                    Upcoming reservations 
                </h2>

                {upcomingMatches.length > 0 ? (

                    <div className="grid grid-cols-1 gap-4">

                        {upcomingMatches.map(match => (

                            <AdminMatchCard
                                key={match.id}
                                match={match}
                                now={now}
                            />
                        ))}
                    </div>
                ) : (

                    <div className="pm-card space-y-2">

                        <h3 className="pm-card-title">
                            No upcoming reservations.
                        </h3>

                        <p className="text-muted">
                            Choose a date above to generate a proposed match.
                        </p>
                    </div>
                )}
            </section>

            {/* Court opening hours */}
            <CourtAvailabilityManager initialHours={courtHours} />

            {/* Reservation history */}
            <section className="space-y-4">

                <details className="pm-card">

                    <summary className="cursor-pointer font-bold text-xl">
                        Reservation history ({history.length})
                    </summary>

                    <div className="space-y-4 mt-5">
                        {history.length > 0 ? (
                            history.map(match => (
                                <AdminMatchCard
                                    key={match.id}
                                    match={match}
                                    now={now}
                                />
                            ))
                        ) : (
                            <p className="text-muted">
                                Past, expired and cancelled reservations will appear here.
                            </p>
                        )}
                    </div>
                </details>
            </section>

            <p className="text-muted text-sm">
                All match times are displayed in Calgary local time.
            </p>
        </div>
    );
}