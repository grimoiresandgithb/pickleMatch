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