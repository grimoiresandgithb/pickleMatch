import { getCurrentUser } from "@/lib/authorization";
import { cancelMatch } from "@/lib/matches";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

interface RouteContext {
    params: Promise<{ id: string; }>;
}

// Cancel an existing match
export async function POST(
    request: Request, { params }: RouteContext
) {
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

        const { id } = await params;

        const validId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

        if (!validId) {
            return NextResponse.json(
                { message: "Match not found." },
                { status: 404 }
            );
        }

        await cancelMatch(id);

        return NextResponse.json({
            success: true,
            message: "Match cancelled. The court reservation has been released.",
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
                { message: "This match can no longer be cancelled.", },
                { status: 409 }
            );
        }

        if (code === "42501") {
            return NextResponse.json(
                { message: "Access denied." },
                { status: 403 }
            );
        }

        console.error("Match cancellation failed:", error);

        return NextResponse.json(
            { message: "Unable to cancel the match. Please try again.", },
            { status :500 }
        );
    }
}