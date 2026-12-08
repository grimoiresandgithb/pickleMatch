/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/app/api/profile/route.ts
 *
 * This route handles retrieval and updates of player profiles.
 * It receives authenticated requests and profile details for updates.
 * It validates submitted information and associates operations with the current user.
 * It delegates persistence to the profile helper and handles errors.
 * The output is a JSON profile result or an appropriate HTTP error response.
 */

import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/authorization";
import { getPlayerProfile, savePlayerProfile } from "@/lib/profiles";
import { isValidRating } from "@/lib/ratings";

export const runtime = "nodejs";

// Retrieve the current player's profile
export async function GET() {
    try {
        const user = await getCurrentUser();

        // Require authentication
        if (!user) {
            return NextResponse.json(
                { message: "You must be logged in."},
                { status: 401 }
            );
        }

        const profile = await getPlayerProfile(user.id);

        return NextResponse.json({
            success: true,
            profile: profile
                ? {
                    id: profile.id,
                    displayName: profile.displayName,
                    bio: profile.bio,
                    skillRating: profile.skillRating,
                    ratingSource: profile.ratingSource,
                    createdAt: profile.createdAt,
                    updatedAt: profile.updatedAt,
                }
                : null,
            defaultName: user.name,
        });
    } catch (error) {
        console.error("Profile retrieval failed:", error);

        return NextResponse.json(
            { message: "Unable to retrieve your profile." },
            { status: 500 }
        );
    }
}

// Create or update the current player's profile
export async function PUT(request: Request) {
    try {
        const user = await getCurrentUser();

        // Require authentication
        if (!user) {
            return NextResponse.json(
                { message: "You must be logged in." },
                { status: 401 }
            );
        }

        // Read submitted information
        const body = await request.json()
            .catch(() => null);
        
        // Validate field types
        if (
            !body ||
            typeof body.displayName !== "string" ||
            typeof body.bio !== "string" ||
            typeof body.skillRating !== "number" ||
            (
                body.ratingSource !== "self" &&
                body.ratingSource !== "dupr"
            )
        ) {
            return NextResponse.json(
                { message: "Invalid profile information" },
                { status: 400 }
            );
        }

        const displayName = body.displayName.trim();
        const bio = body.bio.trim();
        const skillRating = body.skillRating;
        const ratingSource = body.ratingSource;

        // Validate display name
        if (
            displayName.length < 2 ||
            displayName.length > 100
        ) {
            return NextResponse.json(
                { message: "Display must be between 2 and 100 characters." },
                { status: 400 }
            );
        }

        // Validate bio
        if (bio.length > 500) {
            return NextResponse.json(
                { message: "Your bio cannot exceed 500 characters.", },
                { status: 400 }
            );
        }

        // Validate skill rating using DUPR scale
        if (!isValidRating(skillRating)) {
            return NextResponse.json(
                { message: "Skill rating must be between 2.000 and 8.000, with up to three decimal places.",},
                { status: 400 }
            );
        }

        // Create or update the authenticated user's profile
        await savePlayerProfile(user.id, {
            displayName, bio, skillRating, ratingSource,
        });

        return NextResponse.json({
            success: true,
            message: "Your profile has been saved!",
        });
    } catch (error) {
        console.error("Profile update failed:", error);

        return NextResponse.json(
            { message: "Unable to save your profile." },
            { status: 500 }
        );
    }
}