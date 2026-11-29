import type { ObjectId } from "mongodb";

export type DayOfWeek = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface AvailabilitySlot {
    id: string;
    dayOfWeek: DayOfWeek;
    startTime: string;
    endTime: string;
}

export interface PlayerAvailability {
    _id?: ObjectId;
    userId: ObjectId;
    slots: AvailabilitySlot[];
    version: number;
    createdAt: Date;
    updatedAt: Date;
}