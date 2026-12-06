import { createClient } from "./supabase/server";

import type { MatchPlayer, MatchCandidate } from "@/types/match";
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