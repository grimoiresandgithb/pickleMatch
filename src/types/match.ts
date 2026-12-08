/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/types/match.ts
 *
 * This file defines data structures for matchmaking and reservations.
 * It describes player data, match candidates, match records and participant responses.
 * It establishes the supported match status and response values.
 * The declarations provide shared contracts for matchmaking, database and interface code.
 * The output is TypeScript type information for match-related functionality.
 */

import type { AvailabilitySlot } from "./availability";

export type MatchStatus =
    | "pending"
    | "confirmed"
    | "needs_attention"
    | "cancelled"

export type MatchResponse =
    | "pending"
    | "accepted"
    | "declined"

export interface MatchPlayer {
    userId: string;
    displayName: string;
    skillRating: number;
    availability: AvailabilitySlot[];
}

export interface MatchCandidate {
    playerIds: string[];
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    averageRating: number;
    ratingSpread: number;
}

export interface Match {
    id: string;
    startAt: string;
    endAt: string;
    status: MatchStatus;
    createdBy: string | null;
    createdAt: string;
}

export interface MatchParticipant {
    matchId: string;
    userId: string;
    response: MatchResponse;
    respondedAt: string | null;
}

// Participant information visible to fellow players
export interface VisibleMatchParticipant {
    userId: string;
    displayName: string;
    skillTier: string;
    response: MatchResponse;
    respondedAt: string | null;
}

// Match information used by the player interface
export interface VisibleMatch {
    id: string;
    startAt: string;
    endAt: string;
    status: MatchStatus;
    createdAt: string;
    participants: VisibleMatchParticipant[];
}