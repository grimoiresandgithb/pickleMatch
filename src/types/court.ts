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