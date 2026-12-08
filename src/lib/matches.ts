/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/lib/matches.ts
 *
 * This module handles server-side match data and operations.
 * It receives authenticated context, match identifiers, candidate data and player responses as appropriate.
 * It retrieves eligible players and visible matches through Supabase.
 * It delegates creation, response and cancellation operations to secure database functions.
 * The output is application match data or the result of a database operation.
 */

import { createClient } from "./supabase/server";

import type { MatchPlayer, MatchCandidate, VisibleMatch, MatchResponse, MatchStatus } from "@/types/match";
import type { AvailabilitySlot, AvailabilityRow } from "@/types/availability";

// Retrieve all eligible players
export async function getEligiblePlayers(): Promise<MatchPlayer[]> {
    const supabase = await createClient();

    // Retrieve accounts with the player role
    const { data: roles, error: roleError } =
        await supabase
            .from("user_roles")
            .select("user_id")
            .eq("role", "player");

    if (roleError) throw roleError;

    const playerIds = roles.map(role => role.user_id);

    if (playerIds.length === 0) return [];

    // Retrieve completed player profiles
    const {
        data: profiles,
        error: profileError,
    } = await supabase
            .from("profiles")
            .select("user_id, display_name, skill_rating")
            .in("user_id", playerIds);

    if (profileError) throw profileError;

    if (profiles.length === 0) return [];

    // Retrieve player availability
    const {
        data: availability,
        error: availabilityError,
    } = await supabase
            .from("availability")
            .select("*")
            .in("user_id", profiles.map(profile => profile.user_id));

    if (availabilityError) throw availabilityError;

    // Group availability by player
    const availabilityByPlayer = new Map<string, AvailabilitySlot[]>();

    for (const row of availability as AvailabilityRow[]) {
        const slot: AvailabilitySlot = {
            id: row.id,
            dayOfWeek: row.day_of_week,
            startTime: row.start_time.slice(0, 5),
            endTime: row.end_time.slice(0, 5),
        };

        const existing = availabilityByPlayer.get(row.user_id) ?? [];

        existing.push(slot);

        availabilityByPlayer.set(row.user_id, existing);
    }

    // Combine profiles and availability
    return profiles
        .map(profile => ({
            userId: profile.user_id,
            displayName: profile.display_name,
            skillRating: Number(profile.skill_rating),
            availability: availabilityByPlayer.get(profile.user_id) ?? [],
        }))
        .filter(player => player.availability.length > 0);
}

// Save a proposed match through the database function
export async function createProposedMatch(
    date: string, candidate: MatchCandidate
): Promise<string> {
    
    const supabase = await createClient();

    const { data, error } = await supabase.rpc(
        "create_proposed_match",
        {
            p_match_date: date,
            p_start_time: candidate.startTime,
            p_player_ids: candidate.playerIds,
        }
    );

    if (error) throw error;

    if (typeof data !== "string") {
        throw new Error("The match could not be created.");
    }

    return data;
}

// Retrieve matches visible to the current user
export async function getVisibleMatches(): Promise<VisibleMatch[]> {
    const supabase = await createClient();

    const { data, error } = await supabase.rpc(
        "get_visible_matches"
    );

    if (error) throw error;

    return (data ?? []) as VisibleMatch[];
}

// Retrieve one match visible to the current user
export async function getVisibleMatch( matchId: string ): Promise<VisibleMatch | null> {

    // Reject invalid UUIDs before quering the database
    const validId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(matchId);

    if (!validId) return null;

    const supabase = await createClient();

    const { data, error } = await supabase.rpc(
        "get_visible_matches",
        { p_match_id: matchId, }
    );

    if (error) throw error;

    const matches = (data ?? []) as VisibleMatch[];

    return matches[0] ?? null;
}

// Submit the authenticated player's match response
export async function respondToMatch(
    matchId: string, response: Exclude<MatchResponse, "pending">
): Promise<MatchStatus> {

    const supabase = await createClient();

    const { data, error } = await supabase.rpc(
        "respond_to_match",
        {
            p_match_id: matchId,
            p_response: response,
        }
    );

    if (error) throw error;

    if (
        data !== "pending" &&
        data !== "confirmed" &&
        data !== "needs_attention"
    ) {
        throw new Error("Invalid match status returned.");
    }

    return data;
}

// Cancel a match through the secure database function
export async function cancelMatch( matchId: string ): Promise<void> {

    const supabase = await createClient();

    const { data, error } = await supabase.rpc("cancel_match", { p_match_id: matchId, });

    if (error) throw error;

    if (data !== "cancelled") {
        throw new Error("The match could not be cancelled.");
    }
}