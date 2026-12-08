/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/app/api/matches/[id]/respond/route.ts
 *
 * This route handles responses to proposed matches.
 * It receives a match identifier, an acceptance or decline and authenticated user context.
 * It validates the input and delegates the response to the secure database function.
 * It translates invalid, unauthorized or outdated response attempts into suitable errors.
 * The output is a JSON result describing the updated match status or an error.
 */

import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/authorization";
import { respondToMatch } from "@/lib/matches";

export const runtime = "nodejs";

interface RouteContext {
    params: Promise<{ id: string }>;
}

// Submit a response to a proposed match
export async function POST(
    request: Request, { params }: RouteContext
) {
    try {
        const user = await getCurrentUser();

        if (!user) {
            return NextResponse.json(
                { message: "You must be logged in." },
                { status: 401 }
            );
        }

        const { id } = await params;

        // Validate match ID
        const validId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

        if (!validId) {
            return NextResponse.json(
                { message: "Match not found." },
                { status: 404 }
            );
        }

        const body = await request.json()
            .catch(() => null);

        const response = body?.response

        // Validate response 

        if (
            response !== "accepted" &&
            response !== "declined"
        ) {
            return NextResponse.json(
                { message: "Invalid match response." },
                { status: 400 }
            );
        }

        // Save response and update match status
        const status = await respondToMatch(id, response);

        return NextResponse.json({
            success: true,
            status,
            message: 
                status === "confirmed"
                    ? "Everyone has accepted. Your match is confirmed!"
                    : response === "accepted"
                        ? "Your acceptance has been saved!"
                        : "Your response has been saved. The organizer will review this match.",
        });
    } catch (error) {
        
        const code = 
            error &&
            typeof error === "object" &&
            "code" in error 
                ? error.code 
                : "";

        if (code === "P1002") {
            return NextResponse.json(
                { message: "Match not found." },
                { status: 404 }
            );
        }

        if (code === "P1003") {
            return NextResponse.json(
                { message: "This match is no longer accepting your response. Refresh the page for the latest information." },
                { status: 409 }
            );
        }

        if (code === "22023") {
            return NextResponse.json(
                { message: "Invalid match response." },
                { status: 400 }
            );
        }

        if (code === "42501") {
            return NextResponse.json(
                { message: "Access denied." },
                { status: 403 }
            );
        }

        console.error("Match response failed:", error);

        return NextResponse.json(
            { message: "Unable to save your response. Please try again.",},
            { status: 500 }
        );
    }
}