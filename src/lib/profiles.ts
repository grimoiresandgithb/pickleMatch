/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/lib/profiles.ts
 *
 * This module handles player profile data operations.
 * It receives player identifiers and profile information from authenticated workflows.
 * It performs relevant Supabase queries and updates for player records.
 * It maps database values into application profile structures and communicates errors.
 * The output is profile data or the result of a persistence operation.
 */

import { createClient } from "./supabase/server";

import type { PlayerProfile, ProfileInput, ProfileRow } from "@/types/profile";

// Convert a database row into our application format
function mapProfile(row: ProfileRow): PlayerProfile {
    return {
        id: row.id,
        userId: row.user_id,
        displayName: row.display_name,
        bio: row.bio,
        skillRating: Number(row.skill_rating),
        ratingSource: row.rating_source,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}

// Retrieve a player's profile
export async function getPlayerProfile(
    userId: string 
): Promise<PlayerProfile | null> {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

    if (error) throw error;

    return data 
        ? mapProfile(data as ProfileRow)
        : null
}

// Create or update a player's profile
export async function savePlayerProfile(
    userId: string,
    profile: ProfileInput
): Promise<void> {
    const supabase = await createClient();

    const { error } = await supabase
        .from("profiles")
        .upsert(
            {
                user_id: userId,
                display_name: profile.displayName,
                bio: profile.bio,
                skill_rating: profile.skillRating,
                rating_source: profile.ratingSource, 
            },
            {
                onConflict: "user_id",
            }
        );

        if (error) throw error;
}