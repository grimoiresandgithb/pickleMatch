/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/app/api/availability/route.ts
 *
 * This route handles player availability requests.
 * It receives authenticated requests and availability details or identifiers as applicable.
 * It validates scheduling inputs and restricts operations to the current player.
 * It delegates database operations to the availability helper and handles conflicts.
 * The output is a JSON result or an appropriate HTTP error response.
 */

import { NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/authorization";

import {
    getPlayerAvailability,
    createAvailability,
    updateAvailability,
    deleteAvailability,
} from "@/lib/availability";

import {
    isValidDay,
    isValidTime,
    isValidTimeRange,
} from "@/lib/availability-utils";

import type {
    AvailabilityInput,
} from "@/types/availability";

export const runtime = "nodejs";

// Validate a submitted availability window
function parseAvailability(
    body: unknown
): AvailabilityInput | null {
    if (
        !body ||
        typeof body !== "object" ||
        !("dayOfWeek" in body) ||
        !("startTime" in body) ||
        !("endTime" in body)
    ) {
        return null;
    }

    if (
        !isValidDay(body.dayOfWeek) ||
        !isValidTime(body.startTime) ||
        !isValidTime(body.endTime)
    ) {
        return null;
    }

    if (
        !isValidTimeRange(
            body.startTime,
            body.endTime
        )
    ) {
        return null;
    }

    return {
        dayOfWeek: body.dayOfWeek,
        startTime: body.startTime,
        endTime: body.endTime,
    };
}

// Validate a Supabase UUID
function isValidId(id: unknown): id is string {
    return (
        typeof id === "string" &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
    );
}

// Handle database errors consistently
function handleDatabaseError(
    error: unknown,
    fallbackMessage: string
) {
    if (
        error &&
        typeof error === "object" &&
        "code" in error
    ) {
        // PostgreSQL exclusion constraint violation
        if (error.code === "23P01") {
            return NextResponse.json(
                {
                    message:
                        "This time overlaps with existing availability.",
                },
                { status: 409 }
            );
        }

        // Database validation constraint violation
        if (error.code === "23514") {
            return NextResponse.json(
                {
                    message:
                        "Invalid availability information.",
                },
                { status: 400 }
            );
        }
    }

    console.error(fallbackMessage, error);

    return NextResponse.json(
        { message: fallbackMessage },
        { status: 500 }
    );
}

// Retrieve the current player's availability
export async function GET() {
    try {
        const user = await getCurrentUser();

        if (!user) {
            return NextResponse.json(
                { message: "You must be logged in." },
                { status: 401 }
            );
        }

        const slots = await getPlayerAvailability(
            user.id
        );

        return NextResponse.json({
            success: true,
            slots,
            timezone: "America/Edmonton",
        });

    } catch (error) {
        return handleDatabaseError(
            error,
            "Unable to retrieve your availability."
        );
    }
}

// Add a new availability window
export async function POST(request: Request) {
    try {
        const user = await getCurrentUser();

        if (!user) {
            return NextResponse.json(
                { message: "You must be logged in." },
                { status: 401 }
            );
        }

        const body = await request.json()
            .catch(() => null);

        const slot = parseAvailability(body);

        if (!slot) {
            return NextResponse.json(
                {
                    message:
                        "Choose a valid day and an availability window of at least 30 minutes.",
                },
                { status: 400 }
            );
        }

        await createAvailability(user.id, slot);

        const slots = await getPlayerAvailability(
            user.id
        );

        return NextResponse.json({
            success: true,
            slots,
        });

    } catch (error) {
        return handleDatabaseError(
            error,
            "Unable to add your availability."
        );
    }
}

// Edit an existing availability window
export async function PUT(request: Request) {
    try {
        const user = await getCurrentUser();

        if (!user) {
            return NextResponse.json(
                { message: "You must be logged in." },
                { status: 401 }
            );
        }

        const body = await request.json()
            .catch(() => null);

        const slot = parseAvailability(body);

        if (!slot || typeof body?.id !== "string") {
            return NextResponse.json(
                {
                    message:
                        "Invalid availability information.",
                },
                { status: 400 }
            );
        }

        if (!isValidId(body.id)) {
            return NextResponse.json(
                {
                    message:
                        "Availability window not found.",
                },
                { status: 404 }
            );
        }

        const updated = await updateAvailability(
            user.id,
            body.id,
            slot
        );

        if (!updated) {
            return NextResponse.json(
                {
                    message:
                        "Availability window not found.",
                },
                { status: 404 }
            );
        }

        const slots = await getPlayerAvailability(
            user.id
        );

        return NextResponse.json({
            success: true,
            slots,
        });

    } catch (error) {
        return handleDatabaseError(
            error,
            "Unable to update your availability."
        );
    }
}

// Delete an availability window
export async function DELETE(request: Request) {
    try {
        const user = await getCurrentUser();

        if (!user) {
            return NextResponse.json(
                { message: "You must be logged in." },
                { status: 401 }
            );
        }

        const url = new URL(request.url);
        const id = url.searchParams.get("id");

        if (!id) {
            return NextResponse.json(
                {
                    message:
                        "An availability ID is required.",
                },
                { status: 400 }
            );
        }

        if (!isValidId(id)) {
            return NextResponse.json(
                {
                    message:
                        "Availability window not found.",
                },
                { status: 404 }
            );
        }

        const deleted = await deleteAvailability(
            user.id,
            id
        );

        if (!deleted) {
            return NextResponse.json(
                {
                    message:
                        "Availability window not found.",
                },
                { status: 404 }
            );
        }

        const slots = await getPlayerAvailability(
            user.id
        );

        return NextResponse.json({
            success: true,
            slots,
        });

    } catch (error) {
        return handleDatabaseError(
            error,
            "Unable to delete your availability."
        );
    }
}