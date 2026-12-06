import assert from "node:assert/strict";

import { generateMatchCandidates } from "../src/lib/matchmaking";

import type { MatchPlayer } from "../src/types/match";
import type { AvailabilitySlot } from "../src/types/availability";

function slot(
    startTime: string,
    endTime: string
): AvailabilitySlot {
    return {
        id: `${startTime}-${endTime}`,
        dayOfWeek: 1,
        startTime,
        endTime,
    };
}

function player(
    id: string,
    skillRating: number,
    availability: AvailabilitySlot[]
): MatchPlayer {
    return {
        userId: id,
        displayName: id,
        skillRating,
        availability,
    };
}

const players: MatchPlayer[] = [
    player("Alex", 3.25, [
        slot("09:00", "12:00"),
    ]),
    player("Jamie", 3.5, [
        slot("10:00", "13:00"),
    ]),
    player("Morgan", 3.4, [
        slot("10:00", "12:00"),
    ]),
    player("Taylor", 3.6, [
        slot("11:00", "14:00"),
    ]),
];

// Test 1: Compatible players
const matches = generateMatchCandidates(players, 1);

assert.equal(matches.length, 1);
assert.equal(matches[0].startTime, "11:00");
assert.equal(matches[0].endTime, "12:00");
assert.equal(matches[0].playerIds.length, 4);
assert.equal(matches[0].ratingSpread, 0.35);

console.log("PASS: Four compatible players");

// Test 2: Not enough players
assert.equal(
    generateMatchCandidates(players.slice(0, 3), 1).length,
    0
);

console.log("PASS: Insufficient players");

// Test 3: Incompatible ratings
const incompatible = players.map(p =>
    p.userId === "Taylor"
        ? { ...p, skillRating: 5.5 }
        : p
);

assert.equal(
    generateMatchCandidates(incompatible, 1).length,
    0
);

console.log("PASS: Incompatible skill ratings");

// Test 4: Insufficient shared availability
const shortOverlap = players.map(p =>
    p.userId === "Taylor"
        ? {
            ...p,
            availability: [slot("11:30", "14:00")],
        }
        : p
);

assert.equal(
    generateMatchCandidates(shortOverlap, 1).length,
    0
);

console.log("PASS: Insufficient shared availability");

// Test 5: Adjacent availability windows
const adjacent = players.map(p =>
    p.userId === "Alex"
        ? {
            ...p,
            availability: [
                slot("11:00", "11:30"),
                slot("11:30", "12:00"),
            ],
        }
        : p
);

assert.equal(
    generateMatchCandidates(adjacent, 1).length,
    1
);

console.log("PASS: Adjacent windows merged");

// Test 6: Wrong weekday
assert.equal(
    generateMatchCandidates(players, 2).length,
    0
);

console.log("PASS: Weekday isolation");

// Test 7: Duplicate players
assert.equal(
    generateMatchCandidates(
        [
            players[0],
            players[0],
            players[1],
            players[2],
        ],
        1
    ).length,
    0
);

console.log("PASS: Duplicate players excluded");

// Test 8: Rating spread boundary
const boundary = players.map(p =>
    p.userId === "Taylor"
        ? { ...p, skillRating: 3.75 }
        : p
);

assert.equal(
    generateMatchCandidates(boundary, 1).length,
    1
);

console.log("PASS: Maximum rating spread");

// Test 9: Empty availability
const unavailable = players.map(p =>
    p.userId === "Taylor"
        ? { ...p, availability: [] }
        : p
);

assert.equal(
    generateMatchCandidates(unavailable, 1).length,
    0
);

console.log("PASS: Unavailable players excluded");

console.log("\nAll matchmaking tests passed!");