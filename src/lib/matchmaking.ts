/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/lib/matchmaking.ts
 *
 * This module implements the PickleMatch matchmaking algorithm.
 * It receives eligible players, their weekly availability, the selected weekday and optional court hours.
 * It evaluates groups of four players based on skill compatibility and overlapping availability.
 * It ranks valid one-hour match candidates according to skill compatibility and scheduling time.
 * The output is an ordered collection of candidate matches.
 */

import type { MatchPlayer, MatchCandidate } from "@/types/match";
import { timeToMinutes } from "./availability-utils";
import type { CourtAvailability } from "@/types/court";

export const MATCH_DURATION = 60;
export const MAX_RATING_SPREAD = 0.5;

interface TimeWindow {
    start: number;
    end: number;
}

 // Convert minutes since midnight to HH:mm
 function minutesToTime(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;

    return `${String(hours).padStart(2, "0")}:${
        String(remaining).padStart(2, "0")
    }`;
 }

 // Merge overlapping or adjacent time windows
 function mergeWindows(windows: TimeWindow[]): TimeWindow[] {
    const sorted = [...windows].sort(
        (a, b) => a.start - b.start
    );

    const merged: TimeWindow[] = [];

    for (const window of sorted) {
        const previous  = merged[merged.length - 1];

        if (
            previous &&
            window.start <= previous.end 
        ) {
            previous.end = Math.max(
                previous.end,
                window.end 
            );
        } else {
            merged.push({...window});
        }
    }

    return merged;
 }

 // Retrieve a player's availability for one weekday
 function getDailyWindows(
    player: MatchPlayer, dayOfWeek: number 
 ): TimeWindow[] {
    return mergeWindows(
        player.availability
            .filter(
                slot => slot.dayOfWeek === dayOfWeek
            ) 
            .map(slot => ({
                start: timeToMinutes(slot.startTime),
                end: timeToMinutes(slot.endTime),
            }))
    );
 }

 // find the intersection between two sets of windows
 function intersectWindows(
    first: TimeWindow[], second: TimeWindow[]
 ): TimeWindow[] {
    const intersections: TimeWindow[] = [];

    for (const a of first) {
        for (const b of second) {
            const start = Math.max(a.start, b.start);
            const end = Math.min(a.end, b.end);

            if (end > start) {
                intersections.push({ start, end });
            }
        }
    }

    return mergeWindows(intersections);
 }

 // Find time windows shared by every player
 function getSharedAvailability (
    players: MatchPlayer[], dayOfWeek: number 
 ): TimeWindow[] {
    if (players.length === 0) return [];

    let shared = getDailyWindows(players[0], dayOfWeek);

    for (const player of players.slice(1)) {
        shared = intersectWindows(shared, getDailyWindows(player, dayOfWeek));

        if (shared.length === 0) break;

    }

    return shared.filter(
        window =>
            window.end - window.start >= MATCH_DURATION
    );
 }

 // Find compatible four-player match candidates
 export function generateMatchCandidates(
    players: MatchPlayer[], dayOfWeek: number , courtHours?: CourtAvailability
 ): MatchCandidate[] {
    
    const candidates: MatchCandidate[] = [];

    // Do not generate matches on closed days
    if (courtHours &&
        (
            !courtHours.isOpen ||
            !courtHours.startTime ||
            !courtHours.endTime ||
            courtHours.dayOfWeek !== dayOfWeek
        )
    ) {
        return [];
    }

    // Remove duplicate players and empty schedules
    const uniquePlayers = [
        ...new Map(
            players.map(player => [player.userId, player,])
        ).values()
    ];

    const eligible = uniquePlayers
        .filter(player =>
            Number.isFinite(player.skillRating) &&
            player.skillRating >= 2 &&
            player.skillRating <= 8 &&
            getDailyWindows(player, dayOfWeek)
                .some(window =>
                    window.end - window.start >= MATCH_DURATION
                )
        )
        .sort((a, b) => a.skillRating - b.skillRating);

    // Examine each unique combination of four players
    for (let a = 0; a < eligible.length - 3; a++) {
        for (let b = a + 1; b < eligible.length - 2; b++) {
            for (let c = b + 1; c < eligible.length - 1; c++) {
                for (let d = c + 1; d < eligible.length; d++) {
                    const group = [
                        eligible[a],
                        eligible[b],
                        eligible[c],
                        eligible[d],
                    ];

                    const ratings = group.map(
                        player => player.skillRating
                    );

                    const ratingSpread = Number(
                        (
                            Math.max(...ratings) - Math.min(...ratings)
                        ).toFixed(3)
                    );

                    // Skip incompatible groups
                    if (ratingSpread > MAX_RATING_SPREAD) {
                        break;
                    }

                    const averageRating = 
                        ratings.reduce(
                            (sum, rating) => sum + rating,
                            0 
                        ) / 4;

                    let sharedWindows = getSharedAvailability(group, dayOfWeek);

                    // Restrict matches to the court's opening hours
                    if (courtHours?.startTime && courtHours?.endTime) {

                        const courtWindow: TimeWindow = {
                            start: timeToMinutes(courtHours.startTime),
                            end: timeToMinutes(courtHours.endTime),
                        };

                        sharedWindows = intersectWindows(
                            sharedWindows, [courtWindow]
                        ).filter(window => window.end >= MATCH_DURATION);
                    }

                    // Generate possible 60-minute games
                    for (const window of sharedWindows) {
                        for (
                            let start = window.start;
                            start + MATCH_DURATION <= window.end;
                            start += 15
                        ) {
                            candidates.push({
                                playerIds: group.map(player => player.userId),
                                dayOfWeek,
                                startTime: minutesToTime(start),
                                endTime: minutesToTime(start + MATCH_DURATION),
                                averageRating: Number(averageRating.toFixed(3)),
                                ratingSpread,
                            });
                        }
                    }
                }
            }
        }
    }

    // Prioritize compatible groups, then earlier times
    return candidates.sort((a, b) => 
        a.ratingSpread - b.ratingSpread ||
        a.startTime.localeCompare(b.startTime) ||
        a.playerIds.join(",").localeCompare(b.playerIds.join(","))
    );
 }