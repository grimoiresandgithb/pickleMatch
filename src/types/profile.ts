/**
 * Project: PickleMatch
 * Author: Alyssa DaCosta
 * Date: December 8, 2026
 * Course: Web Development II
 * File: src/types/profile.ts
 *
 * This file defines player profile data structures.
 * It describes profile fields, rating sources and related input and database representations.
 * The declarations establish consistent contracts for profile information.
 * They support type checking across profile forms and data access modules.
 * The output is TypeScript type information for player profiles.
 */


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