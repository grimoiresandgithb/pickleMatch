/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/app/api/admin/court-availability/route.ts
 *
 * This route handles retrieval and updates of court opening hours.
 * It receives authenticated requests and weekly schedule data for updates.
 * It checks administrator authorization and validates the seven weekday records.
 * It delegates persistence to the court availability helper and handles reservation conflicts.
 * The output is a JSON response containing schedule data or an appropriate error.
 */

import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/authorization";
import { getCourtAvailability, saveCourtAvailability } from "@/lib/court-availability";
import { isValidDay, isValidTime, getDurationMinutes } from "@/lib/availability-utils";
import type { CourtAvailability } from "@/types/court";

export const runtime = "nodejs";

// Validate one day's opening hours
function isValidCourtDat( value: unknown): value is CourtAvailability {

    if (
        !value ||
        typeof value !== "object" ||
        !("dayOfWeek" in value) ||
        !("isOpen" in value) ||
        !("startTime" in value) ||
        !("endTime" in value)
    ) {
        return false;
    }

    if (
        !isValidDay(value.dayOfWeek) || typeof value.isOpen !== "boolean"
    ) {
        return false;
    }

    if (!value.isOpen) {
        return (
            value.startTime === null &&
            value.endTime === null 
        );
    }

    if (
        !isValidTime(value.startTime) ||
        !isValidTime(value.endTime)
    ) {
        return false;
    }

    return ( getDurationMinutes(value.startTime, value.endTime) >= 60);
}

// Retrieve opening hours
export async function GET() {
    try {
        const user = await getCurrentUser();

        if (!user) {
            return NextResponse.json(
                { message: "You must be logged in." }, 
                { status: 401 }
            );
        }

        if (user.role !== "admin") {
            return NextResponse.json(
                { message: "Administrator access required."},
                { status: 403 }
            );
        }

        const hours = await getCourtAvailability();

        return NextResponse.json({ success: true, hours, });
    } catch (error) {
        console.error("Court hours retrieval failed:", error);

        return NextResponse.json(
            { message: "Unable to retrieve court hours." },
            { status: 500 }
        );
    }
}

// Update opening hours
export async function PUT(request: Request) {
    try {

        const user = await getCurrentUser();

        if (!user) {
            return NextResponse.json(
                { message: "You must be logged in." },
                { status: 401}
            );
        }

        if (user.role !== "admin") {
            return NextResponse.json(
                { message: "Administrator access required." },
                { status: 403 }
            );
        }

        const body = await request.json()
            .catch(() => null);

        const hours = body?.hours;

        if (
            !Array.isArray(hours) ||
            hours.length !== 7 ||
            !hours.every(isValidCourtDat)
        ) {
            return NextResponse.json(
                { message: "Please provide valid opening hours for all seven days.", },
                { status: 400 }
            );
        }

        const uniqueDays = new Set(
            hours.map(day => day.dayOfWeek)
        );

        if (uniqueDays.size !== 7) {
            return NextResponse.json(
                { message: "Each weekday must appear once." },
                { status: 400 }
            )
        }

        await saveCourtAvailability(hours);

        return NextResponse.json({
            success: true,
            hours: await getCourtAvailability(),
            message: "Court opening hours saved!",
        });
    } catch (error) {

        const code =
            error &&
            typeof error === "object" &&
            "code" in error 
                ? error.code
                : "";

        if (code === "P1005") {
            return NextResponse.json(
                { message: "These opening hours conflict with an existing match. Cancel the affected reservation before changing the hours.",},
                { status: 409 }
            );
        }

        if (
            code === "22023" ||
            code === "23514" ||
            code === "23502" ||
            code === "22P02"
        ) {
            return NextResponse.json(
                { message: "Invalid court opening hours." },
                { status: 400 }
            );
        }

        if (code === "42501") {
            return NextResponse.json(
                { message: "Administrator access required." },
                { status: 403 }
            );
        }

        console.error("Court hours update failed:", error);

        return NextResponse.json(
            { message: "Unable to save court hours."},
            { status: 500 }
        );
    }
}