/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/lib/availability.ts
 *
 * This module handles persistence of player availability.
 * It receives player identifiers and schedule information from application workflows.
 * It performs the relevant authenticated Supabase queries and mutations.
 * It maps database records to application data and communicates operation errors.
 * The output is availability data or the result of a requested scheduling operation.
 */

import { createClient } from "./supabase/server";
import type { AvailabilitySlot, AvailabilityInput, AvailabilityRow } from "@/types/availability";
import { sortAvailability } from "./availability-utils";

// Convert a database row into our application format
function mapAvailability(
    row: AvailabilityRow
): AvailabilitySlot {
    return {
        id: row.id,
        dayOfWeek: row.day_of_week,
        startTime: row.start_time.slice(0, 5),
        endTime: row.end_time.slice(0, 5),
    };
}

// Retrieve a player's availability
export async function getPlayerAvailability(
    userId: string 
): Promise<AvailabilitySlot[]> {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from("availability")
        .select("*")
        .eq("user_id", userId)
        .order("day_of_week")
        .order("start_time");

    if (error) throw error;

    return sortAvailability(
        (data as AvailabilityRow[]).map(mapAvailability)
    );
}

// Create an availability window

export async function createAvailability(
    userId: string, slot: AvailabilityInput
): Promise<void> {
    const supabase = await createClient();

    const { error } = await supabase
        .from("availability")
        .insert({
            user_id: userId,
            day_of_week: slot.dayOfWeek,
            start_time: slot.startTime,
            end_time: slot.endTime,
        });

    if (error) throw error;
}

// Update an availability window
export async function updateAvailability(
    userId: string, id: string, slot: AvailabilityInput
): Promise<boolean> {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from("availability")
        .update({
            day_of_week: slot.dayOfWeek,
            start_time: slot.startTime,
            end_time: slot.endTime,
        })
        .eq("id", id)
        .eq("user_id", userId)
        .select("id")
        .maybeSingle();

    if (error) throw error;

    return data !== null;
}

// Delete an availability window
export async function deleteAvailability (
    userId: string, id: string 
): Promise<boolean> {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from("availability")
        .delete()
        .eq("iq", id)
        .eq("user_id", userId)
        .select("id")
        .maybeSingle();

    if (error) throw error;

    return data !== null;
}