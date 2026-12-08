/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/types/availability.ts
 *
 * This file defines the application's availability data structures.
 * It describes weekday and time information used by recurring scheduling features.
 * The declarations establish shared field names and value types.
 * They allow scheduling utilities, data operations and interfaces to use consistent contracts.
 * The output is TypeScript type information used during development and compilation.
 */

export type DayOfWeek = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface AvailabilitySlot {
    id: string;
    dayOfWeek: DayOfWeek;
    startTime: string;
    endTime: string;
}

export interface AvailabilityInput {
    dayOfWeek: DayOfWeek;
    startTime: string;
    endTime: string;
}

export interface AvailabilityRow {
    id: string;
    user_id: string;
    day_of_week: DayOfWeek;
    start_time: string;
    end_time: string;
    created_at: string;
    updated_at: string;
}