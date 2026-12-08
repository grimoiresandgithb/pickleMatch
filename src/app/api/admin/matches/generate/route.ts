/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/app/api/admin/matches/generate/route.ts
 *
 * This route handles requests to generate a proposed match.
 * It receives a selected date and authenticated administrator context.
 * It validates the date and retrieves eligible players and court hours.
 * It evaluates ranked candidates and attempts to reserve an available time through the database.
 * The output is a JSON match result, a no-match message or an appropriate error.
 */

import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/authorization";
import { getEligiblePlayers, createProposedMatch } from "@/lib/matches";
import { generateMatchCandidates } from "@/lib/matchmaking";
import { getCourtAvailability } from "@/lib/court-availability";

export const runtime = "nodejs";

// Retrieve today's date in Calgary
function getLocalDate(): string {
    
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Edmonton",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(new Date());

    const year = parts.find(
        part => part.type === "year"
    )?.value;

    const month = parts.find (
        part => part.type === "month"
    )?.value;

    const day = parts.find(
        part => part.type === "day"
    )?.value;

    return `${year}-${month}-${day}`;
}

// Validate a calendar date
function isValidDate( value: unknown ): value is string {
    if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
    ) {
        return false;
    }

    const date = new Date(`${value}T12:00:00Z`);

    return (
        !Number.isNaN(date.getDate()) &&
        date.toISOString().slice(0, 10) === value 
    );
}

// Convert a calendar date into Monday = 1, Sunday = 7
function getDayOfWeek( date: string ): number {
    const day = new Date( `${date}T12:00:00Z`).getUTCDay();

    return day === 0 ? 7 : day;
}

// Retrieve a PostgreSQL error code
function getErrorCode(error: unknown): string {
    if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        typeof error.code === "string"
    ) {
        return error.code;
    }

    return "";
}

// Generate one proposed match
export async function POST(request: Request) {
    try {
        const user = await getCurrentUser();

        // Require authentication
        if (!user) {
            return NextResponse.json(
                { message: "You must be logged in." },
                { status: 401 }
            );
        }

        // Require administrator permissions
        if (user.role !== "admin") {
            return NextResponse.json(
                { message: "Administrator access is required." },
                { status: 403 }
            );
        }

        const body = await request.json()
            .catch(() => null);
        
        const date = body?.date;

        // Validate the requested date
        if (!isValidDate(date)) {
            return NextResponse.json(
                { message: "Please select a valid match date." },
                { status: 400 }
            );
        }

        if (date < getLocalDate()) {
            return NextResponse.json(
                { message: "Please select today or a future date." },
                { status: 400 }
            );
        }

        const dayOfWeek = getDayOfWeek(date);

        // Retrieve the court's opening hours
        const courtSchedule = await getCourtAvailability();
        const courtHours = courtSchedule.find(day => day.dayOfWeek === dayOfWeek);

        // Prevent generation on closed days
        if (!courtHours?.isOpen) {
            return NextResponse.json({
                success: true,
                match: null,
                message: "The court is closed on the selected date.",
            });
        }

        // Retrieve eligible players
        const players = await getEligiblePlayers();

        if (players.length < 4) {
            return NextResponse.json(
                {
                    success: true,
                    match: null,
                    message: "At least four eligible players are required.",
                }
            );
        }

        // Find compatible groups and shared time windows
        const candidates = generateMatchCandidates(players, dayOfWeek, courtHours);

        if (candidates.length === 0) {
            return NextResponse.json({
                success: true,
                match: null,
                message: "No compatible groups were found during the court's opening hours.",
            });
        }

        // Attempt candidates in ranked order
        for (const candidate of candidates) {
            try {
                const matchId = await createProposedMatch(date, candidate);

                return NextResponse.json(
                    {
                        success: true,
                        message: "A proposed match has been created!",
                        match: {
                            id: matchId,
                            date,
                            status: "pending",
                            ...candidate,
                        },
                    },
                    { status: 201 }
                );
            } catch (error) {
                const code = getErrorCode(error);

                // Court already booked
                if (code === "23P01") continue;

                // Candidate start time has already passed
                if (code === "P1001") continue;

                // Court hours changed during match generation
                if (code === "P1004") {
                    return NextResponse.json(
                        { message: "Court opening hours have changed. Please try again.",},
                        { status: 409 }
                    );
                }

                // Unexpected database error
                throw error;
            }
        }

        return NextResponse.json({
            success: true,
            match: null,
            message: "No remaining compatible match times are available for this date.",
        });
    } catch (error) {
        console.error("Match generation failed:", error);

        return NextResponse.json(
            { message: "Unable to generate a match. Please try again.", },
            { status: 500 }
        );
    }
}