/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/lib/court-availability.ts
 *
 * This module handles retrieval and persistence of court opening hours.
 * It receives the weekly schedule when an administrator requests an update.
 * It maps database column names and time values to the application representation.
 * It delegates schedule updates to the secure Supabase database function.
 * The output is normalized court availability or the result of the save operation.
 */

import { createClient } from "@/lib/supabase/server";

import type {
    CourtAvailability,
    CourtAvailabilityRow,
} from "@/types/court";

// Retrieve the court's weekly opening hours
export async function getCourtAvailability(): Promise<CourtAvailability[]> {

    const supabase = await createClient();

    const { data, error } = await supabase
        .from("court_availability")
        .select("*")
        .order("day_of_week");

    if (error) {
        throw error;
    }

    return (data as CourtAvailabilityRow[]).map(row => ({
        dayOfWeek: row.day_of_week,
        isOpen: row.is_open,
        startTime: row.start_time?.slice(0, 5) ?? null,
        endTime: row.end_time?.slice(0, 5) ?? null,
    }));
}

// Save the complete weekly schedule
export async function saveCourtAvailability(
    hours: CourtAvailability[]
): Promise<void> {

    const supabase = await createClient();

    const { error } = await supabase.rpc(
        "save_court_availability",
        {
            p_hours: hours.map(day => ({
                day_of_week: day.dayOfWeek,
                is_open: day.isOpen,
                start_time: day.isOpen
                    ? day.startTime
                    : null,
                end_time: day.isOpen
                    ? day.endTime
                    : null,
            })),
        }
    );

    if (error) {
        throw error;
    }
}