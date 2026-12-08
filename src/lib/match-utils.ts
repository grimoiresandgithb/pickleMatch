/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/lib/match-utils.ts
 *
 * This module contains shared match presentation utilities.
 * It receives match timestamps, statuses, responses and player names.
 * It formats dates and times in the court's local time zone.
 * It converts status values to readable labels and derives display information.
 * The output consists of reusable values for match-related interfaces.
 */

import type { MatchStatus, MatchResponse } from "@/types/match";

export const MATCH_TIMEZONE = "America/Edmonton";

// Format the full match date
export function formatMatchDate( timestamp: string ): string {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: MATCH_TIMEZONE,
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
    }).format(new Date(timestamp));
}

// Format one match time
export function formatMatchTime( timestamp: string ): string {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: MATCH_TIMEZONE,
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
    }).format(new Date(timestamp));
}

// Format a match time range
export function formatMatchTimeRange( startAt: string, endAt: string ): string {
    return `${formatMatchTime(startAt)} - ${formatMatchTime(endAt)}`;
}

// Format the date for our calendar badge
export function getMatchDateParts( timestamp: string ) {
    const date = new Date(timestamp);

    return {
        month: new Intl.DateTimeFormat("en-CA", {
            timeZone: MATCH_TIMEZONE,
            month: "short",
        }).format(date).toUpperCase(),

        day: new Intl.DateTimeFormat("en-CA", {
            timeZone: MATCH_TIMEZONE,
            day: "2-digit",
        }).format(date),

        weekday: new Intl.DateTimeFormat("en-CA", {
            timeZone: MATCH_TIMEZONE,
            weekday: "short",
        }).format(date).toUpperCase(),
    };
}

// Player-friendly match status labels
export function getMatchStatusLabel( status: MatchStatus ): string {
    const labels: Record<MatchStatus, string> = {
        pending: "Awaiting confirmations",
        confirmed: "Confirmed",
        needs_attention: "Needs attention",
        cancelled: "Cancelled",
    };

    return labels[status];
}

// Player-friendly response labels
export function getResponseLabel( response: MatchResponse ): string {
    const labels: Record<MatchResponse, string> = {
        pending: "Pending",
        accepted: "Accepted",
        declined: "Declined",
    };

    return labels[response];
}

// Generate initials for a player avatar
export function getPlayerInitials( name: string ): string {
    return name 
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(word => word.charAt(0))
        .join("")
        .toUpperCase();
}