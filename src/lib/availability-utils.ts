/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/lib/availability-utils.ts
 *
 * This module contains shared availability utilities.
 * It accepts weekday values and time strings used by scheduling interfaces.
 * It supports validation, time conversion, duration calculations and formatting.
 * The utilities allow related scheduling code to use consistent representations.
 * The output consists of validated values, calculated durations or formatted scheduling information.
 */

import type { AvailabilitySlot, DayOfWeek } from "@/types/availability";

export const MIN_AVAILABILITY_MINUTES = 30;

export const DAYS_OF_WEEK = [
    { value: 1, label: "Monday" },
    { value: 2, label: "Tuesday" },
    { value: 3, label: "Wednesday" },
    { value: 4, label: "Thursday" },
    { value: 5, label: "Friday" },
    { value: 6, label: "Saturday" },
    { value: 7, label: "Sunday" },
] as const;

// Validate days of the week
export function isValidDay(
    day: unknown 
): day is DayOfWeek {
    return (
        typeof day === "number" &&
        Number.isInteger(day) &&
        day >= 1 &&
        day <= 7
    );
}

// Validate 24-hour time format
export function isValidTime(
    time: unknown
): time is string {
    return (
        typeof time === "string" && 
        /^([01]\d|2[0-3]):[0-5]\d$/.test(time)
    );
}

// Convert HH:mm into minutes since midnight
export function timeToMinutes(time: string): number {
    const [hours, minutes] = time
        .split(":")
        .map(Number);

    return hours * 60 + minutes;
}

// Calculate the length of an availability window
export function getDurationMinutes(
    startTime: string,
    endTime: string 
): number {
    return (
        timeToMinutes(endTime) - timeToMinutes(startTime)
    );
}

// Validate an availability window
export function isValidTimeRange(
    startTime: string,
    endTime: string 
): boolean {
    if (
        !isValidTime(startTime) ||
        !isValidTime(endTime)
    ) {
        return false;
    }

    return (
        getDurationMinutes(startTime, endTime) >= MIN_AVAILABILITY_MINUTES
    );
}

// Check whether two windows overlap
export function slotsOverlap(
    first: AvailabilitySlot,
    second: AvailabilitySlot
): boolean {
    if (first.dayOfWeek !== second.dayOfWeek) {
        return false;
    }

    return (
        timeToMinutes(first.startTime) <
            timeToMinutes(second.endTime) &&
        timeToMinutes(second.startTime) <
            timeToMinutes(first.endTime)
    );
}

// Check for conflicts with existing availability
export function hasOverlappingSlot(
    candidate: AvailabilitySlot,
    existingSlots: AvailabilitySlot[]
): boolean {
    return existingSlots.some(
        (slot) =>
            slot.id !== candidate.id &&
            slotsOverlap(candidate, slot)
    );
}

// Sort availability by day and start time
export function sortAvailability(
    slots: AvailabilitySlot[]
): AvailabilitySlot[] {
    return [...slots].sort((first, second) => {
        if (first.dayOfWeek !== second.dayOfWeek) {
            return first.dayOfWeek - second.dayOfWeek;
        }

        return (
            timeToMinutes(first.startTime) - timeToMinutes(second.startTime)
        );
    });
}

// Format a time for display
export function formatTime(time: string): string {
    const [hours, minutes] = time 
        .split(":")
        .map(Number);
    
    const period = hours >= 12 ? "PM" : "AM";
    const displayHours = hours % 12 || 12;

    return `${displayHours}:${String(minutes).padStart(2, "0")} ${period}`;
}