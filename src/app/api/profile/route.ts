import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getCurrentUser } from "@/lib/authorization";
import { getProfilesCollection, ensureProfileIndexes } from "@/lib/profiles";
import { isValidRating } from "@/lib/ratings";

export const runTime = "nodejs";

// Retrieve the current player's profile
export async function GET() {
    try {
        const user = await getCurrentUser();

        // Require authentication 
        if (!user) {
            return NextResponse.json(
                { message: "You must be logged in." },
                { status: 401 }
            );
        }

        const profiles = await getProfilesCollection();

        const profile = await profiles.findOne({
            userId: new ObjectId(user.id)
        });

        return NextResponse.json({
            success: true,
            profile: profile    
                ? {
                    id: profile._id.toString(),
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
                { message: "You must be logged in."},
                { status: 401 }
            );
        }

        // Read submitted information
        const body = await request.json().catch(() => null);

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
                { message: "Invalid profile information."},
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
                {
                    message: "Display name must be between 2 and 100 characters.",
                },
                { status: 400 }
            );
        }

        // Validate bio
        if (bio.length > 500) {
            return NextResponse.json(
            { message: "Your bio cannot exceed 500 characters."},
            { status: 400 }
        );
        }

        // Validate skill rating using DUPR scale
        if (!isValidRating(skillRating)) {
            return NextResponse.json(
                { message: "Skill rating must be between 2.000 and 8.000, with up to three decimal places."},
                { status: 400 }
            );
        }

        // Connect to profiles collection 
        await ensureProfileIndexes();
        const profiles = await getProfilesCollection();

        const userId = new ObjectId(user.id);
        const now = new Date();

        // Create or update the profile
        await profiles.updateOne(
            { userId },
            {
                $set: {
                    displayName,
                    bio,
                    skillRating,
                    ratingSource,
                    updatedAt: now,
                },
                $setOnInsert: {
                    userId,
                    createdAt: now,
                },
            },
            { upsert: true }
        );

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