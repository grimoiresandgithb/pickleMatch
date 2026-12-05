
export type RatingSource = "self" | "dupr";

export interface PlayerProfile {
    id: string;
    userId: string;
    displayName: string;
    bio: string;
    skillRating: number;
    ratingSource: RatingSource;
    createdAt: string;
    updatedAt: string;
}

export interface ProfileInput {
    displayName: string;
    bio: string;
    skillRating: number;
    ratingSource: RatingSource;
}

export interface ProfileRow {
    id: string;
    user_id: string;
    display_name: string;
    bio: string;
    skill_rating: number;
    rating_source: RatingSource;
    created_at: string;
    updated_at: string;
}