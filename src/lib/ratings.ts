export const MIN_RATING = 2.0;
export const MAX_RATING = 8.0;

export type SkillTier = 
    | "Novice / Beginner"
    | "Intermediate"
    | "Advanced"
    | "Elite / Professional";

export const SELF_ASSESSED_LEVELS = [
    {
        label: "Novice / Beginner",
        rating: 2.5,
        description: "I'm learning the rules, developing my shots and getting comfortable on the court.",
    },
    {
        label: "Intermediate",
        rating: 3.5,
        description: "I can rally consistently and understand positioning, scoring, and basic strategy.",
    },
    {
        label: "Advanced",
        rating: 4.5,
        description: "I have reliable shots, good placement, and confidence in competitive games.",
    },
    {
        label: "Elite / Professional",
        rating: 5.5,
        description: "I play at a highly competitive or tournament level.",
    },
] as const;

export function isValidRating(rating: number): boolean {
    return (
        Number.isFinite(rating) &&
        rating >= MIN_RATING &&
        rating <= MAX_RATING &&
        Number(rating.toFixed(3)) === rating 
    );
}

export function getSkillTier(rating: number): SkillTier {
    if (!isValidRating(rating)) {
        throw new Error("Invalid skill rating.");
    }

    if (rating < 3) {
        return "Novice / Beginner";
    }

    if (rating < 4) {
        return "Intermediate";
    }

    if (rating < 5) {
        return "Advanced";
    }

    return "Elite / Professional";
}

export function formatRating(rating: number): string {
    return rating.toFixed(3);
}