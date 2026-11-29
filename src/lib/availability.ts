import { getDatabase } from "./mongodb";
import type { PlayerAvailability } from "@/types/availability";

export async function getAvailabilityCollection() {
    const db = await getDatabase();

    return db.collection<PlayerAvailability>("availability");
}

export async function ensureAvailabilityIndexes() {
    const availability = await getAvailabilityCollection();

    await availability.createIndex(
        { userId: 1 },
        { unique: true }
    );
}