/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/types/court.ts
 *
 * This file defines the court availability data structures.
 * It describes weekday, open status and opening and closing time values.
 * It distinguishes the application's representation from database column naming.
 * The declarations support consistent data transfer between court management modules.
 * The output is TypeScript type information for court scheduling.
 */

import type { DayOfWeek } from "./availability";

export interface CourtAvailability {
    dayOfWeek: DayOfWeek;
    isOpen: boolean;
    startTime: string | null;
    endTime: string | null;
}

export interface CourtAvailabilityRow {
    day_of_week: DayOfWeek;
    is_open: boolean;
    start_time: string | null;
    end_time: string | null;
}