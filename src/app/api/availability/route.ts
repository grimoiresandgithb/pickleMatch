import { NextResponse } from "next/server";
import { ObjectId, MongoServerError } from "mongodb";
import { randomUUID } from "node:crypto";
import { getCurrentUser } from "@/lib/authorization";
import { getAvailabilityCollection, ensureAvailabilityIndexes } from "@/lib/availability";
import { isValidDay, isValidTime, isValidTimeRange, hasOverlappingSlot, sortAvailability } from "@/lib/availability-utils";
import type { AvailabilitySlot } from "@/types/availability";

export const runtime = "nodejs";

// GET - Retrieve the current player's availability
export async function GET() {
    try {
        const user = await getCurrentUser();

        if (!user) {
            return NextResponse.json(
                { message: "You must be logged in." },
                { status: 401 }
            );
        }

        const availability = await getAvailabilityCollection();
        const schedule = await availability.findOne({ userId: new ObjectId(user.id), });

        return NextResponse.json({
            success: true,
            slots: sortAvailability(schedule?.slots ?? []),
            timezone: "America/Edmonton",
        });
    } catch (error) {
        console.error("Availability retrieval failed:", error);

        return NextResponse.json(
            { message: "Unable to retrieve your availability." },
            { status: 500 }
        );
    }
}

type ScheduleChange =
    | { slots: AvailabilitySlot[] }
    | { message: string; status: number };

async function updateSchedule(
    userId: ObjectId,
    change: (
        slots: AvailabilitySlot[]
    ) => ScheduleChange
) {
    await ensureAvailabilityIndexes();

    const availability = await getAvailabilityCollection();

    // Retry if another request changes the schedule
    for (let attempt = 0; attempt < 3; attempt++) {
        const schedule = await availability.findOne({
            userId,
        });

        const result = change(schedule?.slots ?? []);

        if ("message" in result) {
            return NextResponse.json(
                { message: result.message },
                { status: result.status }
            );
        }

        const slots = sortAvailability(result.slots);
        const now = new Date();

        // Create the player's first schedule
        if (!schedule) {
            try {
                await availability.insertOne({
                    userId,
                    slots,
                    version: 1,
                    createdAt: now,
                    updatedAt: now,
                });

                return NextResponse.json({
                    success: true,
                    slots, 
                })
            } catch (error) {
                if (
                    error instanceof MongoServerError &&
                    error.code === 11000
                ) {
                    continue;
                }

                throw error;
            }
        }

        // Update only if the version has not changed
        const update = await availability.updateOne(
            {
                userId,
                version: schedule.version,
            },
            {
                $set: {
                    slots,
                    updatedAt: now,
                },
                $inc: {
                    version: 1,
                },
            }
        );

        if (update.matchedCount === 1) {
            return NextResponse.json({
                success: true,
                slots,
            });
        }
    }

    return NextResponse.json(
        { message: "Your availability changed during this request. Please try again.",},
        { status: 409 }
    );
}

// POST - Add a new availability window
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

        if (
            !body ||
            !isValidDay(body.dayOfWeek) ||
            !isValidTime(body.startTime) ||
            !isValidTime(body.endTime)
        ) {
            return NextResponse.json(
                { message: "Invalid availability information." },
                { status: 400 }
            );
        }

        if (
            !isValidTimeRange(
                body.startTime,
                body.endTime
            )
        ) {
            return NextResponse.json(
                { message: "Availability must be at least 30 minutes, with an end time after the start time.",},
                { status: 400 }
            );
        }

        const newSlot: AvailabilitySlot = {
            id: randomUUID(),
            dayOfWeek: body.dayOfWeek,
            startTime: body.startTime,
            endTime: body.endTime,
        };

        return await updateSchedule(
            new ObjectId(user.id),
            (slots) => {
                if (
                    hasOverlappingSlot(newSlot, slots)
                ) {
                    return {
                        message: "This time overlaps with existing availability.",
                        status: 409,
                    };
                }

                return  {
                    slots: [...slots, newSlot],
                };
            }
        );
    } catch (error) {
        console.error("Availability creation failed:", error);

        return NextResponse.json(
            { message: "Unable to add your availability.",},
            { status: 500 }
        );
    }
}

// PUT - Edit an existing availability window
export async function PUT(request: Request) {
    try {
        const user = await getCurrentUser();

        if (!user) {
            return NextResponse.json(
                { message: "You must be logged in."},
                { status: 401 }
            );
        }

        const body = await request.json()
            .catch(() => null);

        if (
            !body ||
            typeof body.id !== "string" ||
            !isValidDay(body.dayOfWeek) ||
            !isValidTime(body.startTime) ||
            !isValidTime(body.endTime)
        ) {
            return NextResponse.json(
                { message: "Invalid availability information.",},
                { status: 400 }
            );
        }

        if (
            !isValidTimeRange(body.startTime, body.endTime)
        ) {
            return NextResponse.json(
                { message: "Availability must be at least 30 minutes, with an end time after the start time.",},
                { status: 400 }
            );
        }

        const updatedSlot: AvailabilitySlot = {
            id: body.id,
            dayOfWeek: body.dayOfWeek,
            startTime: body.startTime,
            endTime: body.endTime,
        };

        return await updateSchedule(
            new ObjectId(user.id),
            (slots) => {
                const exists = slots.some((slot) => slot.id === updatedSlot.id);

                if (!exists) {
                    return {
                        message: "Availability window not found.",
                        status: 404,
                    };
                }

                if (
                    hasOverlappingSlot(
                        updatedSlot, slots 
                    )
                ) {
                    return {
                        message: "This time overlaps with existing availability.",
                        status: 409,
                    };
                }

                return {
                    slots: slots.map((slot) => 
                        slot.id === updatedSlot.id 
                            ? updatedSlot
                            : slot 
                    ),
                };
            }
        );
    } catch (error) {
        console.error("Availability update failed:" , error);

        return NextResponse.json(
            { message: "Unable to update your availability.",},
            { status: 500 }
        );
    }
}

// DELETE - Delete an availability window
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
                { message: "An availability ID is required.",},
                { status: 400 }
            );
        }

        return await updateSchedule(
            new ObjectId(user.id),
            (slots) => {
                const exists = slots.some(
                    (slot) => slot.id === id 
                );

                if (!exists) {
                    return {
                        message: "Availability window not found.",
                        status: 404,
                    };
                }

                return {
                    slots: slots.filter(
                        (slot) => slot.id !== id 
                    ),
                };
            }
        );
    } catch (error) {
        console.error("Availability deletion failed:", error);

        return NextResponse.json(
            { message: "Unable to delete your availability.",},
            { status: 500 }
        );
    }
}