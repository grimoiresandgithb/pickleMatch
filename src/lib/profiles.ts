import { getDatabase } from "./mongodb";
import type { PlayerProfile } from "@/types/profile";

export async function getProfilesCollection() {
    const db = await getDatabase();

    return db.collection<PlayerProfile>("profiles");
}

export async function ensureProfileIndexes() {
    const profiles = await getProfilesCollection();

    await profiles.createIndex(
        { userId: 1 },
        { unique: true }
    );
}