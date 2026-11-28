export const MIN_RATING = 2.0;
export const MAX_RATING = 8.0;

export type SkillTier = 
    | "Novice / Beginner"
    | "Intermediate"
    | "Advanced"
    | "Elite / Professional";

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