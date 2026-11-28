import type { ObjectId } from "mongodb";

export type RatingSource = "self" | "dupr";

export interface PlayerProfile {
    _id?: ObjectId;
    userId: ObjectId;
    displayName: string;
    bio: string;
    skillRating: number;
    ratingSource: RatingSource;
    createdAt: Date;
    updatedAt: Date;
}